"""
User Management API Views

This module provides API endpoints for user management operations.
These views handle user listing, profile retrieval, and user administration.

Endpoints:
- GET /auth/api/users/ → List all users (admin only)
- GET /auth/api/users/{id}/ → Get specific user profile
- PATCH /auth/api/users/{id}/update/ → Update user profile
- POST /auth/api/users/create/ → Create new user (admin only)

Security:
- All endpoints require authentication
- User listing requires admin permissions
- Users can view/edit their own profiles
- Admins can view/edit any profile
"""

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.authentication import SessionAuthentication
from pydantic import ValidationError
from django.contrib.auth.models import User
from django.db import transaction

from ..services.user import UserService
from ..models import UserProfile


class CsrfExemptSessionAuthentication(SessionAuthentication):
    """Session authentication without CSRF check for API endpoints"""
    def enforce_csrf(self, request):
        return


@api_view(['GET'])
@authentication_classes([CsrfExemptSessionAuthentication])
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
        # Get current authenticated user
        current_user = request.user
        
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
@authentication_classes([CsrfExemptSessionAuthentication])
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
        # Get current authenticated user
        current_user = request.user
        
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
@authentication_classes([CsrfExemptSessionAuthentication])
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
        # Get current authenticated user
        current_user = request.user
        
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


