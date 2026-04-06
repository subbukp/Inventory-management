"""
Core Authentication Views

This file contains API endpoints for core authentication operations.
These views handle the authentication state and user session management.

Endpoint Categories:
1. Authentication Status: Check if user is logged in
2. Current User: Get logged-in user information  
3. Logout: End user session

View Design:
- Session-based authentication (Django sessions)
- JSON responses only
- Proper HTTP status codes
- Pydantic schema validation
- Comprehensive error handling

Frontend Integration:
- Used by React auth context
- Called on page load to check auth status
- Handle user logout
- Get user permissions for UI
"""

import logging
from django.contrib.auth import logout
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from pydantic import ValidationError
from django.http import HttpResponseRedirect

from ..services import AuthService, UserService
from ..schemas import (
    AuthStatusSchema,
    LogoutRequestSchema,
    LogoutResponseSchema
)

logger = logging.getLogger('authentication.views')


@api_view(['GET'])
@permission_classes([AllowAny])
def get_auth_status(request):
    """
    Check authentication status without requiring authentication.
    
    This endpoint tells the frontend whether the user is logged in
    and provides necessary information for routing and UI rendering.
    
    Use Cases:
    - Frontend app initialization (check if user logged in)
    - Route protection (redirect to login if needed)
    - UI state management (show login vs dashboard)
    - Provider information (which OAuth provider to use)
    
    Authentication: None required
    Returns: Authentication status and user info if logged in
    """
    
    try:
        # ✅ Use service to check auth status
        auth_data = AuthService.check_auth_status(request)
        
        # ✅ Validate response with Pydantic
        validated_response = AuthStatusSchema(**auth_data)
        
        return Response(
            validated_response.model_dump(), 
            status=status.HTTP_200_OK
        )
        
    except Exception as e:
        logger.error(f"❌ Auth status check error: {e}")
        return Response({
            "authenticated": False,
            "error": "Failed to check authentication status",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_current_user(request):
    """
    Get current authenticated user information.
    
    This endpoint returns complete information about the currently
    logged-in user including profile data and permissions.
    
    Use Cases:
    - Frontend user context initialization
    - User profile page data
    - Permission-based UI rendering
    - User info display in header/sidebar
    
    Authentication: Required (must be logged in)
    Returns: Complete user profile with permissions
    """
    
    try:
        # ✅ Use service to get user info
        user_data = AuthService.get_user_info(request.user)
        
        return Response(user_data, status=status.HTTP_200_OK)
        
    except Exception as e:
        logger.error(f"❌ Error getting current user {request.user.username}: {e}")
        return Response({
            "error": "Failed to get user information",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_user(request):
    """
    Logout current user and end session.
    """
    
    try:
        # ✅ Validate request data (if any)
        logout_data = LogoutRequestSchema(**request.data) if request.data else LogoutRequestSchema()
        
        # ✅ Use service to handle logout
        logout_result = AuthService.logout_user(request.user, request)
        
        # ✅ Clear Django session
        logout(request)
        
        # ✅ Build response
        response_data = LogoutResponseSchema(
            success=True,
            message=logout_result['message'],
            redirect_url=logout_data.redirect_url or logout_result['redirect_url'],
            provider=logout_result.get('provider'),
        )
        
        # ✅ Create response with explicit cookie clearing
        response = Response(
            response_data.model_dump(), 
            status=status.HTTP_200_OK
        )
        
        # ✅ Explicitly clear cookies - environment configurable
        from django.conf import settings
        domain = settings.config('COOKIE_DOMAIN', default='localhost') if hasattr(settings, 'config') else 'localhost'
        response.delete_cookie('sessionid', path='/', domain=domain)
        response.delete_cookie('csrftoken', path='/', domain=domain)
        response.delete_cookie('sessionid', path='/')
        response.delete_cookie('csrftoken', path='/')
        
        return response
        
    except ValidationError as e:
        return Response({
            "error": "Invalid logout request",
            "detail": e.errors()
        }, status=status.HTTP_400_BAD_REQUEST)
        
    except Exception as e:
        logger.error(f"❌ Logout error for {request.user.username}: {e}")
        return Response({
            "error": "Logout failed",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([AllowAny])  # Allow anyone to access logout
def logout_redirect(request):
    """
    Logout and redirect - handles cookie clearing better
    """
    try:
        if request.user.is_authenticated:
            logout(request)
        
        # Create redirect response - use configured frontend URL
        from django.conf import settings
        frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:3001')
        response = HttpResponseRedirect(frontend_url)
        
        # Clear cookies - environment configurable
        domain = settings.config('COOKIE_DOMAIN', default='localhost') if hasattr(settings, 'config') else 'localhost'
        response.delete_cookie('sessionid', path='/', domain=domain)
        response.delete_cookie('csrftoken', path='/', domain=domain)
        response.delete_cookie('sessionid', path='/')
        response.delete_cookie('csrftoken', path='/')
        
        return response
        
    except Exception as e:
        from django.conf import settings
        frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:3001')
        return HttpResponseRedirect(frontend_url)