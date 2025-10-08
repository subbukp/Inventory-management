from django.db import models
from django.contrib.auth.models import User
from .base import BaseModel


class UserProfile(BaseModel):
    """
    Extended user profile for inventory management with SSO support.
    Extends Django's built-in User model with inventory-specific fields.
    """
    
    # Link to Django's User model (one-to-one relationship)
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='profile'
    )
    
    # Employee information (from SSO/company directory)
    employee_id = models.CharField(
        max_length=50,
        unique=True,
        blank=True,
        null=True,
        help_text="Employee ID from company directory"
    )
    
    department = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        help_text="Department/Team name"
    )
    
    position = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        help_text="Job title/position"
    )
    
    phone = models.CharField(
        max_length=20,
        blank=True,
        null=True,
        help_text="Phone number"
    )
    
    manager_email = models.EmailField(
        blank=True,
        null=True,
        help_text="Manager's email address"
    )
    
    # Access control for inventory system
    ACCESS_LEVEL_CHOICES = [
        ('VIEWER', 'Viewer'),
        ('USER', 'User'),
        ('ADMIN', 'Admin'),
        ('SUPER_ADMIN', 'Super Admin'),
    ]
    
    access_level = models.CharField(
        max_length=20,
        choices=ACCESS_LEVEL_CHOICES,
        default='USER',
        help_text="Access level for inventory system"
    )
    
    # Granular permissions
    can_add_items = models.BooleanField(default=False)
    can_assign_items = models.BooleanField(default=False) 
    can_delete_items = models.BooleanField(default=False)
    can_view_reports = models.BooleanField(default=True)
    
    # Location and preferences
    default_location = models.CharField(
        max_length=200,
        blank=True,
        null=True,
        help_text="Default location/office"
    )
    
    # SSO integration fields
    sso_provider = models.CharField(
        max_length=50,
        blank=True,
        null=True,
        help_text="SSO provider (Google, Azure, Okta, etc.)"
    )
    
    sso_user_id = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        help_text="External user ID from SSO provider"
    )
    
    last_sso_login = models.DateTimeField(
        blank=True,
        null=True,
        help_text="Last SSO login timestamp"
    )
    
    # Profile metadata
    avatar_url = models.URLField(
        blank=True,
        null=True,
        help_text="Profile picture URL"
    )
    
    is_temporary = models.BooleanField(
        default=False,
        help_text="Temporary user account"
    )
    
    # Preferences
    email_notifications = models.BooleanField(
        default=True,
        help_text="Receive email notifications"
    )
    
    class Meta:
        verbose_name = "User Profile"
        verbose_name_plural = "User Profiles"
        ordering = ['user__last_name', 'user__first_name']
    
    def __str__(self):
        return f"{self.get_full_name()} ({self.department or 'No Dept'})"
    
    def get_full_name(self):
        """Get user's full name"""
        return self.user.get_full_name() or self.user.username
    
    def is_admin(self):
        """Check if user has admin privileges"""
        return self.access_level in ['ADMIN', 'SUPER_ADMIN']
    
    def is_super_admin(self):
        """Check if user is super admin"""
        return self.access_level == 'SUPER_ADMIN'
    
    def can_manage_inventory(self):
        """Check if user can perform inventory management tasks"""
        return self.can_add_items or self.can_assign_items or self.can_delete_items
    
    def get_assigned_items_count(self):
        """Get count of items currently assigned to this user"""
        # This will be implemented when we create assignment models
        return 0