@api_view(['POST'])
@authentication_classes([CsrfExemptSessionAuthentication])
@permission_classes([IsAuthenticated])
def create_user(request):
    """
    Create a new user (admin only).
    
    Body:
    - username: Username for the new user (required)
    - email: Email address (required)
    - password: Password for the new user (required)
    - first_name: First name (optional)
    - last_name: Last name (optional)
    - role: User role - ADMIN, USER, VIEWER (default: VIEWER)
    - department: Department (optional)
    - position: Position/Job title (optional)
    
    Returns:
    - Created user profile
    
    Permissions:
    - Only admins can create new users
    """
    try:
        # Check if current user is admin
        current_user = request.user
        try:
            if not current_user.auth_profile.is_admin:
                return Response({
                    "error": "Permission denied",
                    "detail": "Only administrators can create users"
                }, status=status.HTTP_403_FORBIDDEN)
        except UserProfile.DoesNotExist:
            return Response({
                "error": "Permission denied",
                "detail": "User profile not found"
            }, status=status.HTTP_403_FORBIDDEN)
        
        # Validate required fields
        username = request.data.get('username')
        email = request.data.get('email')
        password = request.data.get('password')
        
        if not username:
            return Response({
                "error": "Validation failed",
                "detail": "Username is required"
            }, status=status.HTTP_400_BAD_REQUEST)
        
        if not email:
            return Response({
                "error": "Validation failed",
                "detail": "Email is required"
            }, status=status.HTTP_400_BAD_REQUEST)
        
        if not password:
            return Response({
                "error": "Validation failed",
                "detail": "Password is required"
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Check if username already exists
        if User.objects.filter(username=username).exists():
            return Response({
                "error": "Validation failed",
                "detail": f"Username '{username}' already exists"
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Check if email already exists
        if User.objects.filter(email=email).exists():
            return Response({
                "error": "Validation failed",
                "detail": f"Email '{email}' already exists"
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Create the user and profile atomically
        role = request.data.get('role', 'VIEWER')
        if role not in ['ADMIN', 'USER', 'VIEWER']:
            role = 'VIEWER'

        with transaction.atomic():
            new_user = User.objects.create_user(
                username=username,
                email=email,
                password=password,
                first_name=request.data.get('first_name', ''),
                last_name=request.data.get('last_name', ''),
            )

            profile = UserProfile.objects.create(
                user=new_user,
                role=role,
                department=request.data.get('department', ''),
                position=request.data.get('position', ''),
                provider='local'
            )
        
        # Return created user data
        user_data = {
            'id': new_user.id,
            'username': new_user.username,
            'email': new_user.email,
            'first_name': new_user.first_name,
            'last_name': new_user.last_name,
            'full_name': new_user.get_full_name() or new_user.username,
            'role': profile.role,
            'department': profile.department,
            'position': profile.position,
            'is_active': new_user.is_active,
            'permissions': {
                'can_add_items': profile.can_add_items,
                'can_edit_items': profile.can_edit_items,
                'can_assign_items': profile.can_assign_items,
                'can_delete_items': profile.can_delete_items,
                'can_view_reports': profile.can_view_reports,
                'can_manage_users': profile.can_manage_users,
                'is_admin': profile.is_admin,
            }
        }
        
        return Response(user_data, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        return Response({
            "error": "Failed to create user",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['DELETE'])
@authentication_classes([CsrfExemptSessionAuthentication])
@permission_classes([IsAuthenticated])
def delete_user(request, user_id):
    """
    Soft delete a user (set is_active = False).
    
    Parameters:
    - user_id: ID of user to delete
    
    Returns:
    - Success message
    
    Permissions:
    - Only admins can delete users
    - Users cannot delete themselves
    - Superusers cannot be deleted
    """
    try:
        # Check if current user is admin
        current_user = request.user
        try:
            if not current_user.auth_profile.is_admin:
                return Response({
                    "error": "Permission denied",
                    "detail": "Only administrators can delete users"
                }, status=status.HTTP_403_FORBIDDEN)
        except UserProfile.DoesNotExist:
            return Response({
                "error": "Permission denied",
                "detail": "User profile not found"
            }, status=status.HTTP_403_FORBIDDEN)
        
        # Get the user to delete
        try:
            target_user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({
                "error": "Not found",
                "detail": f"User with ID {user_id} not found"
            }, status=status.HTTP_404_NOT_FOUND)
        
        # Cannot delete yourself
        if target_user.id == current_user.id:
            return Response({
                "error": "Validation failed",
                "detail": "You cannot delete your own account"
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Cannot delete superusers
        if target_user.is_superuser:
            return Response({
                "error": "Validation failed",
                "detail": "Superuser accounts cannot be deleted"
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Soft delete - set is_active to False
        target_user.is_active = False
        target_user.save()
        
        return Response({
            "message": f"User '{target_user.username}' has been deactivated",
            "user_id": user_id
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            "error": "Failed to delete user",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@authentication_classes([CsrfExemptSessionAuthentication])
@permission_classes([IsAuthenticated])
def restore_user(request, user_id):
    """
    Restore a soft-deleted user (set is_active = True).
    
    Parameters:
    - user_id: ID of user to restore
    
    Returns:
    - Success message
    
    Permissions:
    - Only admins can restore users
    """
    try:
        # Check if current user is admin
        current_user = request.user
        try:
            if not current_user.auth_profile.is_admin:
                return Response({
                    "error": "Permission denied",
                    "detail": "Only administrators can restore users"
                }, status=status.HTTP_403_FORBIDDEN)
        except UserProfile.DoesNotExist:
            return Response({
                "error": "Permission denied",
                "detail": "User profile not found"
            }, status=status.HTTP_403_FORBIDDEN)
        
        # Get the user to restore (including inactive users)
        try:
            target_user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({
                "error": "Not found",
                "detail": f"User with ID {user_id} not found"
            }, status=status.HTTP_404_NOT_FOUND)
        
        # Check if already active
        if target_user.is_active:
            return Response({
                "error": "Validation failed",
                "detail": "User is already active"
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Restore - set is_active to True
        target_user.is_active = True
        target_user.save()
        
        return Response({
            "message": f"User '{target_user.username}' has been restored",
            "user_id": user_id
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            "error": "Failed to restore user",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@authentication_classes([CsrfExemptSessionAuthentication])
@permission_classes([IsAuthenticated])
def change_password(request):
    """
    Change password for the current user.
    
    Body:
    - current_password: Current password (required)
    - new_password: New password (required)
    - confirm_password: Confirm new password (required)
    
    Returns:
    - Success message
    
    Permissions:
    - User can only change their own password
    """
    try:
        current_user = request.user
        
        current_password = request.data.get('current_password')
        new_password = request.data.get('new_password')
        confirm_password = request.data.get('confirm_password')
        
        # Validate required fields
        if not current_password:
            return Response({
                "error": "Validation failed",
                "detail": "Current password is required"
            }, status=status.HTTP_400_BAD_REQUEST)
        
        if not new_password:
            return Response({
                "error": "Validation failed",
                "detail": "New password is required"
            }, status=status.HTTP_400_BAD_REQUEST)
        
        if not confirm_password:
            return Response({
                "error": "Validation failed",
                "detail": "Please confirm your new password"
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Check if new passwords match
        if new_password != confirm_password:
            return Response({
                "error": "Validation failed",
                "detail": "New passwords do not match"
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Check current password
        if not current_user.check_password(current_password):
            return Response({
                "error": "Validation failed",
                "detail": "Current password is incorrect"
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Check password strength (minimum requirements)
        if len(new_password) < 8:
            return Response({
                "error": "Validation failed",
                "detail": "New password must be at least 8 characters long"
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Check if new password is same as current
        if current_password == new_password:
            return Response({
                "error": "Validation failed",
                "detail": "New password must be different from current password"
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Change the password
        current_user.set_password(new_password)
        current_user.save()
        
        return Response({
            "message": "Password changed successfully"
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            "error": "Failed to change password",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@authentication_classes([CsrfExemptSessionAuthentication])
@permission_classes([IsAuthenticated])
def admin_reset_password(request, user_id):
    """
    Admin reset password for a user.
    
    Parameters:
    - user_id: ID of user to reset password for
    
    Body:
    - new_password: New password (required)
    
    Returns:
    - Success message
    
    Permissions:
    - Only admins can reset other users' passwords
    """
    try:
        current_user = request.user
        
        # Check if current user is admin
        try:
            if not current_user.auth_profile.is_admin:
                return Response({
                    "error": "Permission denied",
                    "detail": "Only administrators can reset user passwords"
                }, status=status.HTTP_403_FORBIDDEN)
        except UserProfile.DoesNotExist:
            return Response({
                "error": "Permission denied",
                "detail": "User profile not found"
            }, status=status.HTTP_403_FORBIDDEN)
        
        # Get the target user
        try:
            target_user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({
                "error": "Not found",
                "detail": f"User with ID {user_id} not found"
            }, status=status.HTTP_404_NOT_FOUND)
        
        new_password = request.data.get('new_password')
        
        if not new_password:
            return Response({
                "error": "Validation failed",
                "detail": "New password is required"
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Check password strength
        if len(new_password) < 8:
            return Response({
                "error": "Validation failed",
                "detail": "Password must be at least 8 characters long"
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Reset the password
        target_user.set_password(new_password)
        target_user.save()
        
        return Response({
            "message": f"Password reset successfully for user '{target_user.username}'"
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            "error": "Failed to reset password",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
