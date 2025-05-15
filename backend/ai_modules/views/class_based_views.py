# Class based views
from rest_framework import generics

from ai_modules.models import AIModel
from ai_modules.serializers import AIModelSerializer


class AIModelListCreateView(generics.ListCreateAPIView):
    queryset = AIModel.objects.all()
    serializer_class = AIModelSerializer

# Optional: detail view for retrieving/updating a single model
class AIModelDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = AIModel.objects.all()
    serializer_class = AIModelSerializer