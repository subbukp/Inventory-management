"""
Custom logging middleware for request/response tracking.
"""

import logging
import time
import json
import uuid
from django.utils.deprecation import MiddlewareMixin
from django.urls import resolve

logger = logging.getLogger('inventory.api')
audit_logger = logging.getLogger('inventory.audit')
security_logger = logging.getLogger('inventory.security')


class RequestLoggingMiddleware(MiddlewareMixin):
    """Log all API requests and responses"""
    
    def process_request(self, request):
        # Generate unique request ID
        request.request_id = str(uuid.uuid4())[:8]
        request.start_time = time.time()
        
        # Log incoming request
        logger.info("API Request Started", extra={
            'request_id': request.request_id,
            'method': request.method,
            'path': request.path,
            'user': str(request.user) if request.user.is_authenticated else 'Anonymous',
            'ip_address': self.get_client_ip(request),
            'user_agent': request.META.get('HTTP_USER_AGENT', ''),
            'content_type': request.content_type,
            'query_params': dict(request.GET),
        })
        
        return None
    
    def process_response(self, request, response):
        # Calculate response time
        duration = time.time() - getattr(request, 'start_time', time.time())
        
        # Log response
        logger.info("API Request Completed", extra={
            'request_id': getattr(request, 'request_id', 'unknown'),
            'method': request.method,
            'path': request.path,
            'status_code': response.status_code,
            'duration_ms': round(duration * 1000, 2),
            'user': str(request.user) if request.user.is_authenticated else 'Anonymous',
            'response_size': len(response.content) if hasattr(response, 'content') else 0,
        })
        
        # Log security events
        if response.status_code >= 400:
            security_logger.warning("API Error Response", extra={
                'request_id': getattr(request, 'request_id', 'unknown'),
                'method': request.method,
                'path': request.path,
                'status_code': response.status_code,
                'user': str(request.user) if request.user.is_authenticated else 'Anonymous',
                'ip_address': self.get_client_ip(request),
                'error_type': 'client_error' if 400 <= response.status_code < 500 else 'server_error'
            })
        
        return response
    
    def process_exception(self, request, exception):
        # Log unhandled exceptions
        logger.error("API Request Exception", extra={
            'request_id': getattr(request, 'request_id', 'unknown'),
            'method': request.method,
            'path': request.path,
            'exception_type': type(exception).__name__,
            'exception_message': str(exception),
            'user': str(request.user) if request.user.is_authenticated else 'Anonymous',
            'ip_address': self.get_client_ip(request),
        }, exc_info=True)
        
        return None
    
    def get_client_ip(self, request):
        """Get client IP address"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            return x_forwarded_for.split(',')[0]
        return request.META.get('REMOTE_ADDR')