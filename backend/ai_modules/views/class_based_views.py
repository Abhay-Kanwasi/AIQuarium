import logging
import json
import requests

from django.conf import settings
from django.http import StreamingHttpResponse

from rest_framework import status, generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response

from ai_modules.models import AIModel, Conversation, ChatMessage
from ai_modules.serializers import (
    AIModelSerializer,
    BlogRequestSerializer,
    ChatRequestSerializer,
    ConversationListSerializer,
    ConversationDetailSerializer,
)
from ai_modules.context_manager import build_context, maybe_summarize
from account.dao.loggingservice import logging_service
from utils.aiquarium_utils import clean_response
from utils.ai_modules_utils import generate_with_groq, generate_with_huggingface

logger = logging.getLogger(__name__)

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

NO_EMOJI_INSTRUCTION = (
    "Do not include any emojis, emoticons, or unicode pictographic symbols "
    "in your responses. Use clean, well-structured plain text only."
)
CODE_FORMAT_INSTRUCTION = (
    "When returning code, always use fenced markdown code blocks with a language tag "
    "(for example: ```python ... ```). Never write multi-line code inline in prose."
)
SYSTEM_INSTRUCTION = f"{NO_EMOJI_INSTRUCTION} {CODE_FORMAT_INSTRUCTION}"

TITLE_MODEL = "llama-3.1-8b-instant"


def _generate_title(user_msg: str, assistant_msg: str) -> str:
    """Ask the LLM for a concise conversation title (4-7 words)."""
    try:
        resp = requests.post(
            GROQ_API_URL,
            headers={
                "Authorization": f"Bearer {settings.GROQ_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": TITLE_MODEL,
                "messages": [
                    {
                        "role": "system",
                        "content": (
                            "Generate a concise title (4-7 words) that summarises "
                            "this conversation. Return ONLY the title text, no "
                            "quotes, no punctuation at the end, no extra words."
                        ),
                    },
                    {
                        "role": "user",
                        "content": (
                            f"User: {user_msg[:300]}\n\n"
                            f"Assistant: {assistant_msg[:300]}"
                        ),
                    },
                ],
                "temperature": 0.3,
                "max_tokens": 20,
            },
            timeout=10,
        )
        if resp.status_code == 200:
            title = resp.json()["choices"][0]["message"]["content"].strip()
            title = title.strip('"\'')
            if title:
                return title[:80]
    except Exception:
        logger.debug("Title generation failed, using fallback", exc_info=True)
    return user_msg[:60] if user_msg else "New Chat"


MODELS = [
    {
        "value": "llama-3.1-8b-instant",
        "label": "LLaMA 3.1 8B Instant",
        "description": "Small, fast LLaMA-3 production model — good for free/dev usage",
    },
    {
        "value": "qwen/qwen3-32b",
        "label": "Qwen 3 32B",
        "description": "Qwen3 32B — powerful multilingual reasoning model",
    },
    {
        "value": "openai/gpt-oss-20b",
        "label": "GPT-OSS 20B",
        "description": "Open-weight GPT-OSS (20B) — cheaper open alternative",
    },
    {
        "value": "groq/compound-mini",
        "label": "Groq Compound Mini",
        "description": "Small compound system; useful fallback",
    },
]
MODEL_LOOKUP = {m["value"]: m for m in MODELS}


# ─── AI Model CRUD ──────────────────────────────────────────────


class AIModelListCreateView(generics.ListCreateAPIView):
    queryset = AIModel.objects.all()
    serializer_class = AIModelSerializer


class AIModelDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = AIModel.objects.all()
    serializer_class = AIModelSerializer


# ─── Blog Generator ─────────────────────────────────────────────


