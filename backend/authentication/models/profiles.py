"""
User Profile Models

This file contains models related to user profiles and roles.
These models store information we get from OAuth providers and
manage user permissions within our system.

Models:
- UserProfile: Extended user information from OAuth
"""

from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone


class UserProfile(models.Model):
    """
    Extended user profile for OAuth authentication.
    
    This model stores additional user information that we receive
    from OAuth providers (Keycloak, Azure AD). It's separate from
    the inventory UserProfile to maintain clean separation between
    authentication and business logic.
    
    Key Features:
    - Role-based permissions (ADMIN, USER, VIEWER)
    - OAuth provider tracking
    - Company information (department, position)
    - Permission properties for easy access
    
    Relationship:
    - One-to-one with Django's User model
    - Accessible via user.auth_profile
    """
    
    # ✅ Link to Django's User model
    user = models.OneToOneField(
        User, 
        on_delete=models.CASCADE, 
        related_name='auth_profile'  # user.auth_profile to access
    )
    
    # ✅ Role-based permission system
    ROLE_CHOICES = [
        ('ADMIN', 'Administrator'),     # Full system access
        ('USER', 'Regular User'),       # Standard operations
        ('VIEWER', 'Viewer Only'),      # Read-only access
    ]
    
    role = models.CharField(
        max_length=20, 
        choices=ROLE_CHOICES, 
        default='VIEWER',  # Safe default - least permissions
        help_text="User's role determines their permissions in the system"
    )
    
    # ✅ Company information (from OAuth provider)
    department = models.CharField(
        max_length=100, 
        blank=True, 
        null=True,
        help_text="User's department from company directory"
    )
    
    position = models.CharField(
        max_length=100, 
        blank=True, 
        null=True,
        help_text="User's job title from company directory"
    )
    
    employee_id = models.CharField(
        max_length=50, 
        blank=True, 
        null=True,
        help_text="Employee ID from company directory"
    )
    
    # ✅ OAuth provider information
    provider = models.CharField(
        max_length=50, 
        blank=True, 
        null=True,
        help_text="OAuth provider used (keycloak, azure)"
    )
    
    provider_id = models.CharField(
        max_length=255, 
        blank=True, 
        null=True,
        help_text="User ID from OAuth provider"
    )
    
    # ✅ Audit timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    last_sso_login = models.DateTimeField(
        blank=True, 
        null=True,
        help_text="Last successful SSO login"
    )
    
    class Meta:
        verbose_name = "User Profile"
        verbose_name_plural = "User Profiles"
        ordering = ['-created_at']
        
        # ✅ Database indexes for performance
        indexes = [
            models.Index(fields=['role']),
            models.Index(fields=['provider']),
            models.Index(fields=['last_sso_login']),
        ]
    
    def __str__(self):
        return f"{self.user.username} ({self.role})"
    
    # ✅ Permission properties (easy to check in views)
    @property
    def can_add_items(self):
        """Can user create new inventory items?"""
        return self.role in ['ADMIN']
    
    @property
    def can_edit_items(self):
        """Can user edit existing inventory items?"""
        return self.role in ['ADMIN']  # All roles can edit
    
    @property
    def can_assign_items(self):
        """Can user assign items to other users?"""
        return self.role in ['ADMIN', 'USER']
    
    @property
    def can_delete_items(self):
        """Can user delete items? (dangerous operation)"""
        return self.role in ['ADMIN']
    
    @property
    def can_view_reports(self):
        """Can user access reports and analytics?"""
        return self.role in ['ADMIN', 'USER']
    
    @property
    def is_admin(self):
        """Is user an administrator?"""
        return self.role == 'ADMIN'
    
    @property
    def can_manage_users(self):
        """Can user manage other users?"""
        return self.role == 'ADMIN'
    
    def update_from_oauth(self, oauth_data, provider_name):
        """
        Update profile with fresh OAuth data.
        
        Called during login to sync user information
        from the OAuth provider.
        """
        
        if provider_name == 'keycloak':
            self.department = oauth_data.get('department', self.department)
            self.position = oauth_data.get('job_title', self.position)
            self.employee_id = oauth_data.get('employee_id', self.employee_id)
            
        elif provider_name == 'azure':
            self.department = oauth_data.get('department', self.department)
            self.position = oauth_data.get('jobTitle', self.position)
            self.employee_id = oauth_data.get('employeeId', self.employee_id)
        
        self.provider = provider_name
        self.provider_id = oauth_data.get('sub') or oauth_data.get('id')
        self.last_sso_login = timezone.now()
        self.save()