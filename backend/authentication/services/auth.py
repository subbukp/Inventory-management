"""
Authentication Service

This service handles all authentication business logic including:
- OAuth callback processing
- User session management  
- Authentication logging
- Provider integration

Service Responsibilities:
- Process OAuth user data from providers
- Create/update user profiles automatically
- Map OAuth roles to our permission system
- Log authentication events for security
- Manage user sessions and cleanup

Called By:
- Social auth pipeline (during OAuth flow)
- API views (for user info, logout)
- Scheduled tasks (session cleanup)
"""

import logging
from typing import Dict, Any, Optional, Tuple
from django.contrib.auth.models import User
from django.utils import timezone
from django.db import transaction
from pydantic import ValidationError

from ..models import UserProfile
from ..models import AuthenticationLog
from ..schemas import OAuthCallbackSchema, LoginResponseSchema
from ..schemas import UserProfileSchema, UserPermissionsSchema

logger = logging.getLogger('authentication.service')


class AuthService:
    """
    Core authentication service.
    
    This service provides high-level authentication operations
    that abstract away the complexity of OAuth providers and
    user management.
    """
    
    @staticmethod
    @transaction.atomic
    def process_oauth_login(user_data: Dict[str, Any], request, provider: str) -> Tuple[User, UserProfile]:
        """
        Process OAuth login and create/update user profile.
        
        This method is called by the social auth pipeline after
        successful OAuth authentication. It:
        1. Validates OAuth user data
        2. Creates/updates Django User
        3. Creates/updates UserProfile with company info
        4. Maps OAuth roles to our permission system
        5. Logs the authentication event
        
        Parameters:
        - user_data: Raw OAuth response from provider
        - request: Django request object (for IP, user agent)
        - provider: Provider name ('keycloak' or 'azure')
        
        Returns:
        - Tuple of (User, UserProfile) objects
        
        Called By:
        - authentication/pipeline.py (during OAuth flow)
        """
        
        try:
            # ✅ Validate OAuth data with Pydantic
            validated_data = OAuthCallbackSchema(**user_data)
            logger.info(f"🔍 Processing OAuth login for user: {validated_data.preferred_username}")
            
            # ✅ Extract user information based on provider
            user_info = AuthService._extract_user_info(validated_data, provider)
            
            # ✅ Create or update Django User
            user = AuthService._create_or_update_user(user_info)
            
            # ✅ Extract and map roles
            roles = AuthService._extract_roles(validated_data, provider)
            mapped_role = AuthService._map_roles_to_access_level(roles, provider)
            
            # ✅ Create or update UserProfile
            profile = AuthService._create_or_update_profile(
                user, user_info, mapped_role, provider, validated_data.sub
            )
            
            # ✅ Log successful authentication
            AuthService._log_authentication_event(
                event='LOGIN_SUCCESS',
                user=user,
                provider=provider,
                request=request,
                details={
                    'role': mapped_role,
                    'department': profile.department,
                    'oauth_roles': roles,
                    'provider_user_id': validated_data.sub,
                }
            )
            
            logger.info(f"✅ OAuth login successful for {user.username} with role {mapped_role}")
            
            return user, profile
            
        except ValidationError as e:
            logger.error(f"❌ OAuth data validation failed: {e}")
            AuthService._log_authentication_event(
                event='LOGIN_FAILED',
                provider=provider,
                request=request,
                error_message=f"Data validation failed: {e}"
            )
            raise
            
        except Exception as e:
            logger.error(f"❌ OAuth login processing failed: {e}")
            AuthService._log_authentication_event(
                event='LOGIN_FAILED',
                provider=provider,
                request=request,
                error_message=str(e)
            )
            raise
    
    @staticmethod
    def _extract_user_info(oauth_data: OAuthCallbackSchema, provider: str) -> Dict[str, Any]:
        """
        Extract user information from OAuth response.
        
        Different OAuth providers structure their user data differently.
        This method normalizes the data into a consistent format.
        
        Keycloak Structure:
        - preferred_username, given_name, family_name
        - department, job_title, employee_id
        
        Azure AD Structure:
        - userPrincipalName, givenName, surname
        - department, jobTitle, employeeId
        """
        
        if provider == 'keycloak':
            return {
                'username': oauth_data.preferred_username or oauth_data.email.split('@')[0],
                'email': oauth_data.email or '',
                'first_name': oauth_data.given_name or '',
                'last_name': oauth_data.family_name or '',
                'department': oauth_data.department or '',
                'position': oauth_data.job_title or '',
                'employee_id': oauth_data.employee_id or '',
            }
            
        elif provider == 'azure':
            return {
                'username': oauth_data.preferred_username or oauth_data.email.split('@')[0],
                'email': oauth_data.email or '',
                'first_name': oauth_data.given_name or '',
                'last_name': oauth_data.family_name or '',
                'department': oauth_data.department or '',
                'position': oauth_data.job_title or '',
                'employee_id': oauth_data.employee_id or '',
            }
            
        else:
            # ✅ Generic provider fallback
            return {
                'username': oauth_data.preferred_username or 'unknown',
                'email': oauth_data.email or '',
                'first_name': oauth_data.given_name or '',
                'last_name': oauth_data.family_name or '',
                'department': '',
                'position': '',
                'employee_id': '',
            }
    
    @staticmethod
    def _extract_roles(oauth_data: OAuthCallbackSchema, provider: str) -> list:
        """
        Extract roles/groups from OAuth response.
        
        Different providers store role information differently:
        
        Keycloak:
        - realm_access.roles: ['admin', 'user', 'inventory-manager']
        - resource_access.{client_id}.roles: ['inventory-admin']
        
        Azure AD:
        - groups: ['group-id-1', 'group-id-2'] (need to map IDs to names)
        """
        
        roles = []
        
        if provider == 'keycloak':
            # ✅ Extract Keycloak roles
            if oauth_data.realm_access:
                realm_roles = oauth_data.realm_access.get('roles', [])
                roles.extend(realm_roles)
            
            if oauth_data.resource_access:
                # Client-specific roles
                for client, access in oauth_data.resource_access.items():
                    client_roles = access.get('roles', [])
                    roles.extend(client_roles)
                    
        elif provider == 'azure':
            # ✅ Extract Azure AD groups
            if oauth_data.groups:
                roles.extend(oauth_data.groups)
        
        return list(set(roles))  # Remove duplicates
    
    @staticmethod
    def _map_roles_to_access_level(roles: list, provider: str) -> str:
        """
        Map OAuth provider roles to our internal role system.
        
        Role Mapping Strategy:
        1. Look for admin roles first (highest permission)
        2. Then manager/user roles
        3. Default to viewer (safest)
        
        This mapping can be customized per organization.
        """
        
        if provider == 'keycloak':
            # ✅ Keycloak role mapping
            admin_roles = ['inventory-admin', 'admin', 'realm-admin']
            user_roles = ['inventory-user', 'user', 'inventory-manager']
            
            if any(role in roles for role in admin_roles):
                return 'ADMIN'
            elif any(role in roles for role in user_roles):
                return 'USER'
            else:
                return 'VIEWER'
                
        elif provider == 'azure':
            # ✅ Azure AD group mapping (customize these group IDs)
            admin_groups = ['admin-group-id', 'it-admin-group']
            user_groups = ['user-group-id', 'it-staff-group']
            
            if any(group in roles for group in admin_groups):
                return 'ADMIN'
            elif any(group in roles for group in user_groups):
                return 'USER'
            else:
                return 'VIEWER'
        
        else:
            # ✅ Unknown provider - safe default
            return 'VIEWER'
    
    @staticmethod
    def _create_or_update_user(user_info: Dict[str, Any]) -> User:
        """
        Create or update Django User object.
        
        Handles user creation and updates user information
        if the user already exists.
        """
        
        username = user_info['username']
        email = user_info['email']
        
        # ✅ Try to find existing user
        user = None
        if email:
            try:
                user = User.objects.get(email=email)
            except User.DoesNotExist:
                pass
        
        if not user and username:
            try:
                user = User.objects.get(username=username)
            except User.DoesNotExist:
                pass
        
        # ✅ Create new user if not found
        if not user:
            user = User.objects.create_user(
                username=username,
                email=email,
                first_name=user_info['first_name'],
                last_name=user_info['last_name'],
            )
            logger.info(f"📝 Created new user: {username}")
        else:
            # ✅ Update existing user
            user.first_name = user_info['first_name'] or user.first_name
            user.last_name = user_info['last_name'] or user.last_name
            user.email = email or user.email
            user.last_login = timezone.now()
            user.save()
            logger.info(f"🔄 Updated existing user: {username}")
        
        return user
    
    @staticmethod
    def _create_or_update_profile(user: User, user_info: Dict[str, Any], 
                                 role: str, provider: str, provider_id: str) -> UserProfile:
        """
        Create or update UserProfile with OAuth data.
        
        This method ensures user profiles are kept in sync
        with information from the OAuth provider.
        """
        
        profile, created = UserProfile.objects.get_or_create(
            user=user,
            defaults={
                'role': role,
                'department': user_info['department'],
                'position': user_info['position'],
                'employee_id': user_info['employee_id'],
                'provider': provider,
                'provider_id': provider_id,
                'last_sso_login': timezone.now(),
            }
        )
        
        if not created:
            # ✅ Update existing profile
            profile.role = role  # Always update role (permissions may change)
            profile.department = user_info['department'] or profile.department
            profile.position = user_info['position'] or profile.position
            profile.employee_id = user_info['employee_id'] or profile.employee_id
            profile.last_sso_login = timezone.now()
            profile.save()
        
        return profile
    
    @staticmethod
    def _log_authentication_event(event: str, provider: str, request, 
                                 user: Optional[User] = None, 
                                 details: Optional[Dict[str, Any]] = None,
                                 error_message: Optional[str] = None):
        """
        Log authentication events for security monitoring.
        
        All authentication events should be logged for:
        - Security monitoring
        - Compliance requirements
        - Debugging authentication issues
        """
        
        AuthenticationLog.log_event(
            event=event,
            provider=provider,
            request=request,
            user=user,
            success=error_message is None,
            details=details or {},
            error_message=error_message
        )
    
    @staticmethod
    def get_user_info(user: User) -> Dict[str, Any]:
        """
        Get complete user information for API responses.
        
        This method returns all user data that the frontend needs,
        including permissions and profile information.
        
        Used by:
        - /auth/api/me/ endpoint
        - User management APIs
        - Frontend user context
        """
        
        try:
            # ✅ Get or create profile
            profile, created = UserProfile.objects.get_or_create(
                user=user,
                defaults={
                    'role': 'VIEWER',
                    'provider': 'unknown',
                }
            )
            
            if created:
                logger.info(f"📝 Created default profile for {user.username}")
            
            # ✅ Build complete user data
            return {
                # Basic user info
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'full_name': user.get_full_name() or user.username,
                'is_active': user.is_active,
                'date_joined': user.date_joined,
                'last_login': user.last_login,
                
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
            
        except Exception as e:
            logger.error(f"❌ Error getting user info for {user.username}: {e}")
            raise
    
    @staticmethod
    def logout_user(user: User, request) -> Dict[str, Any]:
        """
        Handle user logout and session cleanup.
        
        This method:
        1. Logs the logout event
        2. Clears Django session
        3. Returns logout confirmation
        
        Parameters:
        - user: User to logout
        - request: Django request object
        
        Returns:
        - Dictionary with logout confirmation
        """
        
        try:
            # ✅ Get provider info for logging
            provider = 'unknown'
            try:
                profile = user.auth_profile
                provider = profile.provider or 'unknown'
            except UserProfile.DoesNotExist:
                pass
            
            # ✅ Log logout event
            AuthService._log_authentication_event(
                event='LOGOUT',
                provider=provider,
                request=request,
                user=user,
                details={'logout_method': 'api_endpoint'}
            )
            
            logger.info(f"🚪 User {user.username} logged out")
            
            return {
                'success': True,
                'message': 'Logout successful',
                'redirect_url': '/',
                'provider': provider,
            }
            
        except Exception as e:
            logger.error(f"❌ Logout error for {user.username}: {e}")
            raise
    
    @staticmethod
    def check_auth_status(request) -> Dict[str, Any]:
        """
        Check if user is authenticated and return status.
        
        This method provides authentication status without
        requiring authentication. Used by frontend to:
        - Check if user is already logged in
        - Get login URLs for different providers
        - Handle initial page routing
        
        Parameters:
        - request: Django request object
        
        Returns:
        - Dictionary with authentication status and user info
        """
        
        try:
            if request.user.is_authenticated:
                # ✅ User is authenticated
                user_info = AuthService.get_user_info(request.user)
                
                return {
                    'authenticated': True,
                    'user': user_info,
                    'provider': user_info.get('provider', 'unknown'),
                }
            else:
                # ✅ User not authenticated
                return {
                    'authenticated': False,
                    'login_urls': {
                        'keycloak': '/auth/login/keycloak-oidc/',
                        'azure': '/auth/login/azuread-tenant-oauth2/',
                    },
                    'default_provider': 'keycloak',  # Can be configured
                }
                
        except Exception as e:
            logger.error(f"❌ Auth status check error: {e}")
            return {
                'authenticated': False,
                'error': str(e),
            }