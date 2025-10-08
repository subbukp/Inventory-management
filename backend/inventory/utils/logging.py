"""
High-performance console-only logging utilities.
"""

import logging
import time
from functools import wraps
from typing import Any, Dict, Optional

# Get loggers
business_logger = logging.getLogger('inventory.business')
audit_logger = logging.getLogger('inventory.audit')
security_logger = logging.getLogger('inventory.security')
api_logger = logging.getLogger('inventory.api')


def log_inventory_action(user, action: str, item_id: int, item_name: str = None):
    """Log inventory actions - console only for speed"""
    audit_logger.info(f"📦 {action} | User: {user.username} | Item: {item_id}({item_name})")


def log_assignment_action(user, action: str, item_name: str, assigned_to: str):
    """Log assignment actions - console only for speed"""
    audit_logger.info(f"👤 {action} | User: {user.username} | Item: {item_name} | AssignedTo: {assigned_to}")


def log_api_performance(method: str, path: str, duration_ms: float, status: int):
    """Log slow API calls only"""
    if duration_ms > 500:  # ✅ Only log slow operations
        api_logger.warning(f"🐌 SLOW API: {method} {path} | {duration_ms:.0f}ms | Status: {status}")


def log_error(category: str, message: str, error: Exception = None):
    """Log errors with context"""
    error_logger = logging.getLogger(f'inventory.{category}')
    if error:
        error_logger.error(f"❌ {message} | Error: {str(error)}")
    else:
        error_logger.error(f"❌ {message}")


def log_security_event(event_type: str, user=None, ip_address: str = None):
    """Log security events"""
    security_logger.warning(f"🔒 {event_type} | User: {user.username if user else 'Anonymous'} | IP: {ip_address}")


# ✅ Ultra-lightweight decorator
def log_operation(operation_name: str):
    """Minimal logging decorator"""
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            try:
                result = func(*args, **kwargs)
                # ✅ Only log on success, no timing
                business_logger.info(f"✅ {operation_name}")
                return result
            except Exception as e:
                # ✅ Only log failures
                business_logger.error(f"❌ {operation_name} failed: {str(e)}")
                raise
        return wrapper
    return decorator