"""
Authentication URLs Configuration

This file defines all API endpoints for the authentication system.
It connects URL patterns to view functions and provides a clean
API structure for frontend integration.

URL Structure:
- /auth/login/keycloak-oidc/ → OAuth login (handled by social-auth)
- /auth/complete/keycloak-oidc/ → OAuth callback (handled by social-auth)
- /auth/api/status/ → Check authentication status
- /auth/api/me/ → Get current user info
- /auth/api/logout/ → Logout user
- /auth/api/users/ → User management (admin only)

OAuth Flow URLs:
- Social-auth-app-django provides OAuth URLs automatically
- We just include them and they handle the OAuth dance
- Login: /auth/login/{provider}/
- Callback: /auth/complete/{provider}/

API Design:
- RESTful endpoints
- Consistent URL patterns
- Clear resource hierarchy
- Proper HTTP methods
"""

from django.urls import path, include
from .views import get_auth_status, get_current_user, logout_user, logout_redirect
from .views.simple_auth import simple_login, simple_logout
from .views import user as user_views

# Note: No app_name here because we're including social_django.urls with its own namespace

urlpatterns = [
    # ✅ Simple Authentication (username/password)
    path('api/login/', simple_login, name='simple_login'),
    
    # ✅ Authentication Status API
    path('api/status/', get_auth_status, name='auth_status'),
    path('api/me/', get_current_user, name='current_user'),

    # ✅ Session Management API
    path('api/logout/', simple_logout, name='simple_logout'),  # Use simple logout
    path('api/logout-old/', logout_user, name='logout'),  # Keep old one for compatibility
    path('logout-redirect/', logout_redirect, name='logout_redirect'),

    # ✅ User Management API (admin only)
    path('api/users/', user_views.list_users, name='list_users'),
    path('api/users/create/', user_views.create_user, name='create_user'),
    path('api/users/<int:user_id>/', user_views.get_user_profile, name='user_profile'),
    path('api/users/<int:user_id>/update/', user_views.update_user_profile, name='update_user_profile'),
    path('api/users/<int:user_id>/delete/', user_views.delete_user, name='delete_user'),
    path('api/users/<int:user_id>/restore/', user_views.restore_user, name='restore_user'),
    path('api/users/<int:user_id>/reset-password/', user_views.admin_reset_password, name='admin_reset_password'),
    
    # ✅ Password Management
    path('api/change-password/', user_views.change_password, name='change_password'),

    # Note: Social Auth URLs are included in main urls.py at /auth/ level
]

"""
URL Patterns Explained:

1. Social Auth URLs (automatic):
   - GET /auth/login/keycloak-oidc/ → Redirect to Keycloak login
   - GET /auth/login/azuread-tenant-oauth2/ → Redirect to Azure AD login
   - GET /auth/complete/keycloak-oidc/?code=... → Handle OAuth callback
   - GET /auth/complete/azuread-tenant-oauth2/?code=... → Handle OAuth callback

2. Authentication API:
   - GET /auth/api/status/ → Check if user is authenticated (no auth required)
   - GET /auth/api/me/ → Get current user info (auth required)
   - POST /auth/api/logout/ → Logout user (auth required)

3. User Management API (future):
   - GET /auth/api/users/ → List all users (admin only)
   - GET /auth/api/users/123/ → Get specific user profile
   - PATCH /auth/api/users/123/update/ → Update user profile

Frontend Usage:
- Login: window.location.href = '/auth/login/keycloak-oidc/'
- Status: fetch('/auth/api/status/')
- User Info: fetch('/auth/api/me/')
- Logout: fetch('/auth/api/logout/', {method: 'POST'})
"""