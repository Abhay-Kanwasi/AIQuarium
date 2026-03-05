import traceback
import logging
from django.utils import timezone
from django.http import JsonResponse
from django.db import DatabaseError, transaction
from django.core.exceptions import ValidationError
from django.utils.translation import gettext_lazy as _
from django.shortcuts import get_object_or_404
from django.contrib.auth.hashers import check_password
from django.contrib.auth.password_validation import validate_password, get_default_password_validators

from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.decorators import api_view, permission_classes
from rest_framework_simplejwt.exceptions import InvalidToken

from ..utils.WebUtil import *
from ..dao.loggingservice import logging_service
from ..models import Tenant, CustomUser
from ..serializers.loginSerializer import LoginSerializer, GoogleLoginSerializer
from ..serializers.tenantSerializer import TenantSerializer
from ..serializers.userSerializer import UserSerializer

logger = logging.getLogger(__name__)


@api_view(['POST'])
def login(request):
    try:
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        logging_service("LOGIN", "User Login", "User login successful")
        return Response(serializer.validated_data, status=status.HTTP_200_OK)
    except CustomUser.DoesNotExist:
        logger.warning("Login attempt for non-existent user.")
        return JsonResponse({'error': _('User does not exist')}, status=status.HTTP_404_NOT_FOUND)
    except InvalidToken as e:
        logger.warning(f"Invalid token: {str(e)}")
        return JsonResponse({'error': _('Invalid authentication token.')}, status=status.HTTP_401_UNAUTHORIZED)
    except Exception:
        logger.error("Unexpected login error", exc_info=True)
        return JsonResponse({'error': _('An unexpected error occurred.')}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
def register(request):
    tenant_name = request.data.get('tenant_name', '').strip()
    email = request.data.get('email', '').strip().lower()
    password1 = request.data.get('password1')
    password2 = request.data.get('password2')

    if not tenant_name:
        return JsonResponse({'error': [_('Tenant Name cannot be empty.')]}, status=status.HTTP_400_BAD_REQUEST)
    if not email:
        return JsonResponse({'error': [_('Email cannot be empty.')]}, status=status.HTTP_400_BAD_REQUEST)

    existing_tenant = Tenant.objects.filter(name=tenant_name).first()
    user = CustomUser(email=email, tenant=existing_tenant)

    try:
        validate_password(password1, user=user, password_validators=get_default_password_validators())
    except ValidationError as ve:
        logger.warning(f"Password validation error: {ve}")
        return JsonResponse({"error": [str(ve)]}, status=status.HTTP_400_BAD_REQUEST)

    if password1 != password2:
        return JsonResponse({"error": [_('Passwords do not match.')]}, status=status.HTTP_400_BAD_REQUEST)

    if CustomUser.objects.filter(email=email, tenant=existing_tenant).exists():
        return JsonResponse({"error": [_('You are already registered.')]}, status=status.HTTP_400_BAD_REQUEST)

    try:
        with transaction.atomic():
            tenant = Tenant.objects.create(name=tenant_name)
            user = CustomUser(
                email=email,
                tenant=tenant,
                is_owner_admin=True,
                first_name=''
            )
            user.set_password(password1)
            user.save()
            logging_service("INFO", "User Registration", f"New user registered: {email}")
            return JsonResponse({
                'success': [_('Registration successful; check your email to activate the account.')]
            }, status=status.HTTP_201_CREATED)
    except DatabaseError:
        logger.error("Database error during registration", exc_info=True)
        return JsonResponse({'error': _('User creation failed.')}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def listUsers(request):
    if not request.user.is_owner_admin:
        return JsonResponse({'error': _('Permission denied.')}, status=status.HTTP_403_FORBIDDEN)

    users = CustomUser.objects.filter(tenant=request.user.tenant)
    columns = [
        {'name': 'email', 'label': _('Email')},
        {'name': 'first_name', 'label': _('First Name')},
        {'name': 'last_name', 'label': _('Last Name')},
        {'name': 'last_login', 'label': _('Last Login')},
        {'name': 'is_active', 'label': _('Active')},
        {'name': 'is_owner_admin', 'label': _('Admin')},
        {'name': 'date_joined', 'label': _('Joining Date')}
    ]

    users_list = [{
        'email': u.email,
        'first_name': u.first_name,
        'last_name': u.last_name,
        'last_login': timezone.localtime(u.last_login).strftime("%d-%m-%Y %H:%M:%S") if u.last_login else '',
        'is_active': str(u.is_active),
        'is_owner_admin': str(u.is_owner_admin),
        'date_joined': timezone.localtime(u.date_joined).strftime("%d-%m-%Y %H:%M:%S")
    } for u in users]

    return JsonResponse({'columns': columns, 'data': users_list})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def getUserProfile(request):
    return JsonResponse(UserSerializer(request.user).data)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def updateUserProfile(request):
    serializer = UserSerializer(request.user, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def getTenantProfile(request):
    if not request.user.is_owner_admin:
        return JsonResponse({'error': _('Permission denied.')}, status=status.HTTP_403_FORBIDDEN)

    tenant = get_object_or_404(Tenant, id=request.user.tenant_id)
    return JsonResponse(TenantSerializer(tenant).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def updateTenantProfile(request):
    if not request.user.is_owner_admin:
        return JsonResponse({'error': _('Permission denied.')}, status=status.HTTP_403_FORBIDDEN)

    tenant = get_object_or_404(Tenant, id=request.user.tenant_id)
    if request.data.get('logo') == 'null':
        request.data['logo'] = None

    serializer = TenantSerializer(tenant, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def addUser(request):
    if not request.user.is_owner_admin:
        return JsonResponse({'error': _('Permission denied.')}, status=status.HTTP_403_FORBIDDEN)

    email = request.data.get('email', '').strip().lower()
    if not email:
        return JsonResponse({'error': [_('Email cannot be empty.')]}, status=400)

    if CustomUser.objects.filter(email=email).exists():
        return JsonResponse({'error': [_('User with this email already exists.')]}, status=400)

    try:
        with transaction.atomic():
            user = CustomUser(
                email=email,
                tenant=request.user.tenant,
                is_owner_admin=False,
                first_name=''
            )
            user.save()
    except Exception:
        logger.error("Error adding user", exc_info=True)
        return JsonResponse({'error': [_('Could not add user.')]}, status=400)

    users = CustomUser.objects.filter(tenant=request.user.tenant).values()
    return JsonResponse(list(users), safe=False)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def forgetPassword(request):
    user = request.user
    current_password = request.data.get('current_password')
    new_password = request.data.get('new_password')
    confirm_password = request.data.get('confirm_password')

    if not check_password(current_password, user.password):
        return Response({'error': _('Current password is incorrect.')}, status=status.HTTP_400_BAD_REQUEST)

    if new_password != confirm_password:
        return Response({'error': _('New passwords do not match.')}, status=status.HTTP_400_BAD_REQUEST)

    try:
        validate_password(new_password, user=user)
    except ValidationError as ve:
        return Response({'error': str(ve)}, status=status.HTTP_400_BAD_REQUEST)

    user.set_password(new_password)
    user.save()
    return Response({'success': _('Password changed successfully.')}, status=status.HTTP_200_OK)

@api_view(['POST'])
@permission_classes([AllowAny])
def google_login(request):
    try:
        serializer = GoogleLoginSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            
            # Generate JWT tokens (same as your regular login)
            refresh = RefreshToken.for_user(user)
            access_token = refresh.access_token
            
            logging_service("LOGIN", "Google Login", f"Google login: {user.email}")
            return Response({
                'access': str(access_token),
                'refresh': str(refresh),
                'user': {
                    'id': user.id,
                    'email': user.email,
                    'first_name': user.first_name,
                    'last_name': user.last_name,
                }
            }, status=status.HTTP_200_OK)
        else:
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
    except Exception as e:
        logger.error(f"Google login error: {str(e)}", exc_info=True)
        return Response({
            'error': ['An unexpected error occurred during Google login.']
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)