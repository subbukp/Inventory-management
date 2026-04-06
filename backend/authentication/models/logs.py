"""
Authentication Logging Models

This file contains models for tracking authentication events.
These logs are essential for:
- Security monitoring (failed logins, suspicious activity)
- Compliance requirements (who accessed when)
- Debugging authentication issues
- OAuth provider analytics

Models:
- AuthenticationLog: Track all auth events (login, logout, errors)

Log Categories:
- LOGIN_SUCCESS: Successful user authentication
- LOGIN_FAILED: Failed authentication attempts
- LOGOUT: User logout events
- PERMISSION_DENIED: Access control violations
- PROFILE_CREATED: New user profile creation
- PROFILE_UPDATED: User profile modifications

Security Benefits:
- Track failed login attempts (brute force detection)
- Monitor OAuth provider usage
- Audit user access patterns
- Investigate security incidents
"""

import logging
from django.db import models
from django.contrib.auth.models import User

logger = logging.getLogger('authentication.logs')


class AuthenticationLog(models.Model):
    """
    Log authentication events for security monitoring.
    
    This model tracks all authentication-related events in the system.
    It's designed for security monitoring, compliance, and debugging.
    
    Key Features:
    - Tracks both successful and failed authentication attempts
    - Stores request context (IP, user agent) for security analysis
    - Flexible JSON details field for provider-specific data
    - Indexed for fast queries on common search patterns
    
    Use Cases:
    - Security monitoring dashboards
    - Failed login attempt analysis
    - Compliance reporting
    - OAuth provider usage analytics
    - Authentication troubleshooting
    """
    
    # ✅ Event types we track
    EVENT_CHOICES = [
        ('LOGIN_SUCCESS', 'Successful Login'),
        ('LOGIN_FAILED', 'Failed Login Attempt'),
        ('LOGOUT', 'User Logout'),
        ('PERMISSION_DENIED', 'Permission Denied'),
        ('PROFILE_CREATED', 'User Profile Created'),
        ('PROFILE_UPDATED', 'User Profile Updated'),
        ('SESSION_EXPIRED', 'Session Expired'),
        ('TOKEN_REFRESH', 'Token Refreshed'),
    ]
    
    # ✅ Who was involved (can be null for failed logins)
    user = models.ForeignKey(
        User, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='auth_events',
        help_text="User involved in the event (null for failed logins)"
    )
    
    # ✅ What happened
    event = models.CharField(
        max_length=20, 
        choices=EVENT_CHOICES,
        help_text="Type of authentication event"
    )
    
    # ✅ Which OAuth provider was used
    provider = models.CharField(
        max_length=50,
        help_text="OAuth provider (keycloak, azure, etc.)"
    )
    
    # ✅ Request context (for security analysis)
    ip_address = models.GenericIPAddressField(
        help_text="Client IP address"
    )
    
    user_agent = models.TextField(
        blank=True, 
        null=True,
        help_text="Browser/client user agent string"
    )
    
    # ✅ Event outcome
    success = models.BooleanField(
        default=True,
        help_text="Whether the event was successful"
    )
    
    # ✅ Additional event details (flexible JSON storage)
    details = models.JSONField(
        default=dict, 
        blank=True,
        help_text="Additional event details (roles, permissions, etc.)"
    )
    
    # ✅ Error information (for failed events)
    error_message = models.TextField(
        blank=True, 
        null=True,
        help_text="Error message for failed events"
    )
    
    # ✅ When the event occurred
    timestamp = models.DateTimeField(
        auto_now_add=True,
        help_text="When the event occurred"
    )
    
    class Meta:
        verbose_name = "Authentication Log"
        verbose_name_plural = "Authentication Logs"
        ordering = ['-timestamp']  # Newest events first
        
        # ✅ Database indexes for fast security queries
        indexes = [
            # Query by user and time
            models.Index(fields=['user', 'timestamp']),
            # Query by event type and time
            models.Index(fields=['event', 'timestamp']),
            # Query by IP address and time (security monitoring)
            models.Index(fields=['ip_address', 'timestamp']),
            # Query by success status (find failures)
            models.Index(fields=['success', 'timestamp']),
            # Query by provider (OAuth analytics)
            models.Index(fields=['provider', 'timestamp']),
        ]
    
    def __str__(self):
        username = self.user.username if self.user else 'Anonymous'
        status_icon = "✅" if self.success else "❌"
        return f"{status_icon} {username} - {self.event} - {self.timestamp}"
    
    @classmethod
    def log_event(cls, event, provider, request, user=None, success=True, 
                  details=None, error_message=None):
        """
        Convenience method to create authentication log entries.
        
        This method makes it easy to log authentication events from
        anywhere in the authentication system.
        
        Parameters:
        - event: Event type (LOGIN_SUCCESS, LOGOUT, etc.)
        - provider: OAuth provider name
        - request: Django request object (for IP, user agent)
        - user: User object (optional for failed logins)
        - success: Whether event was successful
        - details: Additional event details (dict)
        - error_message: Error message for failed events
        
        Returns:
        - Created AuthenticationLog object
        
        Usage Examples:
        # Successful login
        AuthenticationLog.log_event('LOGIN_SUCCESS', 'keycloak', request, user)
        
        # Failed login
        AuthenticationLog.log_event('LOGIN_FAILED', 'keycloak', request, 
                                   error_message='Invalid credentials')
        
        # Permission denied
        AuthenticationLog.log_event('PERMISSION_DENIED', 'keycloak', request, user,
                                   details={'attempted_action': 'delete_item'})
        """
        
        try:
            return cls.objects.create(
                user=user,
                event=event,
                provider=provider,
                ip_address=cls._get_client_ip(request),
                user_agent=request.META.get('HTTP_USER_AGENT', ''),
                details=details or {},
                success=success,
                error_message=error_message
            )
            
        except Exception as e:
            # ✅ Don't let logging errors break the application
            logger.error(f"❌ Failed to create authentication log: {e}")
            return None
    
    @staticmethod
    def _get_client_ip(request):
        """
        Extract real client IP address from request.
        
        Handles different proxy configurations:
        - Direct connection: REMOTE_ADDR
        - Behind proxy: X-Forwarded-For header
        - Multiple proxies: First IP in X-Forwarded-For chain
        
        Important for security monitoring as it gives us
        the real client IP for geolocation and blocking.
        """
        
        # ✅ Check for forwarded IP (behind load balancer/proxy)
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            # Take the first IP in the chain (real client)
            return x_forwarded_for.split(',')[0].strip()
        
        # ✅ Direct connection IP
        return request.META.get('REMOTE_ADDR', '')
    
    @classmethod
    def get_recent_events(cls, user=None, event_type=None, hours=24, limit=50):
        """
        Get recent authentication events for monitoring.
        
        This method provides recent authentication events for
        security monitoring and user activity tracking.
        
        Parameters:
        - user: Filter by specific user (optional)
        - event_type: Filter by event type (optional)
        - hours: How many hours back to look
        - limit: Maximum number of events to return
        
        Returns:
        - QuerySet of recent AuthenticationLog objects
        
        Use Cases:
        - Security dashboard (recent failed logins)
        - User activity monitoring
        - OAuth provider analytics
        - Authentication troubleshooting
        """
        
        from django.utils import timezone
        from datetime import timedelta
        
        # ✅ Calculate time cutoff
        cutoff_time = timezone.now() - timedelta(hours=hours)
        
        # ✅ Build query
        queryset = cls.objects.filter(timestamp__gte=cutoff_time)
        
        if user:
            queryset = queryset.filter(user=user)
        
        if event_type:
            queryset = queryset.filter(event=event_type)
        
        return queryset[:limit]
    
    @classmethod
    def get_failed_login_count(cls, ip_address=None, hours=1):
        """
        Count failed login attempts for security monitoring.
        
        This method helps detect brute force attacks by counting
        failed login attempts from a specific IP address.
        
        Parameters:
        - ip_address: IP to check (optional)
        - hours: Time window to check
        
        Returns:
        - Number of failed login attempts
        
        Use Cases:
        - Brute force attack detection
        - IP blocking decisions
        - Security alerting
        - Rate limiting
        """
        
        from django.utils import timezone
        from datetime import timedelta
        
        cutoff_time = timezone.now() - timedelta(hours=hours)
        
        queryset = cls.objects.filter(
            event='LOGIN_FAILED',
            timestamp__gte=cutoff_time,
            success=False
        )
        
        if ip_address:
            queryset = queryset.filter(ip_address=ip_address)
        
        return queryset.count()