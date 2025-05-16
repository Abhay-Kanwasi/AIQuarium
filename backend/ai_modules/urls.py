from django.urls import path

from ai_modules.views.function_based_views import text_summarizer
from ai_modules.views.class_based_views import AIModelDetailView, AIModelListCreateView, BlogGeneratorView


urlpatterns = [
    # function based urls
    path('text_summarizer/', text_summarizer, name='text_summarizer'),

    # class based urls
    path('models/', AIModelListCreateView.as_view(), name='ai-model-list'),
    path('models/<int:pk>/', AIModelDetailView.as_view(), name='ai-model-detail'),
    
    path('blog_generator/', BlogGeneratorView.as_view(), name='ai-blog-generator')
]