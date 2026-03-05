import os
import shutil
import yaml
import logging

from django.http import FileResponse, HttpResponse

from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from account.dao.loggingservice import logging_service
from utils.aiquarium_utils import generate_ai_script, generate_script_from_templates

logger = logging.getLogger(__name__)

TEMPLATES_BASE_DIR = "ai_modules/templates"


def _resolve_template_path(os_id: str, package_id: str) -> str | None:
    for ext in (".yaml", ".yml"):
        p = os.path.join(TEMPLATES_BASE_DIR, os_id, f"{package_id}{ext}")
        if os.path.exists(p):
            return p
    return None


def _validate_yaml_dict(raw: str):
    """Parse YAML string; return (parsed_dict, None) or (None, error_string)."""
    try:
        parsed = yaml.safe_load(raw)
    except yaml.YAMLError as e:
        return None, f"Invalid YAML: {e}"
    if not isinstance(parsed, dict):
        return None, "Root of YAML must be a dictionary"
    if "steps" not in parsed or not isinstance(parsed["steps"], list):
        return None, "YAML must contain a 'steps' key whose value is a list"
    return parsed, None


# ─── Script generators ──────────────────────────────────────────


class StableScriptGeneratorView(APIView):
    def post(self, request, *args, **kwargs):
        try:
            data = request.data
            if not isinstance(data, dict) or "os" not in data or "packages" not in data:
                return Response(
                    {"error": "Expected {'os': string, 'packages': [{'id': string}]}"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            script = generate_script_from_templates(data["os"], data["packages"])
            pkg_ids = [p.get("id", "") for p in data["packages"]]
            logging_service("INFO", "Script Generated (Stable)", f"OS: {data['os']}, Packages: {', '.join(pkg_ids)}")
            return HttpResponse(script, content_type="text/plain")
        except ValueError as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.exception("Stable script generation failed")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class BetaScriptGeneratorView(APIView):
    def post(self, request, *args, **kwargs):
        try:
            data = request.data
            if not isinstance(data, dict) or "os" not in data or "packages" not in data:
                return Response(
                    {"error": "Expected {'os': string, 'packages': [{'id': string}]}"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            script = generate_ai_script(data["os"], data["packages"])
            pkg_ids = [p.get("id", "") for p in data["packages"]]
            logging_service("INFO", "Script Generated (AI Beta)", f"OS: {data['os']}, Packages: {', '.join(pkg_ids)}")
            return HttpResponse(script, content_type="text/plain")
        except Exception as e:
            logger.exception("AI script generation failed")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ─── OS CRUD ────────────────────────────────────────────────────


class OSListView(APIView):
    def get(self, request, *args, **kwargs):
        try:
            os.makedirs(TEMPLATES_BASE_DIR, exist_ok=True)
            supported_os = []
            for item in sorted(os.listdir(TEMPLATES_BASE_DIR)):
                item_path = os.path.join(TEMPLATES_BASE_DIR, item)
                if not os.path.isdir(item_path):
                    continue

                os_name = item.replace("-", " ").replace("_", " ").title()
                meta_path = os.path.join(item_path, ".os_info.yaml")
                if os.path.exists(meta_path):
                    try:
                        with open(meta_path) as f:
                            meta = yaml.safe_load(f)
                        os_name = meta.get("name", os_name)
                    except Exception:
                        pass

                pkg_count = len(
                    [f for f in os.listdir(item_path) if (f.endswith(".yaml") or f.endswith(".yml")) and not f.startswith(".")]
                )
                supported_os.append({"id": item, "name": os_name, "package_count": pkg_count})

            supported_os.sort(key=lambda x: x["name"])
            return Response(supported_os)
        except Exception as e:
            logger.exception("Failed to list OS directories")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class OSCreateView(APIView):
    def post(self, request, *args, **kwargs):
        os_id = request.data.get("os_id", "").strip()
        os_name = request.data.get("os_name", "").strip() or os_id
        if not os_id:
            return Response({"error": "os_id is required"}, status=status.HTTP_400_BAD_REQUEST)

        os_dir = os.path.join(TEMPLATES_BASE_DIR, os_id)
        if os.path.exists(os_dir):
            return Response({"error": f"OS '{os_id}' already exists"}, status=status.HTTP_409_CONFLICT)

        try:
            os.makedirs(os_dir, exist_ok=True)
            with open(os.path.join(os_dir, ".os_info.yaml"), "w") as f:
                yaml.safe_dump({"id": os_id, "name": os_name}, f)
            return Response(
                {"message": "OS created", "id": os_id, "name": os_name},
                status=status.HTTP_201_CREATED,
            )
        except Exception as e:
            logger.exception("OS creation failed")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class OSUpdateView(APIView):
    def put(self, request, os_id, *args, **kwargs):
        os_dir = os.path.join(TEMPLATES_BASE_DIR, os_id)
        if not os.path.isdir(os_dir):
            return Response({"error": "OS not found"}, status=status.HTTP_404_NOT_FOUND)

        new_name = request.data.get("os_name", "").strip()
        if not new_name:
            return Response({"error": "os_name is required"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            meta_path = os.path.join(os_dir, ".os_info.yaml")
            meta = {}
            if os.path.exists(meta_path):
                with open(meta_path) as f:
                    meta = yaml.safe_load(f) or {}
            meta["name"] = new_name
            meta.setdefault("id", os_id)
            with open(meta_path, "w") as f:
                yaml.safe_dump(meta, f)
            return Response({"message": "OS updated", "id": os_id, "name": new_name})
        except Exception as e:
            logger.exception("OS update failed")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class OSDeleteView(APIView):
    def delete(self, request, os_id, *args, **kwargs):
        os_dir = os.path.join(TEMPLATES_BASE_DIR, os_id)
        if not os.path.isdir(os_dir):
            return Response({"error": "OS not found"}, status=status.HTTP_404_NOT_FOUND)

        real_base = os.path.realpath(TEMPLATES_BASE_DIR)
        real_dir = os.path.realpath(os_dir)
        if not real_dir.startswith(real_base):
            return Response({"error": "Invalid path"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            shutil.rmtree(os_dir)
            return Response({"message": f"OS '{os_id}' and all its templates deleted"})
        except Exception as e:
            logger.exception("OS deletion failed")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ─── Package / template listing ─────────────────────────────────


class PackagesListView(APIView):
    def get(self, request, *args, **kwargs):
        os_id = request.query_params.get("os")
        if not os_id:
            return Response({"error": "OS parameter is required"}, status=status.HTTP_400_BAD_REQUEST)

        template_dir = os.path.join(TEMPLATES_BASE_DIR, os_id)
        if not os.path.isdir(template_dir):
            return Response({"error": f"OS '{os_id}' not found"}, status=status.HTTP_404_NOT_FOUND)

        packages = []
        try:
            for filename in sorted(os.listdir(template_dir)):
                if not (filename.endswith(".yaml") or filename.endswith(".yml")):
                    continue
                if filename.startswith("."):
                    continue

                pkg_id = os.path.splitext(filename)[0]
                file_path = os.path.join(template_dir, filename)
                try:
                    with open(file_path) as f:
                        data = yaml.safe_load(f)
                    if not isinstance(data, dict) or "steps" not in data:
                        continue
                    packages.append({
                        "id": pkg_id,
                        "display_name": data.get("display_name", pkg_id.replace("-", " ").replace("_", " ").title()),
                        "description": data.get("description", ""),
                        "version_options": data.get("version_options", ["latest"]),
                        "default_version": data.get("default_version", "latest"),
                        "filename": filename,
                    })
                except Exception as exc:
                    logger.warning("Skipping %s: %s", filename, exc)

            return Response({"os_id": os_id, "packages": packages, "total_count": len(packages)})
        except Exception as e:
            logger.exception("Failed to list packages")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ─── Template CRUD ──────────────────────────────────────────────


class TemplateUploadView(APIView):
    """Accept either a file upload (template_file) or raw YAML (yaml_content + package_name)."""
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def post(self, request, *args, **kwargs):
        os_id = request.data.get("os_id", "").strip()
        if not os_id:
            return Response({"error": "os_id is required"}, status=status.HTTP_400_BAD_REQUEST)

        os_dir = os.path.join(TEMPLATES_BASE_DIR, os_id)
        if not os.path.isdir(os_dir):
            return Response({"error": f"OS '{os_id}' not found"}, status=status.HTTP_404_NOT_FOUND)

        template_file = request.FILES.get("template_file")
        yaml_content = request.data.get("yaml_content", "").strip() if not template_file else ""
        package_name = request.data.get("package_name", "").strip()

        if template_file:
            if not (template_file.name.endswith(".yaml") or template_file.name.endswith(".yml")):
                return Response({"error": "Only .yaml / .yml files are allowed"}, status=status.HTTP_400_BAD_REQUEST)
            try:
                raw = template_file.read().decode("utf-8")
            except UnicodeDecodeError:
                return Response({"error": "File must be UTF-8 encoded"}, status=status.HTTP_400_BAD_REQUEST)

            _, err = _validate_yaml_dict(raw)
            if err:
                return Response({"error": err}, status=status.HTTP_400_BAD_REQUEST)

            dest = os.path.join(os_dir, template_file.name)
            with open(dest, "w") as f:
                f.write(raw)

            pkg = os.path.splitext(template_file.name)[0]
            return Response(
                {"message": "Template uploaded", "os_id": os_id, "package_name": pkg},
                status=status.HTTP_201_CREATED,
            )

        if yaml_content:
            if not package_name:
                return Response({"error": "package_name is required when pasting YAML"}, status=status.HTTP_400_BAD_REQUEST)

            _, err = _validate_yaml_dict(yaml_content)
            if err:
                return Response({"error": err}, status=status.HTTP_400_BAD_REQUEST)

            dest = os.path.join(os_dir, f"{package_name}.yaml")
            with open(dest, "w") as f:
                f.write(yaml_content)

            return Response(
                {"message": "Template created from paste", "os_id": os_id, "package_name": package_name},
                status=status.HTTP_201_CREATED,
            )

        return Response(
            {"error": "Provide either template_file (file upload) or yaml_content + package_name (paste)"},
            status=status.HTTP_400_BAD_REQUEST,
        )


class TemplateUpdateView(APIView):
    """Update the YAML content of an existing template."""

    def put(self, request, *args, **kwargs):
        os_id = request.data.get("os_id", "").strip()
        package_id = request.data.get("package_id", "").strip()
        yaml_content = request.data.get("yaml_content", "").strip()

        if not os_id or not package_id or not yaml_content:
            return Response(
                {"error": "os_id, package_id, and yaml_content are all required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        path = _resolve_template_path(os_id, package_id)
        if not path:
            return Response({"error": "Template not found"}, status=status.HTTP_404_NOT_FOUND)

        _, err = _validate_yaml_dict(yaml_content)
        if err:
            return Response({"error": err}, status=status.HTTP_400_BAD_REQUEST)

        try:
            with open(path, "w") as f:
                f.write(yaml_content)
            return Response({"message": "Template updated", "os_id": os_id, "package_id": package_id})
        except Exception as e:
            logger.exception("Template update failed")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class TemplateDetailsView(APIView):
    def get(self, request, *args, **kwargs):
        os_id = request.query_params.get("os")
        package_id = request.query_params.get("package")
        if not os_id or not package_id:
            return Response({"error": "'os' and 'package' are required"}, status=status.HTTP_400_BAD_REQUEST)

        path = _resolve_template_path(os_id, package_id)
        if not path:
            return Response({"error": "Template not found"}, status=status.HTTP_404_NOT_FOUND)

        try:
            with open(path) as f:
                raw = f.read()
            parsed = yaml.safe_load(raw)
            return Response({"os_id": os_id, "package_id": package_id, "raw": raw, "content": parsed})
        except Exception as e:
            logger.exception("Failed to read template")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class TemplateDownloadView(APIView):
    def get(self, request, *args, **kwargs):
        os_id = request.query_params.get("os")
        package_id = request.query_params.get("package")
        if not os_id or not package_id:
            return Response({"error": "'os' and 'package' are required"}, status=status.HTTP_400_BAD_REQUEST)

        path = _resolve_template_path(os_id, package_id)
        if not path:
            return Response({"error": "Template not found"}, status=status.HTTP_404_NOT_FOUND)

        real_base = os.path.realpath(TEMPLATES_BASE_DIR)
        if not os.path.realpath(path).startswith(real_base):
            return Response({"error": "Invalid path"}, status=status.HTTP_400_BAD_REQUEST)

        filename = os.path.basename(path)
        return FileResponse(open(path, "rb"), as_attachment=True, filename=filename, content_type="application/x-yaml")


class TemplateDeleteView(APIView):
    def delete(self, request, *args, **kwargs):
        os_id = request.query_params.get("os")
        package_id = request.query_params.get("package")
        if not os_id or not package_id:
            return Response({"error": "'os' and 'package' are required"}, status=status.HTTP_400_BAD_REQUEST)

        path = _resolve_template_path(os_id, package_id)
        if not path:
            return Response({"error": "Template not found"}, status=status.HTTP_404_NOT_FOUND)

        os.remove(path)
        return Response({"message": "Template deleted"})
