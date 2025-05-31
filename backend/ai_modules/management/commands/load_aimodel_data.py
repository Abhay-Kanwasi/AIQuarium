from django.core.management.base import BaseCommand

from ai_modules.models import AIModel

# Sample data — you can replace this with data loaded from a JSON file
DATA = [
        {
            "id": 1,
            "name": "Text-Summarization",
            "description": "This is a web-based text summarization app that leverages state-of-the-art Natural Language Processing (NLP) models from Hugging Face Transformers to generate concise, meaningful summaries from longer text inputs. Whether you're dealing with articles, reports, or long documents, this app helps you quickly extract the most important points using advanced transformer-based models like BART, T5, or Pegasus.",
            "categories": ["text-summarization", "nlp"],
            "rating": 5,
            "image_url": "AI_Text_Summarizer.png",
            "link": "ai/text-summarizer",
            "features": [
            "Natural language processing",
            "Context retention",
            "Multilingual support"
            ],
            "is_favorite": False
        },
        {
            "id": 2,
            "name": "Blog Generator",
            "description": "AI Blog Generator helps you quickly create engaging and well-structured blog posts using AI. Just enter a topic, choose a tone, and select an AI provider—your content is generated in seconds. Perfect for marketers, writers, and creators looking to save time.",
            "categories": [
            "Writing",
            "Content Creation",
            "Marketing",
            "Productivity",
            "AI Tools",
            "Blogging"
            ],
            "rating": 5,
            "image_url": "Blog_Generator.png",
            "link": "/ai/blog-generator",
            "features": [
            "AI-Powered Blog Generation",
            "Tone Customization",
            "Multiple AI Providers (Groq, Hugging Face)",
            "One-Click Copy",
            "Customizable Topics"
            ],
            "is_favorite": False
        },
        {
            "id": 3,
            "name": "Groq Powered Chat",
            "description": "Groq Powered Chat is a lightning-fast conversational AI tool that leverages state-of-the-art open-source models like LLaMa and Qwen via Groq’s ultra-efficient inference engine. Ideal for developers, researchers, and productivity users who need instant, high-quality AI responses.",
            "categories": [
                "Chat",
                "AI Tools",
                "Productivity",
                "Development",
                "Open-Source Models"
            ],
            "rating": 4.8,
            "image_url": "Groq_Chat.png",
            "link": "/ai/groq-powered-chat",
            "features": [
                "Powered by Groq LPU Acceleration",
                "Multiple Open-Source Models (LLaMa, DeepSeek, Qwen)",
                "Near-Instant Responses",
                "Custom Temperature & Token Settings",
                "Streamed or Non-Streamed Output"
            ],
            "is_favorite": False
        },
        {
            "id": 4,
            "name": "Linux Script Generator",
            "description": "Linux Script Generator is a powerful tool designed to help users create OS-specific shell scripts for installing common software packages. Whether you're a system administrator or a developer setting up a new environment, this tool streamlines the process with two flexible modes: a stable template-based mode and an AI-powered beta mode for intelligent recommendations.",
            "categories": [
                "Development",
                "System Utilities",
                "DevOps",
                "AI Tools",
                "Productivity"
            ],
            "rating": 4.7,
            "image_url": "Linux_Script_Generator.png",
            "link": "/ai/linux-script-generator",
            "features": [
                "Select your Linux OS (e.g., Ubuntu, Debian, Arch, etc.)",
                "Choose from a wide list of packages with version options",
                "Generate ready-to-run install scripts",
                "AI-Powered Beta Mode for intelligent package suggestions",
                "Template-Based Stable Mode for deterministic output"
            ],
            "is_favorite": False
            }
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
                    "is_favorite": item["is_favorite"]
                }
            )
            action = "Created" if created else "Updated"
            self.stdout.write(self.style.SUCCESS(f"{action}: {obj.name}"))
