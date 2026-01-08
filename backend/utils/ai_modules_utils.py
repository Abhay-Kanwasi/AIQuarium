import httpx
import logging
from django.conf import settings
from langchain_core.output_parsers import StrOutputParser

logger = logging.getLogger(__name__)

# ---------------------------
# Blog Output Parser (CORRECT)
# ---------------------------

_blog_parser = StrOutputParser()

def _parse_blog(text: str) -> str:
    """
    Safely parse blog output without breaking creativity.
    """
    if not text:
        return ""
    return _blog_parser.parse(text).strip()


# ---------------------------
# Groq Blog Generator
# ---------------------------

def generate_with_groq(topic, tone):
    if not settings.GROQ_API_KEY:
        raise Exception("GROQ API key not configured")

    prompt = f"""
        Write a well-structured, engaging, and informative blog post about {topic} in a {tone} tone.

        The blog should:
        - Start with a compelling hook that grabs attention
        - Be well-structured with headings
        - Provide insights, advice, or takeaways
        - Use storytelling or real-world examples
        - Maintain a conversational yet credible tone
        - End with a strong conclusion
    """

    FALLBACK_MODELS = [
        "llama-3.1-8b-instant",
        "qwen/qwen3-32b",
        "openai/gpt-oss-20b"
    ]

    with httpx.Client(timeout=60.0) as client:
        for model in FALLBACK_MODELS:
            try:
                response = client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {settings.GROQ_API_KEY}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "model": model,
                        "messages": [
                            {"role": "system", "content": "You are an expert blog writer."},
                            {"role": "user", "content": prompt}
                        ],
                        "temperature": 0.7,
                        "max_tokens": 2000
                    }
                )

                if response.status_code == 200:
                    data = response.json()
                    raw_blog = data["choices"][0]["message"]["content"]
                    logger.info(raw_blog)
                    logger.info("-----", _parse_blog(raw_blog))
                    return _parse_blog(raw_blog)

                # Handle decommissioned models
                try:
                    err = response.json().get("error", {})
                    if err.get("code") == "model_decommissioned" or \
                       "decommissioned" in err.get("message", "").lower():
                        continue
                except Exception:
                    pass

                raise Exception(f"Groq API error: {response.text}")

            except Exception as e:
                logger.warning(f"Groq model {model} failed: {e}")
                if model == FALLBACK_MODELS[-1]:
                    raise Exception(f"All Groq models failed: {str(e)}")

    raise Exception("All Groq models failed")


# ---------------------------
# Hugging Face Blog Generator
# ---------------------------

def generate_with_huggingface(topic, tone):
    if not settings.HUGGINGFACE_API_TOKEN:
        raise Exception("Hugging Face API key not configured")

    system_message = "You are an expert blog writer."
    user_message = f"""
        Write a well-structured, engaging, and informative blog post about {topic} in a {tone} tone.

        Include:
        - A compelling hook
        - Clear headings
        - Practical insights
        - Real-world examples
        - A strong conclusion
    """

    with httpx.Client(timeout=60.0) as client:
        response = client.post(
            "https://router.huggingface.co/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {settings.HUGGINGFACE_API_TOKEN}",
                "Content-Type": "application/json",
            },
            json={
                "model": "meta-llama/Llama-3.3-70B-Instruct",
                "messages": [
                    {"role": "system", "content": system_message},
                    {"role": "user", "content": user_message}
                ],
                "temperature": 0.7,
                "max_tokens": 2000,
            }
        )

    if response.status_code != 200:
        raise Exception(f"Hugging Face API error: {response.text}")

    data = response.json()
    raw_blog = data["choices"][0]["message"]["content"]
    return _parse_blog(raw_blog)
