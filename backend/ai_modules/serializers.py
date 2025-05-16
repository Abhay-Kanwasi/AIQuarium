from rest_framework import serializers
from .models import AIModel

class AIModelSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIModel
        fields = [
            'id', 'name', 'description', 'categories', 'rating',
            'image_url', 'link', 'features', 'is_favorite'
        ]

class BlogRequestSerializer(serializers.Serializer):
    topic = serializers.CharField()
    tone = serializers.CharField(required=False, default="formal")
    apiProvider = serializers.CharField()