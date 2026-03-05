import requests
from django.conf import settings

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

def summarize_text(text: str, max_words: int = 120):
    payload = {
        "model": "llama-3.1-8b-instant",
        "messages": [
            {"role": "system", "content": "You are a helpful summarization assistant. Do not use any emojis or emoticons in your response."},
            {
                "role": "user",
                "content": f"Summarize the following text in {max_words} words or less:\n\n{text}"
            }
        ],
        "temperature": 0.3,
        "max_tokens": 300
    }

    headers = {
        "Authorization": f"Bearer {settings.GROQ_API_KEY}",
        "Content-Type": "application/json"
    }

    response = requests.post(
        GROQ_API_URL,
        headers=headers,
        json=payload,
        timeout=30
    )

    if response.status_code != 200:
        raise Exception(f"Groq error: {response.text}")

    return response.json()["choices"][0]["message"]["content"].strip()
