from .auth import AuthService
from .user import UserService

__all__ = ['AuthService', 'UserService']

# ✅ Service package version
__version__ = '1.0.0'

# ✅ Convenience functions for common operations
def get_user_permissions(user):
    """Quick way to get user permissions"""
    return AuthService.get_user_info(user).get('permissions', {})

def check_user_permission(user, permission_name):
    """Quick permission check"""
    permissions = get_user_permissions(user)
    return permissions.get(permission_name, False)

def is_admin_user(user):
    """Quick admin check"""
    return check_user_permission(user, 'is_admin')