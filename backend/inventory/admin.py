from django.contrib import admin
from .models.items import Items
from .models.users import UserProfile
from .models.logs import AuditLog


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    """Admin interface for AuditLog model"""
    
    list_display = [
        'id', 
        'user', 
        'action', 
        'object_type', 
        'object_name', 
        'created_at',
        'ip_address'
    ]
    
    list_filter = [
        'action',
        'object_type', 
        'created_at',
        'user'
    ]
    
    search_fields = [
        'object_name',
        'description',
        'user__username',
        'object_id'
    ]
    
    readonly_fields = [
        'id',
        'user',
        'action',
        'object_type',
        'object_id',
        'object_name',
        'description',
        'old_values',
        'new_values',
        'ip_address',
        'user_agent',
        'request_url',
        'additional_data',
        'created_at',
        'updated_at',
        'created_by',
        'updated_by'
    ]
    
    ordering = ['-created_at']
    
    date_hierarchy = 'created_at'
    
    def has_add_permission(self, request):
        """Prevent manual creation of audit logs"""
        return False
    
    def has_change_permission(self, request, obj=None):
        """Prevent editing of audit logs"""
        return False
    
    def has_delete_permission(self, request, obj=None):
        """Prevent deletion of audit logs"""
        return False


@admin.register(Items)
class ItemsAdmin(admin.ModelAdmin):
    """Admin interface for Items model"""
    
    list_display = [
        'name', 
        'serial_number', 
        'category', 
        'status', 
        'price', 
        'quantity',
        'added_by',
        'created_at'
    ]
    
    list_filter = [
        'category', 
        'status', 
        'warranty_status',
        'created_at',
        'is_active'
    ]
    
    search_fields = [
        'name', 
        'serial_number', 
        'brand', 
        'model',
        'description'
    ]
    
    readonly_fields = [
        'id',
        'created_at', 
        'updated_at',
        'created_by',
        'updated_by'
    ]
    
    fieldsets = (
        ('Basic Information', {
            'fields': (
                'name',
                'description', 
                'serial_number',
                'category'
            )
        }),
        ('Pricing & Inventory', {
            'fields': (
                'price',
                'quantity',
                'status'
            )
        }),
        ('Additional Details', {
            'fields': (
                'brand',
                'supplier',
                'model',
                'location',
                'warranty',
                'warranty_status',
                'purchase_date'
            ),
            'classes': ('collapse',)
        }),
        ('System Information', {
            'fields': (
                'id',
                'added_by',
                'created_at',
                'updated_at',
                'created_by',
                'updated_by',
                'is_active',
                'is_deleted'
            ),
            'classes': ('collapse',)
        })
    )


@admin.register(UserProfile)
class InventoryUserProfileAdmin(admin.ModelAdmin):
    """Admin interface for Inventory UserProfile model (legacy - use Authentication UserProfile for permissions)"""
    
    list_display = [
        'user',
        'access_level',
        'department', 
        'position',
        'phone',
        'is_active',
        'created_at'
    ]
    
    list_filter = [
        'access_level',
        'department',
        'position',
        'is_active',
        'created_at',
        'sso_provider'
    ]
    
    search_fields = [
        'user__username',
        'user__first_name',
        'user__last_name',
        'user__email',
        'employee_id',
        'phone'
    ]
    
    readonly_fields = [
        'id',
        'created_at',
        'updated_at',
        'created_by',
        'updated_by',
        'last_sso_login'
    ]
    
    fieldsets = (
        ('User Information', {
            'fields': (
                'user',
                'employee_id',
                'department',
                'position',
                'phone',
                'manager_email'
            )
        }),
        ('Access Control', {
            'fields': (
                'access_level',
                'can_add_items',
                'can_assign_items',
                'can_delete_items',
                'can_view_reports'
            )
        }),
        ('Location & Preferences', {
            'fields': (
                'default_location',
            ),
            'classes': ('collapse',)
        }),
        ('SSO Integration', {
            'fields': (
                'sso_provider',
                'sso_user_id',
                'last_sso_login'
            ),
            'classes': ('collapse',)
        }),
        ('System Information', {
            'fields': (
                'id',
                'created_at',
                'updated_at',
                'created_by',
                'updated_by',
                'is_active',
                'is_deleted'
            ),
            'classes': ('collapse',)
        })
    )