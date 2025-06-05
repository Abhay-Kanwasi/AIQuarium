import requests
from huggingface_hub import InferenceClient

def huggingface_model_avalability(model_id, token):
    client = InferenceClient(model=model_id, token=token)
    try:
        response = client.text_generation("Hello", max_new_tokens=10)
        print(response)
    except Exception as e:
        print(f"Error: {e}")

def huggingface_model_avalability_using_url(model_id, token):
    headers = {"Authorization": f"Bearer {token}"}
    payload = {
        "inputs": "User: Write a short LinkedIn post about AI trends in 2025.\nAssistant:",
        "parameters": {
            "max_new_tokens": 150,
            "temperature": 0.7,
            "return_full_text": False  
        }
    }

    try:
        response = requests.post(f"https://api-inference.huggingface.co/models/{model_id}",  headers=headers, json=payload)
        print(f'Testing model: {model_id}')
        print(f'Status Code: {response.status_code}')
        if response.status_code == 200:
            print(response.json()[0]["generated_text"])
        else:
            print(f"Error: {response.status_code}")
            print(response.text)
    except Exception as e:
        print("Request failed:")
        print(str(e))

if __name__ == "__main__":
    huggingface_model_avalability_using_url(model_id="HuggingFaceH4/zephyr-7b-beta", token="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")