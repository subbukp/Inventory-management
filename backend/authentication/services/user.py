"""
User Management Service

This service handles user management operations including:
- User profile management
- User listing and search
- Permission management
- User administration

Service Responsibilities:
- Manage user profiles and roles
- Handle user permission changes
- Provide user data for dropdowns and lists
- Validate user operations
- Log user management events

Called By:
- User management API views
- Assignment system (for user selection)
- Admin interfaces
- Frontend user components
"""

import logging
from typing import List, Dict, Any, Optional
from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Q
from pydantic import ValidationError

from ..models import UserProfile
from ..models import AuthenticationLog
from ..schemas import (
    UserProfileSchema, 
    UserListResponseSchema,
    UserUpdateRequestSchema,
    UserPermissionsSchema
)

logger = logging.getLogger('authentication.user_service')


class UserService:
    """
    User management service.
    
    This service provides high-level user management operations
    that abstract database operations and business rules.
    """
    
    @staticmethod
    def get_user_profile(user_id: int, requesting_user: User) -> Dict[str, Any]:
        """
        Get complete user profile information.
        
        This method returns detailed user information with
        proper permission checking.
        
        Permission Rules:
        - Users can always view their own profile
        - Admins can view any user's profile
        - Others cannot view other profiles
        
        Parameters:
        - user_id: ID of user to retrieve
        - requesting_user: User making the request
        
        Returns:
        - Complete user profile data
        
        Used By:
        - User profile page
        - User management interface
        - Assignment user selection
        """
        
        try:
            # ✅ Get target user
            target_user = User.objects.get(id=user_id)
            
            # ✅ Check permissions
            if not UserService._can_view_user_profile(requesting_user, target_user):
                raise PermissionError("You don't have permission to view this user's profile")
            
            # ✅ Get user profile
            profile, created = UserProfile.objects.get_or_create(
                user=target_user,
                defaults={
                    'role': 'VIEWER',
                    'provider': 'unknown',
                }
            )
            
            if created:
                logger.info(f"📝 Created default profile for {target_user.username}")
            
            # ✅ Build complete user data
            user_data = {
                # Basic info
                'id': target_user.id,
                'username': target_user.username,
                'email': target_user.email,
                'first_name': target_user.first_name,
                'last_name': target_user.last_name,
                'full_name': target_user.get_full_name() or target_user.username,
                'is_active': target_user.is_active,
                'date_joined': target_user.date_joined,
                'last_login': target_user.last_login,
                
                # Profile info
                'role': profile.role,
                'department': profile.department,
                'position': profile.position,
                'employee_id': profile.employee_id,
                'provider': profile.provider,
                'provider_id': profile.provider_id,
                'last_sso_login': profile.last_sso_login,
                
                # Permissions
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
            
            # ✅ Validate with Pydantic
            validated_data = UserProfileSchema(**user_data)
            
            return validated_data.model_dump()
            
        except User.DoesNotExist:
            logger.warning(f"⚠️ User {user_id} not found")
            raise ValueError(f"User with ID {user_id} not found")
            
        except Exception as e:
            logger.error(f"❌ Error getting user profile {user_id}: {e}")
            raise
    
    @staticmethod
    def list_users(requesting_user: User, search: Optional[str] = None, 
                  role_filter: Optional[str] = None) -> Dict[str, Any]:
        """
        List all users with filtering and search.
        
        This method provides user lists for:
        - User management interface
        - Assignment user selection dropdowns
        - User search functionality
        
        Permission Rules:
        - Only admins can list all users
        - Regular users see limited information
        
        Parameters:
        - requesting_user: User making the request
        - search: Search term for username/email/name
        - role_filter: Filter by specific role
        
        Returns:
        - Paginated list of users with profiles
        
        Used By:
        - User management page
        - Assignment form user dropdown
        - User search components
        """
        
        try:
            # ✅ Check permission to list users
            if not UserService._can_manage_users(requesting_user):
                raise PermissionError("Admin access required to list users")
            
            # ✅ Build query - include all users (active and inactive) for admin management
            queryset = User.objects.all().select_related('auth_profile')
            
            # ✅ Apply search filter
            if search:
                queryset = queryset.filter(
                    Q(username__icontains=search) |
                    Q(email__icontains=search) |
                    Q(first_name__icontains=search) |
                    Q(last_name__icontains=search)
                )
            
            # ✅ Apply role filter
            if role_filter:
                queryset = queryset.filter(auth_profile__role=role_filter)
            
            # ✅ Build user list
            users_data = []
            for user in queryset:
                try:
                    profile = user.auth_profile
                except UserProfile.DoesNotExist:
                    # Create default profile for users without one
                    profile = UserProfile.objects.create(
                        user=user,
                        role='VIEWER',
                        provider='unknown'
                    )
                
                user_info = {
                    'id': user.id,
                    'username': user.username,
                    'email': user.email,
                    'first_name': user.first_name or '',
                    'last_name': user.last_name or '',
                    'full_name': user.get_full_name() or user.username,
                    'role': profile.role,
                    'department': profile.department,
                    'position': profile.position,
                    'employee_id': profile.employee_id,
                    'provider': profile.provider,
                    'provider_id': profile.provider_id,
                    'last_sso_login': profile.last_sso_login,
                    'is_active': user.is_active,
                    'date_joined': user.date_joined,
                    'last_login': user.last_login,
                    'permissions': {
                        'role': profile.role,
                        'can_add_items': profile.can_add_items,
                        'can_edit_items': profile.can_edit_items,
                        'can_assign_items': profile.can_assign_items,
                        'can_delete_items': profile.can_delete_items,
                        'can_view_reports': profile.can_view_reports,
                        'can_manage_users': profile.can_manage_users,
                        'is_admin': profile.is_admin,
                    }
                }
                
                users_data.append(user_info)
            
            # ✅ Build response
            result = {
                'count': len(users_data),
                'users': users_data,
                'page': 1,  # Simple pagination for now
                'page_size': 50,
                'total_pages': 1,
            }
            
            # ✅ Validate with Pydantic
            validated_response = UserListResponseSchema(**result)
            
            logger.info(f"📋 Listed {len(users_data)} users for {requesting_user.username}")
            
            return validated_response.model_dump()
            
        except Exception as e:
            logger.error(f"❌ Error listing users: {e}")
            raise
    
    @staticmethod
    @transaction.atomic
    def update_user_profile(user_id: int, update_data: Dict[str, Any], 
                           requesting_user: User) -> Dict[str, Any]:
        """
        Update user profile information.
        
        This method handles user profile updates with proper
        permission checking and validation.
        
        Permission Rules:
        - Users can update their own basic info
        - Admins can update any user's role and permissions
        - Role changes require admin privileges
        
        Parameters:
        - user_id: ID of user to update
        - update_data: Fields to update
        - requesting_user: User making the request
        
        Returns:
        - Updated user profile data
        """
        
        try:
            # ✅ Validate update data
            validated_data = UserUpdateRequestSchema(**update_data)
            
            # ✅ Get target user
            target_user = User.objects.get(id=user_id)
            
            # ✅ Check permissions
            if not UserService._can_update_user_profile(requesting_user, target_user, validated_data):
                raise PermissionError("You don't have permission to update this user")
            
            # ✅ Update User model fields
            if validated_data.first_name is not None:
                target_user.first_name = validated_data.first_name
            if validated_data.last_name is not None:
                target_user.last_name = validated_data.last_name
            
            target_user.save()
            
            # ✅ Update UserProfile fields
            profile, created = UserProfile.objects.get_or_create(
                user=target_user,
                defaults={'role': 'VIEWER'}
            )
            
            if validated_data.role and UserService._can_manage_users(requesting_user):
                profile.role = validated_data.role
            if validated_data.department is not None:
                profile.department = validated_data.department
            if validated_data.position is not None:
                profile.position = validated_data.position
            
            profile.save()
            
            # ✅ Log profile update
            AuthenticationLog.log_event(
                event='PROFILE_UPDATED',
                provider=profile.provider or 'unknown',
                request=None,  # Would need request object
                user=target_user,
                details={
                    'updated_by': requesting_user.username,
                    'fields_updated': list(update_data.keys()),
                    'new_role': profile.role,
                }
            )
            
            logger.info(f"📝 Profile updated for {target_user.username} by {requesting_user.username}")
            
            # ✅ Return updated profile
            return UserService.get_user_profile(user_id, requesting_user)
            
        except User.DoesNotExist:
            logger.warning(f"⚠️ User {user_id} not found for update")
            raise ValueError(f"User with ID {user_id} not found")
            
        except Exception as e:
            logger.error(f"❌ Error updating user {user_id}: {e}")
            raise
    
    # ✅ Permission helper methods
    @staticmethod
    def _can_view_user_profile(requesting_user: User, target_user: User) -> bool:
        """Check if requesting user can view target user's profile"""
        # Users can view their own profile, admins can view any profile
        if requesting_user == target_user:
            return True
        
        try:
            return requesting_user.auth_profile.is_admin
        except:
            return False
    
    @staticmethod
    def _can_update_user_profile(requesting_user: User, target_user: User, 
                                update_data: UserUpdateRequestSchema) -> bool:
        """Check if requesting user can update target user's profile"""
        # Users can update their own basic info
        if requesting_user == target_user:
            # Only basic fields allowed for self-update
            restricted_fields = ['role']
            for field in restricted_fields:
                if getattr(update_data, field) is not None:
                    return False  # Cannot update restricted fields
            return True
        
        # Admins can update any user
        try:
            return requesting_user.auth_profile.is_admin
        except:
            return False
    
    @staticmethod
    def _can_manage_users(user: User) -> bool:
        """Check if user can manage other users"""
        try:
            return user.auth_profile.is_admin
        except:
            return False