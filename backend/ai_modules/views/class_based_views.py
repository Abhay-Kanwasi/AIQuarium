# Class based views
import os
import logging
import requests

from django.conf import settings
from django.http import HttpResponse

from rest_framework import status
from rest_framework import generics
from rest_framework.views import APIView
from rest_framework.response import Response


from ai_modules.models import AIModel
from ai_modules.serializers import AIModelSerializer, BlogRequestSerializer, ChatRequestSerializer

from utils.ai_modules_utils import generate_with_groq, generate_with_huggingface

from utils.aiquarium_utils import clean_response, generate_ai_script, generate_script_from_templates, get_available_packages

logger = logging.getLogger(__name__)

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
MODELS = [
            {
                "value": "deepseek-r1-distill-llama-70b",
                "label": "DeepSeek R1 Distill LLaMa 70B",
                "description": "Balanced performance and efficiency"
            },
            {
                "value": "llama-3.3-70b-versatile",
                "label": "LLaMa 3.3 70B Versatile",
                "description": "Versatile model with strong reasoning"
            },
            {
                "value": "qwen-qwq-32b",
                "label": "Qwen QWQ 32B",
                "description": "General purpose assistant"
            },
            {
                "value": "qwen-2.5-coder-32b", 
                "label": "Qwen 2.5 Coder 32B",
                "description": "Specialized for code generation"
            }
        ]
MODEL_LOOKUP = {m["value"]: m for m in MODELS}

class AIModelListCreateView(generics.ListCreateAPIView):
    queryset = AIModel.objects.all()
    serializer_class = AIModelSerializer

# Optional: detail view for retrieving/updating a single model
class AIModelDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = AIModel.objects.all()
    serializer_class = AIModelSerializer

