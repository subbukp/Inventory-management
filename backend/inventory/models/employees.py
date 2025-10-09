"""
Employee Model for Slack Integration

This model stores employee data fetched from Slack API.
It provides a rich source of user information for assignments
and integrates with the existing inventory system.
"""

from django.db import models
from .base import BaseModel


class Employee(BaseModel):
    """
    Employee model populated from Slack API.
    
    This model stores comprehensive employee information
    fetched from Slack workspace, providing rich user data
    for inventory assignments and user management.
    
    Key Features:
    - Slack user ID for API integration
    - Profile information (name, title, department)
    - Contact information (email, phone)
    - Status tracking (active, deleted, bot)
    - Avatar and display preferences
    - Timezone and locale information
    """
    
    # Slack-specific identifiers
    slack_user_id = models.CharField(
        max_length=50, 
        unique=True,
        help_text="Slack user ID (e.g., U1234567890)"
    )
    
    slack_team_id = models.CharField(
        max_length=50,
        help_text="Slack team/workspace ID"
    )
    
    # Basic user information
    username = models.CharField(
        max_length=100,
        help_text="Slack username (without @)"
    )
    
    display_name = models.CharField(
        max_length=200,
        blank=True,
        help_text="Display name set by user"
    )
    
    real_name = models.CharField(
        max_length=200,
        blank=True,
        help_text="Real name from Slack profile"
    )
    
    first_name = models.CharField(
        max_length=100,
        blank=True,
        help_text="First name"
    )
    
    last_name = models.CharField(
        max_length=100,
        blank=True,
        help_text="Last name"
    )
    
    # Contact information
    email = models.EmailField(
        blank=True,
        help_text="Primary email address"
    )
    
    phone = models.CharField(
        max_length=50,
        blank=True,
        help_text="Phone number"
    )
    
    # Professional information
    title = models.CharField(
        max_length=200,
        blank=True,
        help_text="Job title"
    )
    
    department = models.CharField(
        max_length=200,
        blank=True,
        help_text="Department or team"
    )
    
    # Profile customization
    avatar_url = models.URLField(
        blank=True,
        help_text="Profile picture URL"
    )
    
    status_text = models.CharField(
        max_length=500,
        blank=True,
        help_text="Current status message"
    )
    
    status_emoji = models.CharField(
        max_length=50,
        blank=True,
        help_text="Status emoji"
    )
    
    # Account status
    is_active = models.BooleanField(
        default=True,
        help_text="Whether user is active in Slack"
    )
    
    is_bot = models.BooleanField(
        default=False,
        help_text="Whether this is a bot user"
    )
    
    is_admin = models.BooleanField(
        default=False,
        help_text="Whether user is Slack admin"
    )
    
    is_owner = models.BooleanField(
        default=False,
        help_text="Whether user is workspace owner"
    )
    
    # Localization
    timezone = models.CharField(
        max_length=100,
        blank=True,
        help_text="User's timezone"
    )
    
    locale = models.CharField(
        max_length=10,
        blank=True,
        help_text="User's locale (e.g., en-US)"
    )
    
    # Sync tracking
    last_sync = models.DateTimeField(
        auto_now=True,
        help_text="Last time data was synced from Slack"
    )
    
    slack_updated = models.DateTimeField(
        null=True,
        blank=True,
        help_text="When user was last updated in Slack"
    )
    
    class Meta:
        verbose_name = "Employee"
        verbose_name_plural = "Employees"
        ordering = ['real_name', 'username']
        
        indexes = [
            models.Index(fields=['slack_user_id']),
            models.Index(fields=['email']),
            models.Index(fields=['is_active']),
            models.Index(fields=['department']),
        ]
    
    def __str__(self):
        return f"{self.real_name or self.display_name or self.username}"
    
    @property
    def full_name(self):
        """Get full name for display"""
        if self.first_name and self.last_name:
            return f"{self.first_name} {self.last_name}"
        return self.real_name or self.display_name or self.username
    
    @property
    def slack_mention(self):
        """Get Slack mention format"""
        return f"<@{self.slack_user_id}>"
    
    @property
    def profile_url(self):
        """Get Slack profile URL"""
        return f"https://app.slack.com/team/{self.slack_user_id}"
    
    def update_from_slack(self, slack_data, updated_by=None):
        """
        Update employee data from Slack API response.
        
        Args:
            slack_data: User data from Slack API
            updated_by: User who is performing the update (optional)
        """
        profile = slack_data.get('profile', {})
        
        # Basic information
        self.username = slack_data.get('name', '')
        self.display_name = profile.get('display_name', '')
        self.real_name = profile.get('real_name', '')
        self.first_name = profile.get('first_name', '')
        self.last_name = profile.get('last_name', '')
        
        # Contact information
        self.email = profile.get('email', '')
        self.phone = profile.get('phone', '')
        
        # Professional information
        self.title = profile.get('title', '')
        
        # Profile customization
        self.avatar_url = profile.get('image_512', profile.get('image_192', ''))
        self.status_text = profile.get('status_text', '')
        self.status_emoji = profile.get('status_emoji', '')
        
        # Account status
        self.is_active = not slack_data.get('deleted', False)
        self.is_bot = slack_data.get('is_bot', False)
        self.is_admin = slack_data.get('is_admin', False)
        self.is_owner = slack_data.get('is_owner', False)
        
        # Localization
        self.timezone = slack_data.get('tz', '')
        self.locale = slack_data.get('locale', '')
        
        # Timestamps
        if slack_data.get('updated'):
            from datetime import datetime
            self.slack_updated = datetime.fromtimestamp(slack_data['updated'])
        
        # Set updated_by if provided
        if updated_by:
            self.updated_by = updated_by
        
        self.save()
