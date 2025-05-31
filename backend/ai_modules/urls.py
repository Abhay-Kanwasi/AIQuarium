from django.urls import path

from ai_modules.views.function_based_views import text_summarizer
from ai_modules.views.class_based_views import AIModelDetailView, AIModelListCreateView, BetaScriptGeneratorView, BlogGeneratorView, GroqPoweredChatView, GroqPoweredModelListView, OSCreateView, OSListView, PackagesListView, StableScriptGeneratorView, TemplateDeleteView, TemplateDetailsView, TemplateUploadView

urlpatterns = [
    # function based urls
    path('text_summarizer/', text_summarizer, name='text_summarizer'),

    # class based urls
    path('models/', AIModelListCreateView.as_view(), name='ai-model-list'),
    path('models/<int:pk>/', AIModelDetailView.as_view(), name='ai-model-detail'),
    
    path('blog_generator/', BlogGeneratorView.as_view(), name='ai-blog-generator'),
    
    path('groq_powered_chat/', GroqPoweredChatView.as_view(), name='ai-groq-powered-chat'),
    path('groq_powered_models/', GroqPoweredModelListView.as_view(), name='ai-groq-powered-model-list'),

    path('linux/os/', OSListView.as_view(), name='os-list'),
    path('templates/os/create/', OSCreateView.as_view(), name='os-create'),
    path('linux/packages/', PackagesListView.as_view(), name='packages-list'),
    path('templates/upload/', TemplateUploadView.as_view(), name='template-upload'),
    path('templates/delete/', TemplateDeleteView.as_view(), name='template-delete'),
    path('templates/details/', TemplateDetailsView.as_view(), name='template-details'),
    path('linux/generate/stable/', StableScriptGeneratorView.as_view(), name='stable-script-generator'),
    path('linux/generate/beta/', BetaScriptGeneratorView.as_view(), name='beta-script-generator'),
]