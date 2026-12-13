from django.urls import path, include
from ai_modules.views.function_based_views import text_summarizer
from ai_modules.views.class_based_views import (
    AIModelDetailView,
    AIModelListCreateView,
    BlogGeneratorView,
    ConversationDetailView,
    ConversationListCreateView,
    GroqPoweredChatView,
    GroqPoweredModelListView,
)
from ai_modules.views.ml_views import LinearRegressionView, LinearRegressionUploadView

urlpatterns = [
    # function-based views
    path('text_summarizer/', text_summarizer, name='text_summarizer'),

    # class-based views
    path('models/', AIModelListCreateView.as_view(), name='ai-model-list'),
    path('models/<int:pk>/', AIModelDetailView.as_view(), name='ai-model-detail'),
    path('blog_generator/', BlogGeneratorView.as_view(), name='ai-blog-generator'),
    path('groq_powered_chat/', GroqPoweredChatView.as_view(), name='ai-groq-powered-chat'),
    path('groq_powered_models/', GroqPoweredModelListView.as_view(), name='ai-groq-powered-model-list'),

    # conversation history
    path('conversations/', ConversationListCreateView.as_view(), name='conversation-list'),
    path('conversations/<str:public_id>/', ConversationDetailView.as_view(), name='conversation-detail'),

    # linux script generator
    path('linux-script-generator/', include('ai_modules.linux_script_generator.urls')),

    # ML projects
    path('ml/linear-regression/', LinearRegressionView.as_view(), name='ml-linear-regression'),
    path('ml/linear-regression/upload/', LinearRegressionUploadView.as_view(), name='ml-linear-regression-upload'),
]
