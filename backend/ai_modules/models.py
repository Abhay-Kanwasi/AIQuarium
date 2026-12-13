import uuid

from django.conf import settings
from django.db import models


PROJECT_TYPE_CHOICES = [
    ("api_tool", "API Tool"),
    ("ml_project", "ML Project"),
]


class AIModel(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField()
    categories = models.JSONField(default=list)
    rating = models.FloatField()
    image_url = models.CharField(max_length=255)
    link = models.CharField(max_length=255)
    features = models.JSONField(default=list)
    is_favorite = models.BooleanField(default=False)
    project_type = models.CharField(
        max_length=20, choices=PROJECT_TYPE_CHOICES, default="api_tool"
    )

    def __str__(self):
        return self.name


class Conversation(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="conversations",
    )
    title = models.CharField(max_length=255, default="New Chat")
    model = models.CharField(max_length=100, default="llama-3.1-8b-instant")
    summary = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # External/public identifier for deep-linking (alphanumeric only).
    # This is the "single source of truth" for frontend URLs.
    public_id = models.CharField(
        max_length=32,
        unique=True,
        editable=False,
        default=lambda: uuid.uuid4().hex,
    )

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"{self.title} ({self.user.email})"


class ChatMessage(models.Model):
    ROLE_CHOICES = [
        ("user", "User"),
        ("assistant", "Assistant"),
        ("system", "System"),
    ]

    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name="messages",
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"{self.role}: {self.content[:50]}"