class BlogGeneratorView(APIView):
    def post(self, request, *args, **kwargs):
        serializer = BlogRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        topic = data["topic"]
        tone = data.get("tone", "formal")
        api_provider = data["apiProvider"].lower()

        try:
            if api_provider == "huggingface":
                content = generate_with_huggingface(topic, tone)
            else:
                content = generate_with_groq(topic, tone)

            return Response({"content": content, "status": "success"}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class GroqPoweredChatView(APIView):
    def post(self, request):
        serializer = ChatRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        validated = serializer.validated_data
        model = validated.get("model")
        print(f'model {model} type of model {type(model)}')
        if model not in MODEL_LOOKUP:
            return Response(
                {"detail": f"Model must be one of: {', '.join(MODEL_LOOKUP.keys())}"},
                status=status.HTTP_400_BAD_REQUEST
            )

        payload = {
            "model": model,  # the actual string value needed by Groq
            "messages": validated["messages"],
            "temperature": validated.get("temperature", 0.7),
            "max_tokens": validated.get("max_tokens", 800),
            "stream": validated.get("stream", False)
        }

        headers = {
            "Authorization": f"Bearer {settings.GROQ_API_KEY}",
            "Content-Type": "application/json",
            "Groq-Organization": settings.GROQ_ORGANIZATION_ID
        }

        try:
            response = requests.post(GROQ_API_URL, headers=headers, json=payload, timeout=30)
            if response.status_code != 200:
                logger.error(f"Groq error: {response.status_code} - {response.text}")
                return Response({"detail": "Groq API error", "error": response.text}, status=response.status_code)

            data = response.json()
            assistant_message = data.get("choices", [{}])[0].get("message", {}).get("content", "")
            return Response({
                "response": clean_response(assistant_message),
                "model": model
            }, status=status.HTTP_200_OK)

        except requests.RequestException as e:
            logger.exception("Error calling Groq API")
            return Response({"detail": f"Error communicating with Groq API: {str(e)}"}, status=500)



class GroqPoweredModelListView(APIView):
    def get(self, request):
        return Response({"models": MODELS})


class StableScriptGeneratorView(APIView):
    """
    View for generating Linux scripts using the stable template-based engine.
    """
    
    def post(self, request, *args, **kwargs):
        try:
            data = request.data
            
            # Validate input
            if not isinstance(data, dict) or 'os' not in data or 'packages' not in data:
                return Response(
                    {"error": "Invalid request format. Expected {'os': string, 'packages': [{'id': string}]}"},
                    status=status.HTTP_400_BAD_REQUEST
                )
                
            os_id = data['os']
            packages = data['packages']
            
            logger.info(f"Generating stable script for {os_id} with packages: {[p['id'] for p in packages]}")
            
            # Generate the script
            script = generate_script_from_templates(os_id, packages)
            
            # Return as plain text
            return HttpResponse(script, content_type="text/plain")
            
        except ValueError as e:
            logger.error(f"Template error: {e}")
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.error(f"Unexpected error in stable script generation: {e}")
            return Response(
                {"error": f"An error occurred: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class BetaScriptGeneratorView(APIView):
    """
    View for generating Linux scripts using the beta AI-powered engine.
    """
    
    def post(self, request, *args, **kwargs):
        try:
            data = request.data
            
            # Validate input
            if not isinstance(data, dict) or 'os' not in data or 'packages' not in data:
                return Response(
                    {"error": "Invalid request format. Expected {'os': string, 'packages': [{'id': string}]}"},
                    status=status.HTTP_400_BAD_REQUEST
                )
                
            os_id = data['os']
            packages = data['packages']
            
            logger.info(f"Generating AI script for {os_id} with packages: {[p['id'] for p in packages]}")
            
            # Generate script using AI
            script = generate_ai_script(os_id, packages)
            
            # Return as plain text
            return HttpResponse(script, content_type="text/plain")
            
        except Exception as e:
            logger.error(f"Unexpected error in AI script generation: {e}")
            return Response(
                {"error": f"An error occurred: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class OSListView(APIView):
    """
    View for listing supported operating systems.
    """
    
    def get(self, request, *args, **kwargs):
        # Check which OS templates actually exist
        template_base_dir = "ai_modules/templates"
        supported_os = []
        
        # Predefined OS info
        os_info = {
            "ubuntu-22.04": "Ubuntu 22.04 LTS",
            "ubuntu-20.04": "Ubuntu 20.04 LTS", 
            "debian-11": "Debian 11 (Bullseye)",
            "centos-7": "CentOS 7",
            "fedora-36": "Fedora 36",
            "rhel-8": "Red Hat Enterprise Linux 8"
        }
        
        # Check which directories exist
        if os.path.isdir(template_base_dir):
            for os_id in os.listdir(template_base_dir):
                os_path = os.path.join(template_base_dir, os_id)
                if os.path.isdir(os_path):
                    supported_os.append({
                        "id": os_id,
                        "name": os_info.get(os_id, os_id.replace("-", " ").title())
                    })
        
        # Fallback to hardcoded list if no templates found
        if not supported_os:
            supported_os = [
                {"id": "ubuntu-22.04", "name": "Ubuntu 22.04 LTS"},
                {"id": "ubuntu-20.04", "name": "Ubuntu 20.04 LTS"},
                {"id": "debian-11", "name": "Debian 11 (Bullseye)"},
                {"id": "centos-7", "name": "CentOS 7"},
                {"id": "fedora-36", "name": "Fedora 36"},
                {"id": "rhel-8", "name": "Red Hat Enterprise Linux 8"}
            ]
        
        return Response(supported_os)


class PackagesListView(APIView):
    """
    View for listing available packages for a specific OS.
    """
    
    def get(self, request, *args, **kwargs):
        os_id = request.query_params.get('os')
        
        if not os_id:
            return Response(
                {"error": "OS parameter is required"},
                status=status.HTTP_400_BAD_REQUEST
            )
            
        logger.info(f"Getting packages for OS: {os_id}")
        
        # Path to template directory for the specified OS
        template_dir = f"ai_modules/templates/{os_id}"
        
        # Check if the directory exists
        if not os.path.isdir(template_dir):
            return Response(
                {"error": f"OS '{os_id}' not supported or templates not found"},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Get packages by scanning template files
        packages = get_available_packages(os_id)
        
        if not packages:
            # Fallback to basic package list if no templates found
            packages = [
                {
                    "id": "docker",
                    "display_name": "Docker Engine",
                    "version_options": ["latest", "20.10", "19.03"]
                },
                {
                    "id": "python",
                    "display_name": "Python",
                    "version_options": ["3.10", "3.9", "3.8", "3.7"]
                }
            ]
        
        return Response(packages)
