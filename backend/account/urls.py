from rest_framework_simplejwt import views as jwt_views
from django.urls import path

from .views.userViews import login, register, forgetPassword, google_login
from .views.loggingViews import loggingApi, loggingDownload,download_logs

urlpatterns = [
    path('api/token/', jwt_views.TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', jwt_views.TokenRefreshView.as_view(), name='token_refresh'),
    path('api/login/', login, name='login'),
    path('api/auth/google/', google_login, name='google_login'),
    path('api/register/', register, name='register'),
    path('api/forget_password/', forgetPassword, name='forget_password'),
    path('api/logging/', loggingApi, name='loggingApi'),
    path('api/loggingDownload/', loggingDownload, name='loggingDownload'),
    path('api/download_logs/', download_logs, name='download_logs')
    # path('api/addUser/', addUser, name='addUser'),
]
