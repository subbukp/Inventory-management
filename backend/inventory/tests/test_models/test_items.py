"""
Tests for the Items model.
"""

from decimal import Decimal
from datetime import date, timedelta
from django.test import TestCase
from django.core.exceptions import ValidationError
from django.db import IntegrityError

from inventory.models import Items
from inventory.tests.factories import UserFactory, ItemFactory
from inventory.tests.base import BaseTestCase


class ItemsModelTest(BaseTestCase):
    """Test the Items model"""
    
    def test_create_item_with_valid_data(self):
        """Test creating an item with valid data"""
        item = ItemFactory.create_item(added_by=self.user)
        
        self.assertEqual(item.name, 'Test Laptop')
        self.assertEqual(item.price, Decimal('999.99'))
        self.assertEqual(item.added_by, self.user)
        self.assertEqual(item.status, 'AVAILABLE')
        self.assertTrue(item.is_active)
        self.assertFalse(item.is_deleted)

    def test_item_string_representation(self):
        """Test the __str__ method of Items model"""
        item = ItemFactory.create_item(
            name="MacBook Pro", 
            serial_number="MBP123",
            added_by=self.user
        )
        
        expected_str = "MacBook Pro (MBP123)"
        self.assertEqual(str(item), expected_str)

    def test_serial_number_uniqueness(self):
        """Test that serial numbers must be unique"""
        ItemFactory.create_item(
            serial_number="UNIQUE001",
            added_by=self.user
        )
        
        # Attempting to create another item with same serial number should fail
        with self.assertRaises(IntegrityError):
            ItemFactory.create_item(
                serial_number="UNIQUE001",
                added_by=self.admin_user
            )

    def test_item_status_choices(self):
        """Test that only valid status choices are accepted"""
        item = ItemFactory.create_item(added_by=self.user)
        
        # Valid statuses
        valid_statuses = ['AVAILABLE', 'IN_USE', 'MAINTENANCE', 'RETIRED', 'DAMAGED']
        for status in valid_statuses:
            item.status = status
            item.full_clean()  # Should not raise ValidationError
        
        # Invalid status should raise ValidationError
        item.status = 'INVALID_STATUS'
        with self.assertRaises(ValidationError):
            item.full_clean()

    def test_item_category_choices(self):
        """Test that only valid category choices are accepted"""
        item = ItemFactory.create_item(added_by=self.user)
        
        # Valid categories
        valid_categories = ['DESKTOP', 'LAPTOP', 'RPI', 'PENDRIVE', 'MONITOR', 'OTHER']
        for category in valid_categories:
            item.category = category
            item.full_clean()  # Should not raise ValidationError

    def test_soft_delete_functionality(self):
        """Test the soft delete functionality"""
        item = ItemFactory.create_item(added_by=self.user)
        self.assertFalse(item.is_deleted)
        
        # Soft delete the item
        item.soft_delete()
        self.assertTrue(item.is_deleted)
        
        # Item should still exist in database
        self.assertTrue(Items.objects.filter(id=item.id).exists())

    def test_restore_functionality(self):
        """Test restoring a soft-deleted item"""
        item = ItemFactory.create_item(added_by=self.user)
        
        # Soft delete and restore
        item.soft_delete()
        self.assertTrue(item.is_deleted)
        
        item.restore()
        self.assertFalse(item.is_deleted)

    def test_price_validation(self):
        """Test price field validation"""
        # Negative price should be invalid
        with self.assertRaises(ValidationError):
            item = ItemFactory.create_item(
                price=Decimal('-10.00'),
                added_by=self.user
            )
            item.full_clean()

    def test_warranty_period_validation(self):
        """Test warranty period validation"""
        # Negative warranty should be invalid
        with self.assertRaises(ValidationError):
            item = ItemFactory.create_item(
                warranty=-5,
                added_by=self.user
            )
            item.full_clean()

    def test_quantity_validation(self):
        """Test quantity field validation"""
        # Zero quantity should be invalid based on our model
        with self.assertRaises(ValidationError):
            item = ItemFactory.create_item(
                quantity=0,
                added_by=self.user
            )
            item.full_clean()

    def test_metadata_fields(self):
        """Test that metadata fields are properly set"""
        item = ItemFactory.create_item(added_by=self.user)
        
        # Check that audit fields are set
        self.assertEqual(item.created_by, self.user)
        self.assertEqual(item.updated_by, self.user)
        self.assertIsNotNone(item.created_at)
        self.assertIsNotNone(item.updated_at)

    def test_model_ordering(self):
        """Test the default ordering of items"""
        # Create items with different creation times
        item1 = ItemFactory.create_item(name="First Item", added_by=self.user)
        item2 = ItemFactory.create_item(name="Second Item", added_by=self.user)
        
        # Get all items (should be ordered by -created_at)
        items = Items.objects.all()
        
        # Second item should come first due to reverse chronological order
        self.assertEqual(items[0], item2)
        self.assertEqual(items[1], item1)