class BlogGeneratorView(APIView):
    def post(self, request, *args, **kwargs):
        serializer = BlogRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        topic = data["topic"]
        tone = data.get("tone", "formal")
        api_provider = data["apiProvider"].lower()

        try:
            if api_provider == "huggingface":
                content = clean_response(generate_with_huggingface(topic, tone))
            else:
                content = clean_response(generate_with_groq(topic, tone))
            logging_service("INFO", "Blog Generated", f"Topic: {topic[:80]}, Provider: {api_provider}")
            return Response(
                {"content": content, "status": "success"},
                status=status.HTTP_200_OK,
            )
        except Exception as e:
            return Response(
                {"detail": str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


# ─── Conversation History ───────────────────────────────────────


class ConversationListCreateView(generics.ListCreateAPIView):
    serializer_class = ConversationListSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Conversation.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class ConversationDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticated]
    lookup_field = "public_id"
    lookup_url_kwarg = "public_id"

    def get_queryset(self):
        return Conversation.objects.filter(user=self.request.user)

    def get_serializer_class(self):
        if self.request.method == "GET":
            return ConversationDetailSerializer
        return ConversationListSerializer


# ─── Groq Chat (with conversation persistence) ─────────────────


class GroqPoweredChatView(APIView):
    permission_classes = [IsAuthenticated]

    @staticmethod
    def _persist_messages(conversation, user_content, assistant_content):
        ChatMessage.objects.create(
            conversation=conversation, role="user", content=user_content
        )
        ChatMessage.objects.create(
            conversation=conversation, role="assistant", content=assistant_content
        )

    @staticmethod
    def _replace_last_assistant(conversation, assistant_content):
        last_msg = conversation.messages.order_by("-created_at").first()
        if last_msg and last_msg.role == "assistant":
            last_msg.delete()
        ChatMessage.objects.create(
            conversation=conversation, role="assistant", content=assistant_content
        )

    def post(self, request):
        serializer = ChatRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        validated = serializer.validated_data
        model = validated.get("model")
        if model not in MODEL_LOOKUP:
            return Response(
                {"detail": f"Model must be one of: {', '.join(MODEL_LOOKUP.keys())}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        conversation_id = validated.get("conversation_id")
        conversation = None
        user_content = ""
        retry_last = validated.get("retry_last", False)

        if retry_last:
            try:
                conversation = Conversation.objects.get(
                    public_id=conversation_id, user=request.user
                )
            except Conversation.DoesNotExist:
                return Response(
                    {"detail": "Conversation not found"},
                    status=status.HTTP_404_NOT_FOUND,
                )

            convo_messages = list(conversation.messages.all())
            if len(convo_messages) < 2:
                return Response(
                    {"detail": "Not enough messages to retry."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if convo_messages[-1].role != "assistant" or convo_messages[-2].role != "user":
                return Response(
                    {"detail": "Retry requires the latest pair to be user then assistant."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            user_content = convo_messages[-2].content
            prior_messages = convo_messages[:-1]

            api_messages = [{"role": "system", "content": SYSTEM_INSTRUCTION}]
            if conversation.summary:
                api_messages.append({
                    "role": "system",
                    "content": f"Summary of earlier conversation:\n{conversation.summary}",
                })
            recent = prior_messages[-10:]
            for msg in recent:
                api_messages.append({"role": msg.role, "content": msg.content})

        elif validated.get("message"):
            user_content = validated["message"]

            if conversation_id:
                try:
                    conversation = Conversation.objects.get(
                        public_id=conversation_id, user=request.user
                    )
                except Conversation.DoesNotExist:
                    return Response(
                        {"detail": "Conversation not found"},
                        status=status.HTTP_404_NOT_FOUND,
                    )

            if conversation:
                api_messages = build_context(
                    conversation, SYSTEM_INSTRUCTION, user_content
                )
            else:
                api_messages = [
                    {"role": "system", "content": SYSTEM_INSTRUCTION},
                    {"role": "user", "content": user_content},
                ]
        elif validated.get("messages"):
            user_content = (
                validated["messages"][-1]["content"] if validated["messages"] else ""
            )
            api_messages = [
                {"role": "system", "content": SYSTEM_INSTRUCTION}
            ] + validated["messages"]
        else:
            return Response(
                {"detail": "No message provided"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        payload = {
            "model": model,
            "messages": api_messages,
            "temperature": validated.get("temperature", 0.7),
            "max_tokens": validated.get("max_tokens", 800),
            "stream": validated.get("stream", False),
        }

        headers = {
            "Authorization": f"Bearer {settings.GROQ_API_KEY}",
            "Content-Type": "application/json",
            "Groq-Organization": settings.GROQ_ORGANIZATION_ID,
        }

        try:
            is_stream = validated.get("stream", False)

            if is_stream:
                created_new = conversation is None
                if conversation is None:
                    conversation = Conversation.objects.create(
                        user=request.user, title="New Chat", model=model
                    )

                def stream_generator():
                    full_text = ""
                    error_message = None
                    try:
                        stream_response = requests.post(
                            GROQ_API_URL,
                            headers=headers,
                            json={**payload, "stream": True},
                            timeout=60,
                            stream=True,
                        )
                        if stream_response.status_code != 200:
                            logger.error(
                                "Groq streaming error: %s - %s",
                                stream_response.status_code,
                                stream_response.text,
                            )
                            error_payload = {
                                "type": "error",
                                "detail": "Groq API error",
                                "error": stream_response.text,
                            }
                            yield json.dumps(error_payload) + "\n"
                            return

                        for raw_line in stream_response.iter_lines(decode_unicode=False):
                            if not raw_line:
                                continue
                            line = raw_line.decode("utf-8", errors="replace").strip()
                            if not line.startswith("data: "):
                                continue
                            data_part = line[6:]
                            if data_part == "[DONE]":
                                break
                            try:
                                chunk = json.loads(data_part)
                            except json.JSONDecodeError:
                                continue
                            delta = (
                                chunk.get("choices", [{}])[0]
                                .get("delta", {})
                                .get("content", "")
                            )
                            if delta:
                                full_text += delta
                                yield json.dumps({"type": "chunk", "content": delta}) + "\n"
                    except requests.RequestException as exc:
                        logger.exception("Error streaming from Groq API")
                        error_message = str(exc)

                    if error_message:
                        yield json.dumps(
                            {
                                "type": "error",
                                "detail": f"Error communicating with Groq API: {error_message}",
                            }
                        ) + "\n"
                        return

                    cleaned = clean_response(full_text)
                    if retry_last:
                        self._replace_last_assistant(conversation, cleaned)
                    else:
                        self._persist_messages(conversation, user_content, cleaned)

                    if created_new:
                        conversation.title = _generate_title(user_content, cleaned)
                    conversation.save()
                    maybe_summarize(conversation)

                    logging_service(
                        "INFO",
                        "Groq Chat (Streaming)",
                        f"Model: {model}, Conversation: {conversation.id}",
                    )

                    done_payload = {
                        "type": "done",
                        "response": cleaned,
                        "model": model,
                        "conversation_id": conversation.public_id,
                        "title": conversation.title,
                    }
                    yield json.dumps(done_payload) + "\n"

                response = StreamingHttpResponse(
                    stream_generator(),
                    content_type="application/x-ndjson",
                )
                response["Cache-Control"] = "no-cache"
                response["X-Accel-Buffering"] = "no"
                return response

            response = requests.post(
                GROQ_API_URL, headers=headers, json=payload, timeout=30
            )
            if response.status_code != 200:
                logger.error("Groq error: %s - %s", response.status_code, response.text)
                return Response(
                    {"detail": "Groq API error", "error": response.text},
                    status=response.status_code,
                )

            data = response.json()
            assistant_message = (
                data.get("choices", [{}])[0].get("message", {}).get("content", "")
            )
            cleaned = clean_response(assistant_message)

            is_new = conversation is None
            if is_new:
                conversation = Conversation.objects.create(
                    user=request.user, title="New Chat", model=model
                )

            if retry_last:
                self._replace_last_assistant(conversation, cleaned)
            else:
                self._persist_messages(conversation, user_content, cleaned)

            if is_new:
                conversation.title = _generate_title(user_content, cleaned)

            conversation.save()

            maybe_summarize(conversation)

            logging_service("INFO", "Groq Chat", f"Model: {model}, Conversation: {conversation.id}")

            return Response(
                {
                    "response": cleaned,
                    "model": model,
                    "conversation_id": conversation.public_id,
                    "title": conversation.title,
                },
                status=status.HTTP_200_OK,
            )

        except requests.RequestException as e:
            logger.exception("Error calling Groq API")
            return Response(
                {"detail": f"Error communicating with Groq API: {str(e)}"},
                status=500,
            )


class GroqPoweredModelListView(APIView):
    def get(self, request):
        return Response({"models": MODELS})
