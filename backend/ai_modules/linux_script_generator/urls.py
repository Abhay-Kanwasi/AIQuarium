from django.urls import path
from .views import (
    BetaScriptGeneratorView,
    OSCreateView,
    OSListView,
    PackagesListView,
    StableScriptGeneratorView,
    TemplateDeleteView,
    TemplateDetailsView,
    TemplateDownloadView,
    TemplateUploadView
)

urlpatterns = [
    path('os/', OSListView.as_view(), name='os-list'),
    path('packages', PackagesListView.as_view(), name='packages-list'),
    path('templates/os/create/', OSCreateView.as_view(), name='os-create'),
    path('templates/upload/', TemplateUploadView.as_view(), name='template-upload'),
    path('templates/download/', TemplateDownloadView.as_view(), name='template-download'),
    path('templates/delete/', TemplateDeleteView.as_view(), name='template-delete'),
    path('templates/details/', TemplateDetailsView.as_view(), name='template-details'),
    path('generate/stable/', StableScriptGeneratorView.as_view(), name='stable-script-generator'),
    path('generate/beta/', BetaScriptGeneratorView.as_view(), name='beta-script-generator'),
]
