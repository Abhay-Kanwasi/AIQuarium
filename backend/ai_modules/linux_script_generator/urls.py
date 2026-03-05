from django.urls import path
from .views import (
    BetaScriptGeneratorView,
    OSCreateView,
    OSDeleteView,
    OSListView,
    OSUpdateView,
    PackagesListView,
    StableScriptGeneratorView,
    TemplateDeleteView,
    TemplateDetailsView,
    TemplateDownloadView,
    TemplateUpdateView,
    TemplateUploadView,
)

urlpatterns = [
    path('os/', OSListView.as_view(), name='os-list'),
    path('os/create/', OSCreateView.as_view(), name='os-create'),
    path('os/<str:os_id>/', OSUpdateView.as_view(), name='os-update'),
    path('os/<str:os_id>/delete/', OSDeleteView.as_view(), name='os-delete'),
    path('packages', PackagesListView.as_view(), name='packages-list'),
    path('templates/upload/', TemplateUploadView.as_view(), name='template-upload'),
    path('templates/update/', TemplateUpdateView.as_view(), name='template-update'),
    path('templates/download/', TemplateDownloadView.as_view(), name='template-download'),
    path('templates/delete/', TemplateDeleteView.as_view(), name='template-delete'),
    path('templates/details/', TemplateDetailsView.as_view(), name='template-details'),
    path('generate/stable/', StableScriptGeneratorView.as_view(), name='stable-script-generator'),
    path('generate/beta/', BetaScriptGeneratorView.as_view(), name='beta-script-generator'),
]
