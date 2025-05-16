from .models import AIModel
from rest_framework import serializers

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

class MessageSerializer(serializers.Serializer):
    role = serializers.CharField()
    content = serializers.CharField()

class ChatRequestSerializer(serializers.Serializer):
    messages = MessageSerializer(many=True)
    model = serializers.CharField(default="deepseek-r1-distill-llama-70b")
    temperature = serializers.FloatField(default=0.7)
    max_tokens = serializers.IntegerField(default=800)
    stream = serializers.BooleanField(default=False)

class ChatResponseSerializer(serializers.Serializer):
    response = serializers.CharField()
    model = serializers.CharField()
