from django.contrib import admin
from .models import UserProfile, AuthenticationLog


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    """Admin interface for Authentication UserProfile (role-based permissions)"""
    
    list_display = [
        'user',
        'role',
        'department',
        'position',
        'provider',
        'last_sso_login',
        'created_at'
    ]
    
    list_filter = [
        'role',
        'provider',
        'department',
        'created_at'
    ]
    
    search_fields = [
        'user__username',
        'user__first_name',
        'user__last_name',
        'user__email',
        'employee_id',
        'department'
    ]
    
    readonly_fields = [
        'created_at',
        'updated_at',
        'last_sso_login',
        'provider_id'
    ]
    
    fieldsets = (
        ('User', {
            'fields': ('user',)
        }),
        ('Role & Permissions', {
            'fields': (
                'role',
            ),
            'description': 'ADMIN: Full access | USER: Limited access | VIEWER: Read-only'
        }),
        ('Company Information', {
            'fields': (
                'department',
                'position',
                'employee_id'
            )
        }),
        ('SSO Information', {
            'fields': (
                'provider',
                'provider_id',
                'last_sso_login'
            ),
            'classes': ('collapse',)
        }),
        ('Timestamps', {
            'fields': (
                'created_at',
                'updated_at'
            ),
            'classes': ('collapse',)
        })
    )
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related('user')


@admin.register(AuthenticationLog)
class AuthenticationLogAdmin(admin.ModelAdmin):
    """Admin interface for Authentication Logs"""
    
    list_display = [
        'id',
        'event',
        'user',
        'provider',
        'success',
        'ip_address',
        'timestamp'
    ]
    
    list_filter = [
        'event',
        'success',
        'provider',
        'timestamp'
    ]
    
    search_fields = [
        'user__username',
        'ip_address',
        'error_message'
    ]
    
    readonly_fields = [
        'id',
        'event',
        'user',
        'provider',
        'success',
        'ip_address',
        'user_agent',
        'details',
        'error_message',
        'timestamp'
    ]
    
    ordering = ['-timestamp']
    
    date_hierarchy = 'timestamp'
    
    def has_add_permission(self, request):
        return False
    
    def has_change_permission(self, request, obj=None):
        return False
    
    def has_delete_permission(self, request, obj=None):
        return False
