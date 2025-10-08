"""
Authentication Package

A reusable Django authentication package that provides:
- OAuth SSO integration (Keycloak, Azure AD)
- User profile management
- Role-based permissions
- Session tracking
- Security logging

Usage:
    # In Django settings.py
    INSTALLED_APPS = [
        'authentication',
    ]
    
    # In your views
    from authentication.services import AuthService
    user_info = AuthService.get_user_info(request.user)
"""

__version__ = '1.0.0'
__author__ = 'Qure Team'

# ✅ Don't import Django models at package level (causes startup issues)
# Instead, provide lazy import functions

__all__ = [
    'get_auth_service',
    'get_user_service',
    'UserProfile',
    'AuthenticationLog',
]

# ✅ Package metadata
default_app_config = 'authentication.apps.AuthenticationConfig'


# ✅ Lazy import functions (avoid Django startup issues)
def get_auth_service():
    """Get AuthService (lazy import)"""
    from .services.auth import AuthService
    return AuthService


def get_user_service():
    """Get UserService (lazy import)"""
    from .services.user import UserService
    return UserService


# ✅ Model access functions (lazy imports)
def UserProfile():
    """Get UserProfile model (lazy import)"""
    from .models.profiles import UserProfile
    return UserProfile


def AuthenticationLog():
    """Get AuthenticationLog model (lazy import)"""
    from .models.logs import AuthenticationLog
    return AuthenticationLog