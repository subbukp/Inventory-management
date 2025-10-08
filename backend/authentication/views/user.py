"""
User Management API Views

This module provides API endpoints for user management operations.
These views handle user listing, profile retrieval, and user administration.

Endpoints:
- GET /auth/api/users/ → List all users (admin only)
- GET /auth/api/users/{id}/ → Get specific user profile
- PATCH /auth/api/users/{id}/update/ → Update user profile

Security:
- All endpoints require authentication
- User listing requires admin permissions
- Users can view/edit their own profiles
- Admins can view/edit any profile
"""

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from pydantic import ValidationError

from ..services.user import UserService
from ..services.auth import get_test_user


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_users(request):
    """
    List all users with optional filtering.
    
    Query Parameters:
    - search: Search by username, email, or full name
    - role: Filter by user role (ADMIN, USER, VIEWER)
    
    Returns:
    - Paginated list of users with profiles
    
    Permissions:
    - Requires authentication
    - Admin users can see all users
    - Regular users see limited information
    """
    try:
        # Get current user (for now using test user)
        current_user = get_test_user()
        
        # Get query parameters
        search = request.GET.get('search', '')
        role_filter = request.GET.get('role', '')
        
        # Get users from service
        result = UserService.list_users(
            requesting_user=current_user,
            search=search if search else None,
            role_filter=role_filter if role_filter else None
        )
        
        return Response(result, status=status.HTTP_200_OK)
        
    except PermissionError as e:
        return Response({
            "error": "Permission denied",
            "detail": str(e)
        }, status=status.HTTP_403_FORBIDDEN)
        
    except Exception as e:
        return Response({
            "error": "Failed to list users",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_profile(request, user_id):
    """
    Get detailed profile for a specific user.
    
    Parameters:
    - user_id: ID of user to retrieve
    
    Returns:
    - Complete user profile information
    
    Permissions:
    - Users can view their own profile
    - Admins can view any profile
    - Others cannot view other profiles
    """
    try:
        # Get current user (for now using test user)
        current_user = get_test_user()
        
        # Get user profile from service
        result = UserService.get_user_profile(
            user_id=user_id,
            requesting_user=current_user
        )
        
        return Response(result, status=status.HTTP_200_OK)
        
    except PermissionError as e:
        return Response({
            "error": "Permission denied",
            "detail": str(e)
        }, status=status.HTTP_403_FORBIDDEN)
        
    except Exception as e:
        return Response({
            "error": "Failed to get user profile",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_user_profile(request, user_id):
    """
    Update user profile information.
    
    Parameters:
    - user_id: ID of user to update
    
    Body:
    - department: User's department
    - position: User's position
    - role: User's role (admin only)
    - permissions: User permissions (admin only)
    
    Returns:
    - Updated user profile
    
    Permissions:
    - Users can update their own basic profile
    - Admins can update any profile including roles/permissions
    """
    try:
        # Get current user (for now using test user)
        current_user = get_test_user()
        
        # Update user profile via service
        result = UserService.update_user_profile(
            user_id=user_id,
            update_data=request.data,
            requesting_user=current_user
        )
        
        return Response(result, status=status.HTTP_200_OK)
        
    except PermissionError as e:
        return Response({
            "error": "Permission denied", 
            "detail": str(e)
        }, status=status.HTTP_403_FORBIDDEN)
        
    except ValidationError as e:
        return Response({
            "error": "Validation failed",
            "detail": e.errors()
        }, status=status.HTTP_400_BAD_REQUEST)
        
    except Exception as e:
        return Response({
            "error": "Failed to update user profile",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
