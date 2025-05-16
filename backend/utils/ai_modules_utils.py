import os
import httpx
import logging
from django.conf import settings
from rest_framework.exceptions import APIException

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

    with httpx.Client(timeout=60.0) as client:
        response = client.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {settings.GROQ_API_KEY}",
                "Content-Type": "application/json"
            },
            json={
                "model": "llama3-70b-8192",
                "messages": [
                    {"role": "system", "content": "You are an expert blog writer."},
                    {"role": "user", "content": prompt}
                ],
                "temperature": 0.7,
                "max_tokens": 2000
            }
        )

    if response.status_code != 200:
        raise Exception("Error from Groq API: " + response.text)

    result = response.json()
    return result["choices"][0]["message"]["content"]

def generate_with_huggingface(topic, tone):
    try:
        if not settings.HF_API_KEY:
            raise Exception("Hugging Face API key not configured")

        prompt = f"""<s>[INST] Write a well-structured blog post about {topic} in a {tone} tone.

        The blog should include:
        - An attention-grabbing introduction
        - Structured body with headings
        - Insights or tips
        - A strong conclusion [/INST]</s>
        """

        with httpx.Client(timeout=60.0) as client:
            response = client.post(
                f"https://api-inference.huggingface.co/models/{settings.BLOG_HF_MODEL_ID}",
                headers={"Authorization": f"Bearer {settings.HF_API_KEY}"},
                json={"inputs": prompt, "parameters": {"max_new_tokens": 2000, "temperature": 0.7}}
            )

        if response.status_code != 200:
            raise Exception("Error from Hugging Face API: " + response.text)

        result = response.json()
        blog_content = result[0].get("generated_text", str(result[0])) if isinstance(result, list) else result.get("generated_text", str(result))
        return blog_content.split("[/INST]</s>")[-1].strip()
    except Exception as error:
        print(f'error {error}')