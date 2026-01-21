"""
Simple Authentication Views - Username/Password Login
Quick deployment solution without OAuth complexity
"""

import logging
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.permissions import AllowAny
from rest_framework.authentication import SessionAuthentication
from rest_framework.response import Response

logger = logging.getLogger('authentication.simple')


class CsrfExemptSessionAuthentication(SessionAuthentication):
    """Session authentication that doesn't enforce CSRF for login"""
    def enforce_csrf(self, request):
        return  # Skip CSRF check


@api_view(['POST'])
@permission_classes([AllowAny])
@authentication_classes([CsrfExemptSessionAuthentication])
def simple_login(request):
    """
    Simple username/password login endpoint.
    
    POST /auth/api/login/
    {
        "username": "admin",
        "password": "admin123"
    }
    """
    username = request.data.get('username')
    password = request.data.get('password')
    
    if not username or not password:
        return Response({
            'error': 'Username and password required'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Authenticate user
    user = authenticate(request, username=username, password=password)
    
    if user is not None:
        # Login successful
        login(request, user)
        
        logger.info(f"✅ User {username} logged in successfully")
        logger.info(f"   Session key: {request.session.session_key}")
        logger.info(f"   User authenticated: {request.user.is_authenticated}")
        
        response = Response({
            'success': True,
            'message': 'Login successful',
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'is_staff': user.is_staff,
                'is_superuser': user.is_superuser,
            }
        }, status=status.HTTP_200_OK)
        
        # Ensure session is saved
        request.session.save()
        
        return response
    else:
        logger.warning(f"❌ Failed login attempt for username: {username}")
        return Response({
            'error': 'Invalid username or password'
        }, status=status.HTTP_401_UNAUTHORIZED)


@api_view(['POST'])
@authentication_classes([CsrfExemptSessionAuthentication])
def simple_logout(request):
    """
    Simple logout endpoint.
    
    POST /auth/api/logout/
    """
    username = request.user.username if request.user.is_authenticated else 'anonymous'
    logout(request)
    
    logger.info(f"✅ User {username} logged out")
    
    return Response({
        'success': True,
        'message': 'Logged out successfully'
    }, status=status.HTTP_200_OK)

