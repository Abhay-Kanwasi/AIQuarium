import os
from dotenv import load_dotenv
from textwrap import dedent
from langchain_groq import ChatGroq
from langchain_huggingface import HuggingFaceEndpoint

load_dotenv()

def main():
    chat_groq = ChatGroq(
        api_key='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',
        model_name="llama3-70b-8192"
    )

    response = chat_groq.invoke("Write a short 40 words LinkedIn post about AI trends in 2025")
    print(f"Response from Groq:\n{response.content}\n")

    chat_huggingface = HuggingFaceEndpoint(
        repo_id="HuggingFaceH4/zephyr-7b-beta",
        huggingfacehub_api_token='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',
        temperature=0.7,
        max_new_tokens=512
    )

    response = chat_huggingface.invoke("Write a short 40 words LinkedIn post about AI trends in 2025")
    print(f"Response from HuggingFace:\n{response}")

if __name__ == "__main__":
    main()