"""
URL configuration for backend project.

Main URL Structure:
- /admin/ → Django admin interface
- /api/v1/items/ → Inventory management API
- /api/v1/assignments/ → Assignment management API  
- /api/v1/logs/ → Audit logs API
- /auth/ → Authentication system

Authentication URLs:
- /auth/login/keycloak-oidc/ → Login with Keycloak (development)
- /auth/login/azuread-tenant-oauth2/ → Login with Azure AD (production)
- /auth/complete/keycloak-oidc/ → OAuth callback from Keycloak
- /auth/complete/azuread-tenant-oauth2/ → OAuth callback from Azure AD
- /auth/api/status/ → Check authentication status
- /auth/api/me/ → Get current user info
- /auth/api/logout/ → Logout user

URL Design:
- Clear separation between business logic and authentication
- RESTful API structure
- OAuth URLs handled by social-auth-app-django
- Custom API endpoints for frontend integration
"""

from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    # ✅ Django admin interface
    path('admin/', admin.site.urls),

    # ✅ Inventory management APIs
    path('', include('inventory.urls')),

    # ✅ Social Auth URLs (must be at root level with namespace)
    #path('auth/', include('social_django.urls', namespace='social')),

    # ✅ Authentication API endpoints
    path('auth/', include('authentication.urls')),
]

# ✅ Debug URL patterns (remove in production)
if __name__ == '__main__':
    print("🔍 URL Patterns:")
    for pattern in urlpatterns:
        print(f"  - {pattern.pattern}")
