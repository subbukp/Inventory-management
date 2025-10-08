"""
Custom exceptions for the inventory application.
"""


class InventoryBaseException(Exception):
    """Base exception for inventory operations"""
    pass


class ItemNotFoundError(InventoryBaseException):
    """Raised when an item is not found"""
    pass


class ItemValidationError(InventoryBaseException):
    """Raised when item validation fails"""
    pass


class PermissionDeniedError(InventoryBaseException):
    """Raised when user lacks required permissions"""
    pass