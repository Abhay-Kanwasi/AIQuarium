import httpx
import logging
from django.conf import settings

logger = logging.getLogger(__name__)

def generate_with_groq(topic, tone):
    if not settings.GROQ_API_KEY:
        raise Exception("GROQ API key not configured")

    prompt = f"""
    Write a well-structured, engaging, and informative blog post about {topic} in a {tone} tone.

    The blog should:
        Start with a compelling hook that grabs attention.
        Be well-structured with headings.
        Provide insights, advice, or takeaways.
        Use storytelling or real-world examples.
        Maintain a conversational yet credible tone.
        End with a strong conclusion.
    """

    FALLBACK_MODELS = ["llama-3.1-8b-instant", "qwen/qwen3-32b", "openai/gpt-oss-20b"]
    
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
                    result = response.json()
                    return result["choices"][0]["message"]["content"]
                
                # Check if model is decommissioned
                try:
                    err = response.json().get("error", {})
                    if err.get("code") == "model_decommissioned" or "decommissioned" in err.get("message", "").lower():
                        continue  # Try next fallback
                except Exception:
                    pass
                
                # If other error, raise it
                raise Exception("Error from Groq API: " + response.text)
            except Exception as e:
                if model == FALLBACK_MODELS[-1]:  # Last fallback
                    raise Exception(f"All Groq models failed: {str(e)}")
                continue

    raise Exception("All Groq models failed")

def generate_with_huggingface(topic, tone):
    try:
        if not settings.HUGGINGFACE_API_TOKEN:
            raise Exception("Hugging Face API key not configured")

        # Use OpenAI-style message format for the new router API
        system_message = "You are an expert blog writer."
        user_message = f"""Write a well-structured, engaging, and informative blog post about {topic} in a {tone} tone.

        The blog should include:
        - A compelling hook that grabs attention
        - Well-structured body with headings
        - Insights, advice, or takeaways
        - Real-world examples or storytelling
        - A strong conclusion
        """

        with httpx.Client(timeout=60.0) as client:
            # New router API uses OpenAI-compatible format: /v1/chat/completions
            response = client.post(
                "https://router.huggingface.co/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.HUGGINGFACE_API_TOKEN}"},
                json={
                    "model": "meta-llama/Llama-3.3-70B-Instruct",  # Using a free model available on router
                    "messages": [
                        {"role": "system", "content": system_message},
                        {"role": "user", "content": user_message}
                    ],
                    "temperature": 0.7,
                    "max_tokens": 2000
                }
            )

        if response.status_code != 200:
            raise Exception("Error from Hugging Face API: " + response.text)

        result = response.json()
        
        # OpenAI-compatible response format
        if "choices" in result and len(result["choices"]) > 0:
            blog_content = result["choices"][0].get("message", {}).get("content", "")
        else:
            raise Exception(f"Unexpected HuggingFace response format: {result}")
        
        return blog_content.strip() if blog_content else ""
        
    except Exception as error:
        print(f'HuggingFace error: {error}')
        raise  # Re-raise to propagate the error properly