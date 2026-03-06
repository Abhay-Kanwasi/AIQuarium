from rest_framework import serializers

from .models import AIModel, Conversation, ChatMessage


class AIModelSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIModel
        fields = [
            'id', 'name', 'description', 'categories', 'rating',
            'image_url', 'link', 'features', 'is_favorite', 'project_type'
        ]


class BlogRequestSerializer(serializers.Serializer):
    topic = serializers.CharField()
    tone = serializers.CharField(required=False, default="formal")
    apiProvider = serializers.CharField()


class MessageSerializer(serializers.Serializer):
    role = serializers.CharField()
    content = serializers.CharField()


class ChatRequestSerializer(serializers.Serializer):
    messages = MessageSerializer(many=True, required=False)
    conversation_id = serializers.IntegerField(required=False, allow_null=True)
    message = serializers.CharField(required=False)
    model = serializers.CharField(default="llama-3.1-8b-instant")
    temperature = serializers.FloatField(default=0.7)
    max_tokens = serializers.IntegerField(default=800)
    stream = serializers.BooleanField(default=False)

    def validate(self, data):
        if not data.get("message") and not data.get("messages"):
            raise serializers.ValidationError(
                "Either 'message' or 'messages' must be provided."
            )
        return data


class ChatMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatMessage
        fields = ["id", "role", "content", "created_at"]
        read_only_fields = ["id", "created_at"]


class ConversationListSerializer(serializers.ModelSerializer):
    message_count = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = ["id", "title", "model", "created_at", "updated_at", "message_count"]

    def get_message_count(self, obj):
        return obj.messages.count()


class ConversationDetailSerializer(serializers.ModelSerializer):
    messages = ChatMessageSerializer(many=True, read_only=True)

    class Meta:
        model = Conversation
        fields = ["id", "title", "model", "created_at", "updated_at", "messages"]
