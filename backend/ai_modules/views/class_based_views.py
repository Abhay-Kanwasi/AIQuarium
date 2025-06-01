# Class based views
import os
import logging
import requests

from django.conf import settings

from rest_framework import status
from rest_framework import generics
from rest_framework.views import APIView
from rest_framework.response import Response

from ai_modules.models import AIModel
from ai_modules.serializers import AIModelSerializer, BlogRequestSerializer, ChatRequestSerializer

from utils.aiquarium_utils import clean_response
from utils.ai_modules_utils import generate_with_groq, generate_with_huggingface

logger = logging.getLogger(__name__)

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
MODELS = [
            {
                "value": "deepseek-r1-distill-llama-70b",
                "label": "DeepSeek R1 Distill LLaMa 70B",
                "description": "Balanced performance and efficiency"
            },
            {
                "value": "llama-3.3-70b-versatile",
                "label": "LLaMa 3.3 70B Versatile",
                "description": "Versatile model with strong reasoning"
            },
            {
                "value": "qwen-qwq-32b",
                "label": "Qwen QWQ 32B",
                "description": "General purpose assistant"
            },
            {
                "value": "qwen-2.5-coder-32b", 
                "label": "Qwen 2.5 Coder 32B",
                "description": "Specialized for code generation"
            }
        ]
MODEL_LOOKUP = {m["value"]: m for m in MODELS}

class AIModelListCreateView(generics.ListCreateAPIView):
    queryset = AIModel.objects.all()
    serializer_class = AIModelSerializer

# Optional: detail view for retrieving/updating a single model
class AIModelDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = AIModel.objects.all()
    serializer_class = AIModelSerializer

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
            return Response({"content": content, "status": "success"}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class GroqPoweredChatView(APIView):
    def post(self, request):
        serializer = ChatRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        validated = serializer.validated_data
        model = validated.get("model")
        print(f'model {model} type of model {type(model)}')
        if model not in MODEL_LOOKUP:
            return Response(
                {"detail": f"Model must be one of: {', '.join(MODEL_LOOKUP.keys())}"},
                status=status.HTTP_400_BAD_REQUEST
            )

        payload = {
            "model": model,  # the actual string value needed by Groq
            "messages": validated["messages"],
            "temperature": validated.get("temperature", 0.7),
            "max_tokens": validated.get("max_tokens", 800),
            "stream": validated.get("stream", False)
        }

        headers = {
            "Authorization": f"Bearer {settings.GROQ_API_KEY}",
            "Content-Type": "application/json",
            "Groq-Organization": settings.GROQ_ORGANIZATION_ID
        }

        try:
            response = requests.post(GROQ_API_URL, headers=headers, json=payload, timeout=30)
            if response.status_code != 200:
                logger.error(f"Groq error: {response.status_code} - {response.text}")
                return Response({"detail": "Groq API error", "error": response.text}, status=response.status_code)

            data = response.json()
            assistant_message = data.get("choices", [{}])[0].get("message", {}).get("content", "")
            return Response({
                "response": clean_response(assistant_message),
                "model": model
            }, status=status.HTTP_200_OK)

        except requests.RequestException as e:
            logger.exception("Error calling Groq API")
            return Response({"detail": f"Error communicating with Groq API: {str(e)}"}, status=500)



class GroqPoweredModelListView(APIView):
    def get(self, request):
        return Response({"models": MODELS})
