from django.db import models
from django.contrib.auth.models import User
from .base import BaseModel


class AuditLog(BaseModel):
    """
    Audit log model to track all user actions and changes.
    Essential for compliance, security, and audit trails.
    """
    
    # Who performed the action
    user = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name='audit_logs'
    )
    
    # What action was performed
    ACTION_CHOICES = [
        ('CREATE', 'Created'),
        ('UPDATE', 'Updated'),
        ('DELETE', 'Deleted'),
        ('ASSIGN', 'Assigned'),
        ('RETURN', 'Returned'),
        ('LOGIN', 'Login'),
        ('LOGOUT', 'Logout'),
        #('VIEW', 'Viewed'),
        ('EXPORT', 'Exported'),
        ('IMPORT', 'Imported'),
    ]
    
    action = models.CharField(
        max_length=20,
        choices=ACTION_CHOICES
    )
    
    # What object was affected
    object_type = models.CharField(
        max_length=50,
        help_text="Type of object (Item, User, etc.)"
    )
    
    object_id = models.CharField(
        max_length=50,
        help_text="ID of affected object"
    )
    
    object_name = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        help_text="Name of affected object"
    )
    
    # Change details
    old_values = models.JSONField(
        blank=True,
        null=True,
        help_text="Values before change"
    )
    
    new_values = models.JSONField(
        blank=True,
        null=True,
        help_text="Values after change"
    )
    
    # Description of what happened
    description = models.TextField(
        help_text="Description of the action"
    )
    
    # Request context
    ip_address = models.GenericIPAddressField(
        blank=True,
        null=True
    )
    
    user_agent = models.TextField(
        blank=True,
        null=True
    )
    
    request_url = models.URLField(
        blank=True,
        null=True
    )
    
    # Additional metadata
    additional_data = models.JSONField(
        default=dict,
        blank=True
    )
    
    class Meta:
        verbose_name = "Audit Log"
        verbose_name_plural = "Audit Logs"
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'created_at']),
            models.Index(fields=['action']),
            models.Index(fields=['object_type', 'object_id']),
        ]
    
    def __str__(self):
        return f"{self.user.username} {self.action} {self.object_type} at {self.created_at}"
    
    @classmethod
    def log_action(cls, user, action, object_type, object_id, description, 
                   object_name=None, old_values=None, new_values=None, request=None):
        """
        Create an audit log entry
        """
        log_data = {
            'user': user,
            'action': action,
            'object_type': object_type,
            'object_id': str(object_id),
            'object_name': object_name,  # ✅ Add object_name parameter
            'description': description,
            'old_values': old_values,
            'new_values': new_values,
            'created_by': user,
            'updated_by': user,
        }
        
        # Add request info if available
        if request:
            log_data.update({
                'ip_address': cls._get_client_ip(request),
                'user_agent': request.META.get('HTTP_USER_AGENT', ''),
                'request_url': request.build_absolute_uri(),
            })
        
        return cls.objects.create(**log_data)
    
    @staticmethod
    def _get_client_ip(request):
        """Get client IP address from request"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            return x_forwarded_for.split(',')[0]
        return request.META.get('REMOTE_ADDR')
    
    @classmethod
    def get_object_history(cls, object_type, object_id):
        """Get audit history for a specific object"""
        return cls.objects.filter(
            object_type=object_type,
            object_id=str(object_id)
        )