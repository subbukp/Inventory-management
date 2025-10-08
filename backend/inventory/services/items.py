"""
Business logic service for Items.
This layer handles the business rules and data processing.
"""

from typing import Optional, List
from django.contrib.auth.models import User
from django.db import transaction
from django.core.exceptions import ValidationError

from ..models import Items
from ..schemas.items import ItemCreateSchema, ItemUpdateSchema
from ..exceptions.base import ItemNotFoundError, ItemValidationError


class ItemService:
    """
    Service class for Item business logic.
    Handles all business operations for items.
    """

    @staticmethod
    def get_all_items(user: User, is_active: bool = True) -> List[Items]:
        """
        Get all items, optionally filtered by active status.
        
        Args:
            user: The requesting user
            is_active: Filter by active status
            
        Returns:
            List of Item objects
        """
        queryset = Items.objects.filter(is_deleted=False)
        
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active)
            
        return queryset.order_by('-created_at')

    @staticmethod
    def get_item_by_id(item_id: int, user: User) -> Items:
        """
        Get a single item by ID.
        
        Args:
            item_id: The item ID
            user: The requesting user
            
        Returns:
            Item object
            
        Raises:
            ItemNotFoundError: If item doesn't exist
        """
        try:
            return Items.objects.get(
                id=item_id, 
                is_deleted=False
            )
        except Items.DoesNotExist:
            raise ItemNotFoundError(f"Item with ID {item_id} not found")

    @staticmethod
    @transaction.atomic
    def create_item(item_data: ItemCreateSchema, user: User) -> Items:
        """
        Create a new item.
        
        Args:
            item_data: Validated item data
            user: The user creating the item
            
        Returns:
            Created Item object
            
        Raises:
            ItemValidationError: If validation fails
        """
        try:
            # Check if serial number already exists
            if Items.objects.filter(serial_number=item_data.serial_number, is_deleted=False).exists():
                raise ItemValidationError(f"Item with serial number {item_data.serial_number} already exists")

            # Create the item
            item_dict = item_data.model_dump()
            item = Items(
                **item_dict,
                added_by=user,
                created_by=user,
                updated_by=user
            )
            item.full_clean()  # Run Django model validation
            item.save()
            
            return item
            
        except ValidationError as e:
            raise ItemValidationError(f"Validation error: {str(e)}")

    @staticmethod
    @transaction.atomic
    def update_item(item_id: int, item_data: ItemUpdateSchema, user: User) -> Items:
        """
        Update an existing item.
        
        Args:
            item_id: The item ID to update
            item_data: Updated item data
            user: The user updating the item
            
        Returns:
            Updated Item object
            
        Raises:
            ItemNotFoundError: If item doesn't exist
            ItemValidationError: If validation fails
        """
        try:
            item = ItemService.get_item_by_id(item_id, user)
            
            # Update only provided fields
            update_data = item_data.model_dump(exclude_unset=True)
            
            # Check serial number uniqueness if being updated
            if 'serial_number' in update_data:
                existing_item = Items.objects.filter(
                    serial_number=update_data['serial_number'],
                    is_deleted=False
                ).exclude(id=item_id).first()
                
                if existing_item:
                    raise ItemValidationError(f"Item with serial number {update_data['serial_number']} already exists")
            
            # Apply updates
            for field, value in update_data.items():
                setattr(item, field, value)
            
            item.updated_by = user
            item.full_clean()  # Run Django model validation
            item.save()
            
            return item
            
        except ValidationError as e:
            raise ItemValidationError(f"Validation error: {str(e)}")

    @staticmethod
    @transaction.atomic
    def delete_item(item_id: int, user: User) -> bool:
        """
        Soft delete an item.
        
        Args:
            item_id: The item ID to delete
            user: The user deleting the item
            
        Returns:
            True if successfully deleted
            
        Raises:
            ItemNotFoundError: If item doesn't exist
        """
        item = ItemService.get_item_by_id(item_id, user)
        item.soft_delete()
        item.updated_by = user
        item.save(update_fields=['is_deleted', 'updated_by', 'updated_at'])
        
        return True