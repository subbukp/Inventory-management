"""
Social Auth Pipeline Functions

This file contains custom pipeline functions that are called by
social-auth-app-django during the OAuth authentication process.

Pipeline Flow:
1. User clicks login → Redirected to OAuth provider
2. User authenticates → Provider redirects back with auth code
3. Social-auth exchanges code for token and user data
4. Social-auth calls our pipeline functions in sequence
5. Our functions process user data and create/update profiles
6. User is logged into Django with session

Pipeline Functions:
- create_user_profile: Our custom function to handle user data
- Standard social-auth functions: Handle OAuth mechanics

Configuration:
- Defined in settings.py SOCIAL_AUTH_PIPELINE
- Called automatically by social-auth
- Receives OAuth user data and Django request
- Can modify or add data to the authentication flow

Purpose:
- Process OAuth user data into our models
- Map OAuth roles to our permission system
- Log authentication events
- Handle user provisioning automatically
"""

import logging
import os
from django.utils import timezone
from .services import AuthService

logger = logging.getLogger('authentication.pipeline')


def create_user_profile(strategy, details, user=None, *args, **kwargs):
    """
    Create or update UserProfile after OAuth authentication.
    """
    
    # ✅ Skip if no user was created/found
    if not user:
        logger.warning("⚠️ Pipeline called without user - skipping profile creation")
        return
    
    try:
        # ✅ Get OAuth response data (contains all user info from provider)
        response = kwargs.get('response', {})
        request = strategy.request
        
        # ✅ FIXED: Get backend from kwargs instead of strategy.backend
        backend = kwargs.get('backend')
        if backend and hasattr(backend, 'name'):
            backend_name = backend.name.lower()
        else:
            # Fallback: determine from URL or assume keycloak
            backend_name = 'keycloak'
            logger.info("⚠️ No backend in kwargs, assuming keycloak")
            
        logger.info(f"🔍 Backend name: {backend_name}")
        
        if 'keycloak' in backend_name:
            provider = 'keycloak'
        elif 'azure' in backend_name or 'azuread' in backend_name:
            provider = 'azure'
        else:
            provider = 'unknown'
            logger.warning(f"⚠️ Unknown OAuth provider: {backend_name}")
        
        logger.info(f"🔍 Processing OAuth callback for {user.username} via {provider}")
        
        # ✅ Use AuthService to process the OAuth login
        processed_user, profile = AuthService.process_oauth_login(
            user_data=response,
            request=request,
            provider=provider
        )
        
        logger.info(f"✅ Pipeline completed successfully for {user.username}")
        
        # ✅ Return data for next pipeline steps
        return {
            'user_profile': profile,
            'provider': provider,
            'oauth_data': response,
        }
        
    except Exception as e:
        # ✅ Log pipeline errors (critical for debugging OAuth issues)
        logger.error(f"❌ Pipeline error for user {user.username if user else 'unknown'}: {e}")
        logger.error(f"❌ Error type: {type(e)}")
        logger.error(f"❌ Error details: {str(e)}")
        
        # ✅ Don't break the authentication flow - return empty dict
        return {}


def log_oauth_success(strategy, details, user=None, *args, **kwargs):
    """
    Optional pipeline function to log successful OAuth completion.
    
    This function can be added to the pipeline to log when
    OAuth authentication is fully completed.
    
    Use Cases:
    - Additional security logging
    - OAuth provider analytics
    - Authentication flow monitoring
    - Debugging OAuth issues
    """
    
    if user:
        response = kwargs.get('response', {})
        backend_name = strategy.backend.name
        
        logger.info(f"🎉 OAuth authentication completed: {user.username} via {backend_name}")
        
        # ✅ Could add additional logging here
        # - Track OAuth provider usage
        # - Monitor authentication patterns
        # - Log successful role mappings
    
    return {}


"""
Pipeline Configuration:

The pipeline functions are called in the order defined in settings.py:

SOCIAL_AUTH_PIPELINE = [
    'social_core.pipeline.social_auth.social_details',      # Extract user details
    'social_core.pipeline.social_auth.social_uid',          # Get unique user ID
    'social_core.pipeline.social_auth.auth_allowed',        # Check if auth is allowed
    'social_core.pipeline.social_auth.social_user',         # Find existing social user
    'social_core.pipeline.user.get_username',               # Get username
    'social_core.pipeline.user.create_user',                # Create Django User
    'authentication.pipeline.create_user_profile',          # ✅ Our custom function
    'social_core.pipeline.social_auth.associate_user',      # Link OAuth to User
    'social_core.pipeline.social_auth.load_extra_data',     # Store extra OAuth data
    'social_core.pipeline.user.user_details',               # Update user details
    # 'authentication.pipeline.log_oauth_success',          # ✅ Optional logging
]

Pipeline Data Flow:
1. OAuth provider returns user data
2. Social-auth extracts standard fields (name, email)
3. Social-auth creates/finds Django User
4. Our create_user_profile() processes company-specific data
5. User is logged into Django with session
6. User redirected to frontend dashboard
"""