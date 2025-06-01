# Class based views
import os
import yaml
import logging
import requests

from django.conf import settings
from django.http import FileResponse, HttpResponse

from rest_framework import status
from rest_framework import generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser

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
TEMPLATES_BASE_DIR = "ai_modules/templates"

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
        
class OSCreateView(APIView):
    """
    Create new OS directory
    """
    def post(self, request, *args, **kwargs):
        try:
            data = request.data
            os_id = data.get('os_id')
            os_name = data.get('os_name', os_id)
            
            if not os_id:
                return Response(
                    {"error": "os_id is required"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Create directory
            os_dir = os.path.join(TEMPLATES_BASE_DIR, os_id)
            os.makedirs(os_dir, exist_ok=True)
            
            metadata = {
                'id': os_id,
                'name': os_name,
                'message': 'OS directory created successfully',
                'created_at': str(os.path.getctime(os_dir)) if os.path.exists(os_dir) else None
            }
            
            return Response({
                "metadata": metadata
            }, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            logger.error(f"OS creation failed: {str(e)}")
            return Response(
                {"error": f"Failed to create OS: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class OSListView(APIView):
    """
    Dynamically list all available OS directories
    """
    def get(self, request, *args, **kwargs):
        try:
            supported_os = []
            
            # Create templates directory if it doesn't exist
            os.makedirs(TEMPLATES_BASE_DIR, exist_ok=True)
            
            # Scan for OS directories
            for item in os.listdir(TEMPLATES_BASE_DIR):
                item_path = os.path.join(TEMPLATES_BASE_DIR, item)
                
                # Check if it's a directory
                if os.path.isdir(item_path):
                    os_id = item
                    
                    # Try to load OS metadata
                    metadata_path = os.path.join(item_path, '.os_info.yaml')
                    if os.path.exists(metadata_path):
                        try:
                            with open(metadata_path, 'r') as f:
                                metadata = yaml.safe_load(f)
                                os_name = metadata.get('name', self._format_os_name(os_id))
                        except:
                            os_name = self._format_os_name(os_id)
                    else:
                        os_name = self._format_os_name(os_id)
                    
                    # Count available packages
                    package_count = len([f for f in os.listdir(item_path) 
                                       if f.endswith('.yaml') and not f.startswith('.')])
                    
                    supported_os.append({
                        "id": os_id,
                        "name": os_name,
                        "package_count": package_count
                    })
            
            # Sort by name
            supported_os.sort(key=lambda x: x['name'])
            
            return Response(supported_os)
            
        except Exception as e:
            logger.error(f"Failed to list OS directories: {str(e)}")
            return Response(
                {"error": f"Failed to list operating systems: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def _format_os_name(self, os_id):
        """Convert OS ID to readable name"""
        name_mapping = {
            'ubuntu-22.04': 'Ubuntu 22.04 LTS',
            'ubuntu-20.04': 'Ubuntu 20.04 LTS',
            'ubuntu-18.04': 'Ubuntu 18.04 LTS',
            'debian-11': 'Debian 11 (Bullseye)',
            'debian-10': 'Debian 10 (Buster)',
            'centos-7': 'CentOS 7',
            'centos-8': 'CentOS 8',
            'fedora-36': 'Fedora 36',
            'fedora-37': 'Fedora 37',
            'rhel-8': 'Red Hat Enterprise Linux 8',
            'rhel-9': 'Red Hat Enterprise Linux 9',
            'arch': 'Arch Linux',
            'opensuse': 'openSUSE',
            'alpine': 'Alpine Linux'
        }
        
        return name_mapping.get(os_id, os_id.replace('-', ' ').replace('_', ' ').title())

class PackagesListView(APIView):
    """
    Dynamically list all available packages for a specific OS by scanning template files
    """
    def get(self, request, *args, **kwargs):
        try:
            os_id = request.query_params.get('os')
            
            if not os_id:
                return Response(
                    {"error": "OS parameter is required"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            template_dir = os.path.join(TEMPLATES_BASE_DIR, os_id)
            
            # Check if the directory exists
            if not os.path.isdir(template_dir):
                return Response(
                    {"error": f"OS '{os_id}' not found. Available OS directories: {self._get_available_os()}"},
                    status=status.HTTP_404_NOT_FOUND
                )
            
            packages = []
            
            # Scan all YAML files in the directory
            for filename in os.listdir(template_dir):
                if filename.endswith('.yaml') or filename.endswith('.yml'):
                    # Skip metadata files
                    if filename.startswith('.'):
                        continue
                        
                    package_id = os.path.splitext(filename)[0]
                    file_path = os.path.join(template_dir, filename)
                    
                    try:
                        # Load template to get metadata
                        with open(file_path, 'r') as f:
                            template_data = yaml.safe_load(f)
                        
                        if not isinstance(template_data, dict):
                            logger.warning(f"Invalid template format in {filename}")
                            continue
                        
                        # Extract package information
                        display_name = template_data.get('display_name', package_id.replace('-', ' ').replace('_', ' ').title())
                        description = template_data.get('description', f'{display_name} package')
                        version_options = template_data.get('version_options', ['latest'])
                        default_version = template_data.get('default_version', 'latest')
                        
                        # Validate that steps exist
                        if 'steps' not in template_data:
                            logger.warning(f"Template {filename} missing required 'steps' field")
                            continue
                        
                        packages.append({
                            "id": package_id,
                            "display_name": display_name,
                            "description": description,
                            "version_options": version_options,
                            "default_version": default_version,
                            "filename": filename
                        })
                        
                    except yaml.YAMLError as e:
                        logger.warning(f"Failed to parse YAML file {filename}: {str(e)}")
                        # Add basic package info even if template is malformed
                        packages.append({
                            "id": package_id,
                            "display_name": package_id.replace('-', ' ').replace('_', ' ').title(),
                            "description": f"{package_id} package (parsing error)",
                            "version_options": ["latest"],
                            "default_version": "latest",
                            "filename": filename,
                            "error": f"YAML parsing error: {str(e)}"
                        })
                    except Exception as e:
                        logger.warning(f"Failed to process template {filename}: {str(e)}")
                        continue
            
            # Sort packages by display name
            packages.sort(key=lambda x: x['display_name'])
            
            return Response({
                "os_id": os_id,
                "packages": packages,
                "total_count": len(packages)
            })
            
        except Exception as e:
            logger.error(f"Failed to list packages for {os_id}: {str(e)}")
            return Response(
                {"error": f"Failed to list packages: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def _get_available_os(self):
        """Get list of available OS directories"""
        try:
            if not os.path.exists(TEMPLATES_BASE_DIR):
                return []
            return [d for d in os.listdir(TEMPLATES_BASE_DIR) 
                    if os.path.isdir(os.path.join(TEMPLATES_BASE_DIR, d))]
        except:
            return []

class TemplateUploadView(APIView):
    """
    Upload YAML template files to specific OS directories
    """
    parser_classes = (MultiPartParser, FormParser)
    
    def post(self, request, *args, **kwargs):
        try:
            # Get form data
            os_id = request.data.get('os_id')
            template_file = request.FILES.get('template_file')
            
            if not os_id or not template_file:
                return Response(
                    {"error": "Both os_id and template_file are required"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Validate file extension
            if not template_file.name.endswith('.yaml') and not template_file.name.endswith('.yml'):
                return Response(
                    {"error": "Only YAML files (.yaml or .yml) are allowed"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Validate YAML content
            try:
                yaml_content = template_file.read().decode('utf-8')
                parsed_yaml = yaml.safe_load(yaml_content)
                template_file.seek(0)  # Reset file pointer
                
                # Basic validation of YAML structure
                if not isinstance(parsed_yaml, dict):
                    return Response(
                        {"error": "Invalid YAML format. Root must be a dictionary"},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                    
                # Check for required fields
                if 'steps' not in parsed_yaml or not isinstance(parsed_yaml['steps'], list):
                    return Response(
                        {"error": "YAML template must contain 'steps' field as a list"},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                    
            except yaml.YAMLError as e:
                return Response(
                    {"error": f"Invalid YAML format: {str(e)}"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            except UnicodeDecodeError:
                return Response(
                    {"error": "File must be UTF-8 encoded"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Create directory if it doesn't exist
            os_dir = os.path.join(TEMPLATES_BASE_DIR, os_id)
            os.makedirs(os_dir, exist_ok=True)
            
            # Save the file
            file_path = os.path.join(os_dir, template_file.name)
            with open(file_path, 'wb+') as destination:
                for chunk in template_file.chunks():
                    destination.write(chunk)
            
            # Get package name (filename without extension)
            package_name = os.path.splitext(template_file.name)[0]
            
            logger.info(f"Template uploaded successfully: {os_id}/{package_name}")
            
            return Response({
                "message": "Template uploaded successfully",
                "os_id": os_id,
                "package_name": package_name,
                "file_path": file_path
            }, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            logger.error(f"Template upload failed: {str(e)}")
            return Response(
                {"error": f"Upload failed: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class TemplateDownloadView(APIView):
    """
    Download YAML template files from specific OS directories
    """
    
    def get(self, request, *args, **kwargs):
        try:
            # Get query parameters
            os_id = request.query_params.get('os')
            package_id = request.query_params.get('package')
            
            if not os_id or not package_id:
                return Response(
                    {"error": "Both 'os' and 'package' parameters are required"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Construct file path - try both .yaml and .yml extensions
            os_dir = os.path.join(TEMPLATES_BASE_DIR, os_id)
            yaml_file_path = os.path.join(os_dir, f"{package_id}.yaml")
            yml_file_path = os.path.join(os_dir, f"{package_id}.yml")
            
            # Check which file exists
            file_path = None
            filename = None
            
            if os.path.exists(yaml_file_path):
                file_path = yaml_file_path
                filename = f"{package_id}.yaml"
            elif os.path.exists(yml_file_path):
                file_path = yml_file_path
                filename = f"{package_id}.yml"
            else:
                logger.warning(f"Template not found: {os_id}/{package_id}")
                return Response(
                    {"error": f"Template '{package_id}' not found for OS '{os_id}'"},
                    status=status.HTTP_404_NOT_FOUND
                )
            
            # Security check - ensure file is within templates directory
            templates_base_real = os.path.realpath(TEMPLATES_BASE_DIR)
            file_real = os.path.realpath(file_path)
            
            if not file_real.startswith(templates_base_real):
                logger.error(f"Attempted path traversal attack: {file_path}")
                return Response(
                    {"error": "Invalid file path"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Verify file is readable
            if not os.access(file_path, os.R_OK):
                logger.error(f"File not readable: {file_path}")
                return Response(
                    {"error": "File not accessible"},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
            
            # Create file response
            try:
                response = FileResponse(
                    open(file_path, 'rb'),
                    as_attachment=True,
                    filename=filename,
                    content_type='application/x-yaml'
                )
                
                logger.info(f"Template downloaded successfully: {os_id}/{package_id}")
                return response
                
            except IOError as e:
                logger.error(f"Error reading file {file_path}: {str(e)}")
                return Response(
                    {"error": "Error reading template file"},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
            
        except Exception as e:
            logger.error(f"Template download failed: {str(e)}")
            return Response(
                {"error": f"Download failed: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class TemplateDetailsView(APIView):
    """
    Get details of a specific template
    """
    def get(self, request, *args, **kwargs):
        try:
            os_id = request.query_params.get('os')
            package_id = request.query_params.get('package')
            
            if not os_id or not package_id:
                return Response(
                    {"error": "Both 'os' and 'package' parameters are required"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Try both .yaml and .yml extensions
            for ext in ['.yaml', '.yml']:
                template_path = os.path.join(TEMPLATES_BASE_DIR, os_id, f"{package_id}{ext}")
                if os.path.exists(template_path):
                    break
            else:
                return Response(
                    {"error": f"Template for {os_id}/{package_id} not found"},
                    status=status.HTTP_404_NOT_FOUND
                )
            
            # Load and return template content
            with open(template_path, 'r') as f:
                template_data = yaml.safe_load(f)
            
            return Response({
                "os_id": os_id,
                "package_id": package_id,
                "template_path": template_path,
                "content": template_data
            })
            
        except yaml.YAMLError as e:
            return Response(
                {"error": f"Invalid YAML format: {str(e)}"},
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as e:
            logger.error(f"Failed to get template details: {str(e)}")
            return Response(
                {"error": f"Failed to get template details: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class TemplateDeleteView(APIView):
    """
    Delete a specific template
    """
    def delete(self, request, *args, **kwargs):
        try:
            os_id = request.query_params.get('os')
            package_id = request.query_params.get('package')
            
            if not os_id or not package_id:
                return Response(
                    {"error": "Both 'os' and 'package' parameters are required"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Try both .yaml and .yml extensions
            deleted_file = None
            for ext in ['.yaml', '.yml']:
                template_path = os.path.join(TEMPLATES_BASE_DIR, os_id, f"{package_id}{ext}")
                if os.path.exists(template_path):
                    os.remove(template_path)
                    deleted_file = template_path
                    break
            
            if not deleted_file:
                return Response(
                    {"error": f"Template for {os_id}/{package_id} not found"},
                    status=status.HTTP_404_NOT_FOUND
                )
            
            return Response({
                "message": "Template deleted successfully",
                "deleted_file": deleted_file
            })
            
        except Exception as e:
            logger.error(f"Failed to delete template: {str(e)}")
            return Response(
                {"error": f"Failed to delete template: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )