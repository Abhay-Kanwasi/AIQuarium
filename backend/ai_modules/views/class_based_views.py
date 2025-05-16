# Class based views
from rest_framework import status
from rest_framework import generics
from rest_framework.views import APIView
from rest_framework.response import Response

from ai_modules.models import AIModel
from ai_modules.serializers import AIModelSerializer, BlogRequestSerializer

from utils.ai_modules_utils import generate_with_groq, generate_with_huggingface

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