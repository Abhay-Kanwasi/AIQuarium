import logging

from django.contrib.auth.models import update_last_login
from django.conf import settings
from django.contrib.auth import get_user_model

from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.settings import api_settings

from google.oauth2 import id_token
from google.auth.transport import requests

from .userSerializer import UserSerializer

User = get_user_model()
logger = logging.getLogger(__name__)

class LoginSerializer(TokenObtainPairSerializer):

    def validate(self, attrs):
        data = super().validate(attrs)

        refresh = self.get_token(self.user)
        try:
            data['user'] = UserSerializer(self.user).data
            data['refresh'] = str(refresh)
            data['access'] = str(refresh.access_token)
        except Exception as e: 
            print(f'the error as :- {e}')
        if api_settings.UPDATE_LAST_LOGIN:
            update_last_login(None, self.user)

        return data
    
class GoogleLoginSerializer(serializers.Serializer):
    
    token = serializers.CharField(required=True)

    def validate_token(self, token):
        try:
            # Verify the token with Google
            idinfo = id_token.verify_oauth2_token(
                token, 
                requests.Request(), 
                settings.GOOGLE_OAUTH2_CLIENT_ID
            )
            
            if idinfo['iss'] not in ['accounts.google.com', 'https://accounts.google.com']:
                raise serializers.ValidationError('Wrong issuer.')
            
            return idinfo
        except Exception as e:
            logger.error(f"Google token verification failed: {str(e)}")
            raise serializers.ValidationError('Invalid token.')

    def create(self, validated_data):
        idinfo = validated_data['token']
        email = idinfo.get('email')
        first_name = idinfo.get('given_name', '')
        last_name = idinfo.get('family_name', '')
        
        try:
            # Try to get existing user
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            # Create new user
            # Use name or email part as account/tenant name
            account_name = f"{first_name} {last_name}".strip() or email.split('@')[0]
            user = User.objects.create_user(
                email=email,
                accountname=account_name,
                first_name=first_name,
                last_name=last_name,
                is_owner_admin=True,  # Adjust based on your logic
            )
            # Set an unusable password since they'll login via Google
            user.set_unusable_password()
            user.save()
        
        return user