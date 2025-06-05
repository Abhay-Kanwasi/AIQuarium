import requests
from huggingface_hub import InferenceClient

def huggingface_token_validation(token):
    client = InferenceClient(model="TinyLlama/TinyLlama-1.1B-Chat-v1.0", token=token)

    try:
        response = client.text_generation("Hello", max_new_tokens=10)
        print(response)
    except Exception as e:
        print(f"Error: {e}")

def huggingface_token_validation_using_url(token):
    url = "https://huggingface.co/api/whoami-v2" 
    response = requests.get(url, headers={"Authorization": f"Bearer {token}"})
    
    if response.status_code == 200:
        print("Token is valid!")
        print("User Info:", response.json())
    else:
        print(f"Token is invalid or expired. Status code: {response.status_code}")
        print("Response Body:", response.text)

if __name__ == "__main__":
    huggingface_token_validation_using_url(token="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")