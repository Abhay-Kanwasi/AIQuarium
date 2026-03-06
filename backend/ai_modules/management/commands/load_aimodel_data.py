from django.core.management.base import BaseCommand

from ai_modules.models import AIModel

DATA = [
    {
        "id": 1,
        "name": "Text Summarizer",
        "description": "Extracts concise summaries from long text using Groq-hosted LLMs. Sends raw text to an inference API and returns a condensed version -- useful for experimenting with prompt-based NLP tasks.",
        "categories": ["NLP", "LLM", "Groq"],
        "rating": 5,
        "image_url": "AI_Text_Summarizer.png",
        "link": "ai/text-summarizer",
        "features": [
            "Prompt-based summarization via Groq API",
            "Adjustable output length",
            "Copy and save results",
        ],
        "is_favorite": False,
        "project_type": "api_tool",
    },
    {
        "id": 2,
        "name": "Blog Generator",
        "description": "Generates structured blog posts from a topic and tone using either Groq or HuggingFace inference APIs. Demonstrates multi-provider integration and prompt engineering for long-form text generation.",
        "categories": ["NLP", "LLM", "Generative AI", "Groq", "HuggingFace"],
        "rating": 5,
        "image_url": "Blog_Generator.png",
        "link": "/ai/blog-generator",
        "features": [
            "Multi-provider (Groq + HuggingFace)",
            "Tone selection (formal, casual, technical, etc.)",
            "Markdown-rendered output with copy support",
        ],
        "is_favorite": False,
        "project_type": "api_tool",
    },
    {
        "id": 3,
        "name": "Groq Powered Chat",
        "description": "Conversational interface backed by multiple open-source LLMs (LLaMA, Qwen, GPT-OSS) via Groq's inference engine. Supports conversation history, context summarization, and model switching.",
        "categories": ["LLM", "Conversational AI", "Groq"],
        "rating": 4.8,
        "image_url": "Groq_Chat.png",
        "link": "/ai/groq-powered-chat",
        "features": [
            "Multiple model selection (LLaMA, Qwen, GPT-OSS)",
            "Persistent conversation history",
            "Smart context summarization for long chats",
            "Configurable temperature and token limits",
        ],
        "is_favorite": False,
        "project_type": "api_tool",
    },
    {
        "id": 4,
        "name": "Linux Script Generator",
        "description": "Generates OS-specific shell scripts for package installation. Stable mode uses YAML templates; beta mode calls an LLM for AI-generated scripts. Includes a full template CRUD manager.",
        "categories": ["DevOps", "Automation", "LLM"],
        "rating": 4.7,
        "image_url": "Linux_Script_Generator.png",
        "link": "/ai/linux-script-generator",
        "features": [
            "Template-based stable engine (YAML)",
            "AI-powered beta engine via Groq",
            "OS and package template management (CRUD)",
            "Download generated scripts",
        ],
        "is_favorite": False,
        "project_type": "api_tool",
    },
    {
        "id": 5,
        "name": "Linear Regression Explorer",
        "description": "Interactive linear regression built from scratch with NumPy gradient descent. Adjust hyperparameters, generate synthetic data, and watch the model learn in real time through scatter plots and loss curves.",
        "categories": ["Supervised Learning", "Regression", "Visualization"],
        "rating": 4.5,
        "image_url": "Linear_Regression.png",
        "link": "/ml/linear-regression",
        "features": [
            "Gradient descent from scratch (NumPy)",
            "Live scatter plot with regression line",
            "Loss curve visualization",
            "Tunable learning rate, epochs, noise, and data size",
        ],
        "is_favorite": False,
        "project_type": "ml_project",
    },
]


class Command(BaseCommand):
    help = "Load sample AI model data into the database"

    def handle(self, *args, **kwargs):
        for item in DATA:
            obj, created = AIModel.objects.update_or_create(
                name=item["name"],
                defaults={
                    "description": item["description"],
                    "categories": item["categories"],
                    "rating": item["rating"],
                    "image_url": item["image_url"],
                    "link": item["link"],
                    "features": item["features"],
                    "is_favorite": item["is_favorite"],
                    "project_type": item.get("project_type", "api_tool"),
                },
            )
            action = "Created" if created else "Updated"
            self.stdout.write(self.style.SUCCESS(f"{action}: {obj.name}"))
