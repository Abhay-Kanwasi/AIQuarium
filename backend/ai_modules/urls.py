from django.urls import path, include
from ai_modules.views.function_based_views import text_summarizer
from ai_modules.views.class_based_views import (
    AIModelDetailView,
    AIModelListCreateView,
    BlogGeneratorView,
    GroqPoweredChatView,
    GroqPoweredModelListView
)

urlpatterns = [
    # function-based views
    path('text_summarizer/', text_summarizer, name='text_summarizer'),

    # class-based views
    path('models/', AIModelListCreateView.as_view(), name='ai-model-list'),
    path('models/<int:pk>/', AIModelDetailView.as_view(), name='ai-model-detail'),
    path('blog_generator/', BlogGeneratorView.as_view(), name='ai-blog-generator'),
    path('groq_powered_chat/', GroqPoweredChatView.as_view(), name='ai-groq-powered-chat'),
    path('groq_powered_models/', GroqPoweredModelListView.as_view(), name='ai-groq-powered-model-list'),

    # include the linux_script_generator URLs
    path('linux-script-generator/', include('ai_modules.linux_script_generator.urls')),
]
