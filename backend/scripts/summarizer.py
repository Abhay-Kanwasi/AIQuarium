import requests
from django.conf import settings

def summarize_text(payload: dict) -> str:
    """
    payload: {"text": "..."}
    returns: summary string

    Raises ValueError on bad input, requests.RequestException on HTTP errors.
    """
    text = payload.get("text", "")
    if not isinstance(text, str) or not text.strip():
        raise ValueError("`text` must be a non-empty string.")

    headers = {
        "Authorization": f"Bearer {settings.HUGGINGFACE_API_TOKEN}",
        "Content-Type": "application/json",
    }
    body = {
        "inputs": text,
        "parameters": {
            "max_length": 150,
            "min_length": 30,
            "do_sample": False,
        },
    }

    response = requests.post(settings.HUGGINGFACE_INFERENCE_URL, headers=headers, json=body, timeout=30)
    response.raise_for_status()

    # Hugging Face returns a list of dicts
    data = response.json()
    if not data or "summary_text" not in data[0]:
        raise ValueError("Unexpected response format from Hugging Face API.")

    return data[0]["summary_text"]
