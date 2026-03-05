"""
Smart context management for long conversations.

Strategy:
- Keep a rolling summary of older messages in Conversation.summary
- Always send: system prompt + summary (if any) + last N recent messages
- Auto-summarize when message count exceeds a threshold
- Trim context to stay within token budget
"""

import logging
import requests
from django.conf import settings

logger = logging.getLogger(__name__)

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
SUMMARY_MODEL = "llama-3.1-8b-instant"

CHARS_PER_TOKEN = 4
MAX_CONTEXT_TOKENS = 6000
RECENT_MESSAGES_KEEP = 10
SUMMARIZE_AFTER = 16


def _estimate_tokens(text: str) -> int:
    return len(text) // CHARS_PER_TOKEN


def _tokens_for_messages(messages: list[dict]) -> int:
    return sum(_estimate_tokens(m["content"]) for m in messages)


def build_context(
    conversation,
    system_prompt: str,
    new_user_message: str,
) -> list[dict]:
    """
    Build a token-aware message list for the Groq API.

    Returns a list of {role, content} dicts that fits within the budget.
    """
    all_msgs = list(conversation.messages.all())

    context: list[dict] = [{"role": "system", "content": system_prompt}]

    if conversation.summary:
        context.append({
            "role": "system",
            "content": f"Summary of earlier conversation:\n{conversation.summary}",
        })

    recent = all_msgs[-RECENT_MESSAGES_KEEP:]
    for msg in recent:
        context.append({"role": msg.role, "content": msg.content})

    context.append({"role": "user", "content": new_user_message})

    total = _tokens_for_messages(context)
    while total > MAX_CONTEXT_TOKENS and len(context) > 3:
        for i, m in enumerate(context):
            if m["role"] != "system":
                context.pop(i)
                break
        total = _tokens_for_messages(context)

    return context


def maybe_summarize(conversation) -> None:
    """
    If the conversation has grown past the threshold, condense older
    messages into a running summary stored on the Conversation row.
    """
    msg_count = conversation.messages.count()
    if msg_count < SUMMARIZE_AFTER:
        return

    old_messages = list(conversation.messages.all())[:-RECENT_MESSAGES_KEEP]
    if not old_messages:
        return

    previous_summary = conversation.summary or ""

    old_text_parts = []
    for m in old_messages:
        snippet = m.content[:300]
        old_text_parts.append(f"{m.role}: {snippet}")
    old_text = "\n".join(old_text_parts)

    prompt = (
        "Condense the following conversation history into a concise summary "
        "(150 words max). Preserve key facts, decisions, code topics, and "
        "any user preferences mentioned. Do not use emojis.\n\n"
    )
    if previous_summary:
        prompt += f"Previous summary:\n{previous_summary}\n\n"
    prompt += f"New messages to incorporate:\n{old_text}"

    try:
        resp = requests.post(
            GROQ_API_URL,
            headers={
                "Authorization": f"Bearer {settings.GROQ_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": SUMMARY_MODEL,
                "messages": [
                    {
                        "role": "system",
                        "content": (
                            "You are a concise summarizer. Return only the "
                            "summary text, nothing else. No emojis."
                        ),
                    },
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.2,
                "max_tokens": 250,
            },
            timeout=15,
        )
        if resp.status_code == 200:
            summary = resp.json()["choices"][0]["message"]["content"].strip()
            conversation.summary = summary
            conversation.save(update_fields=["summary"])
            logger.info(
                "Summarized conversation %s (%d msgs -> %d char summary)",
                conversation.id,
                len(old_messages),
                len(summary),
            )
    except Exception:
        logger.debug("Conversation summarization failed", exc_info=True)
