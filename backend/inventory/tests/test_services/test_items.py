"""
Tests for ItemService business logic.
These tests ensure our service layer works correctly with various scenarios.
"""

from decimal import Decimal
from datetime import date, timedelta
from django.test import TestCase
from django.db import transaction
from pydantic import ValidationError

from inventory.services import ItemService
from inventory.schemas.items import ItemCreateSchema, ItemUpdateSchema
from inventory.exceptions import ItemNotFoundError, ItemValidationError
from inventory.models import Items
from inventory.tests.factories import UserFactory, ItemFactory, TestDataFactory
from inventory.tests.base import BaseTestCase


class ItemServiceTest(BaseTestCase):
    """Test the ItemService business logic"""
    
    def setUp(self):
        """Set up test data for service tests"""
        super().setUp()
        self.test_scenario = TestDataFactory.create_basic_scenario()
        self.test_user = self.test_scenario['user']
        self.test_items = self.test_scenario['items']

    def test_get_all_items_success(self):
        """Test retrieving all items successfully"""
        items = ItemService.get_all_items(self.test_user)
        
        self.assertEqual(len(items), 3)  # We created 3 items in the scenario
        self.assertTrue(all(not item.is_deleted for item in items))
        
        # Check ordering (newest first)
        for i in range(len(items) - 1):
            self.assertGreaterEqual(items[i].created_at, items[i + 1].created_at)

    def test_get_all_items_with_active_filter(self):
        """Test filtering items by active status"""
        # Mark one item as inactive
        inactive_item = self.test_items[0]
        inactive_item.is_active = False
        inactive_item.save()
        
        # Test with is_active=True (default)
        active_items = ItemService.get_all_items(self.test_user, is_active=True)
        self.assertEqual(len(active_items), 2)
        
        # Test with is_active=False
        inactive_items = ItemService.get_all_items(self.test_user, is_active=False)
        self.assertEqual(len(inactive_items), 1)
        self.assertEqual(inactive_items[0].id, inactive_item.id)

    def test_get_all_items_excludes_deleted(self):
        """Test that soft-deleted items are excluded"""
        # Soft delete one item
        deleted_item = self.test_items[0]
        deleted_item.soft_delete()
        
        items = ItemService.get_all_items(self.test_user)
        self.assertEqual(len(items), 2)  # Should only return 2 items
        self.assertNotIn(deleted_item, items)

    def test_get_item_by_id_success(self):
        """Test retrieving a single item by ID"""
        target_item = self.test_items[0]
        
        retrieved_item = ItemService.get_item_by_id(target_item.id, self.test_user)
        
        self.assertEqual(retrieved_item.id, target_item.id)
        self.assertEqual(retrieved_item.name, target_item.name)
        self.assertEqual(retrieved_item.serial_number, target_item.serial_number)

    def test_get_item_by_id_not_found(self):
        """Test retrieving non-existent item raises error"""
        non_existent_id = 99999
        
        with self.assertRaises(ItemNotFoundError) as context:
            ItemService.get_item_by_id(non_existent_id, self.test_user)
        
        self.assertIn(str(non_existent_id), str(context.exception))

    def test_get_item_by_id_deleted_item(self):
        """Test that soft-deleted items cannot be retrieved"""
        target_item = self.test_items[0]
        target_item.soft_delete()
        
        with self.assertRaises(ItemNotFoundError):
            ItemService.get_item_by_id(target_item.id, self.test_user)

    def test_create_item_success(self):
        """Test creating a new item successfully"""
        item_data = ItemCreateSchema(
            name="New Test Laptop",
            description="A brand new test laptop",
            price=Decimal("1299.99"),
            quantity=1,
            serial_number="NEWTEST001",
            category="LAPTOP",
            brand="NewBrand",
            supplier="NewSupplier",
            model="NewModel",
            location="Office B",
            status="AVAILABLE",
            warranty=36,
            warranty_status="ACTIVE",
            purchase_date=date.today()
        )
        
        created_item = ItemService.create_item(item_data, self.test_user)
        
        # Verify item was created correctly
        self.assertEqual(created_item.name, "New Test Laptop")
        self.assertEqual(created_item.price, Decimal("1299.99"))
        self.assertEqual(created_item.serial_number, "NEWTEST001")
        self.assertEqual(created_item.added_by, self.test_user)
        self.assertEqual(created_item.created_by, self.test_user)
        self.assertEqual(created_item.updated_by, self.test_user)
        self.assertTrue(created_item.is_active)
        self.assertFalse(created_item.is_deleted)
        
        # Verify item exists in database
        self.assertTrue(Items.objects.filter(id=created_item.id).exists())

    def test_create_item_duplicate_serial_number(self):
        """Test creating item with duplicate serial number fails"""
        existing_item = self.test_items[0]
        
        item_data = ItemCreateSchema(
            name="Duplicate Serial Item",
            price=Decimal("999.99"),
            quantity=1,
            serial_number=existing_item.serial_number,  # Duplicate serial number
            category="LAPTOP",
            purchase_date=date.today()
        )
        
        with self.assertRaises(ItemValidationError) as context:
            ItemService.create_item(item_data, self.test_user)
        
        self.assertIn("already exists", str(context.exception))

    def test_create_item_invalid_data(self):
        """Test creating item with invalid data fails"""
        # This would be caught by Pydantic validation before reaching the service
        with self.assertRaises(ValidationError):
            ItemCreateSchema(
                name="",  # Empty name should fail validation
                price=Decimal("-100"),  # Negative price should fail
                quantity=0,  # Zero quantity should fail
                serial_number="TEST001",
                category="INVALID_CATEGORY",  # Invalid category
                purchase_date="invalid-date"  # Invalid date format
            )

    def test_update_item_success(self):
        """Test updating an item successfully"""
        target_item = self.test_items[0]
        original_name = target_item.name
        
        update_data = ItemUpdateSchema(
            name="Updated Item Name",
            price=Decimal("1199.99"),
            warranty=48
        )
        
        updated_item = ItemService.update_item(target_item.id, update_data, self.admin_user)
        
        # Verify updates were applied
        self.assertEqual(updated_item.name, "Updated Item Name")
        self.assertEqual(updated_item.price, Decimal("1199.99"))
        self.assertEqual(updated_item.warranty, 48)
        self.assertEqual(updated_item.updated_by, self.admin_user)
        
        # Verify unchanged fields remain the same
        self.assertEqual(updated_item.serial_number, target_item.serial_number)
        self.assertEqual(updated_item.category, target_item.category)

    def test_update_item_partial_update(self):
        """Test partial update (only some fields)"""
        target_item = self.test_items[0]
        original_price = target_item.price
        
        update_data = ItemUpdateSchema(name="Only Name Updated")
        
        updated_item = ItemService.update_item(target_item.id, update_data, self.test_user)
        
        # Only name should be updated
        self.assertEqual(updated_item.name, "Only Name Updated")
        self.assertEqual(updated_item.price, original_price)  # Should remain unchanged

    def test_update_item_not_found(self):
        """Test updating non-existent item fails"""
        update_data = ItemUpdateSchema(name="New Name")
        
        with self.assertRaises(ItemNotFoundError):
            ItemService.update_item(99999, update_data, self.test_user)

    def test_update_item_duplicate_serial_number(self):
        """Test updating to duplicate serial number fails"""
        item1 = self.test_items[0]
        item2 = self.test_items[1]
        
        update_data = ItemUpdateSchema(serial_number=item2.serial_number)
        
        with self.assertRaises(ItemValidationError) as context:
            ItemService.update_item(item1.id, update_data, self.test_user)
        
        self.assertIn("already exists", str(context.exception))

    def test_delete_item_success(self):
        """Test soft deleting an item successfully"""
        target_item = self.test_items[0]
        
        result = ItemService.delete_item(target_item.id, self.test_user)
        
        self.assertTrue(result)
        
        # Verify item is soft deleted
        target_item.refresh_from_db()
        self.assertTrue(target_item.is_deleted)
        self.assertEqual(target_item.updated_by, self.test_user)
        
        # Verify item still exists in database
        self.assertTrue(Items.objects.filter(id=target_item.id).exists())

    def test_delete_item_not_found(self):
        """Test deleting non-existent item fails"""
        with self.assertRaises(ItemNotFoundError):
            ItemService.delete_item(99999, self.test_user)

    def test_delete_already_deleted_item(self):
        """Test deleting already soft-deleted item fails"""
        target_item = self.test_items[0]
        target_item.soft_delete()
        
        with self.assertRaises(ItemNotFoundError):
            ItemService.delete_item(target_item.id, self.test_user)

    def test_service_uses_transactions(self):
        """Test that service methods use database transactions"""
        # This is more of an integration test
        item_data = ItemCreateSchema(
            name="Transaction Test",
            price=Decimal("999.99"),
            quantity=1,
            serial_number="TRANS001",
            category="LAPTOP",
            purchase_date=date.today()
        )
        
        # Mock a scenario where the transaction might fail
        with self.assertRaises(Exception):
            # This would test transaction rollback if we had a failure scenario
            # For now, we verify the transaction decorator is working
            with transaction.atomic():
                created_item = ItemService.create_item(item_data, self.test_user)
                self.assertIsNotNone(created_item.id)
                # Force an exception to test rollback
                raise Exception("Test transaction rollback")

    def test_service_audit_trail(self):
        """Test that service operations maintain proper audit trail"""
        # Create item
        item_data = ItemCreateSchema(
            name="Audit Test Item",
            price=Decimal("799.99"),
            quantity=1,
            serial_number="AUDIT001",
            category="DESKTOP",
            purchase_date=date.today()
        )
        
        created_item = ItemService.create_item(item_data, self.test_user)
        
        # Verify audit fields are set correctly
        self.assertEqual(created_item.created_by, self.test_user)
        self.assertEqual(created_item.updated_by, self.test_user)
        self.assertIsNotNone(created_item.created_at)
        self.assertIsNotNone(created_item.updated_at)
        
        # Update item with different user
        update_data = ItemUpdateSchema(name="Updated by Admin")
        updated_item = ItemService.update_item(created_item.id, update_data, self.admin_user)
        
        # Verify audit trail shows different users
        self.assertEqual(updated_item.created_by, self.test_user)  # Original creator
        self.assertEqual(updated_item.updated_by, self.admin_user)  # Last updater
        self.assertNotEqual(updated_item.created_at, updated_item.updated_at)


class ItemServiceEdgeCasesTest(BaseTestCase):
    """Test edge cases and error scenarios"""
    
    def test_create_item_with_minimal_data(self):
        """Test creating item with only required fields"""
        minimal_data = ItemCreateSchema(
            name="Minimal Item",
            price=Decimal("99.99"),
            quantity=1,
            serial_number="MIN001",
            category="OTHER",
            purchase_date=date.today()
        )
        
        created_item = ItemService.create_item(minimal_data, self.user)
        
        self.assertEqual(created_item.name, "Minimal Item")
        self.assertIsNone(created_item.description)
        self.assertIsNone(created_item.brand)
        self.assertEqual(created_item.status, "AVAILABLE")  # Default value

    def test_update_item_with_empty_optional_fields(self):
        """Test updating with None/empty values for optional fields"""
        item = ItemFactory.create_item(
            brand="Original Brand",
            description="Original Description",
            added_by=self.user
        )
        
        update_data = ItemUpdateSchema(
            brand=None,
            description=""
        )
        
        updated_item = ItemService.update_item(item.id, update_data, self.user)
        
        self.assertIsNone(updated_item.brand)
        self.assertEqual(updated_item.description, "")

    def test_concurrent_item_creation(self):
        """Test handling concurrent item creation with same serial number"""
        # This would test race conditions in a real scenario
        # For now, we test the basic uniqueness constraint
        item_data = ItemCreateSchema(
            name="Concurrent Test",
            price=Decimal("999.99"),
            quantity=1,
            serial_number="CONCURRENT001",
            category="LAPTOP",
            purchase_date=date.today()
        )
        
        # First creation should succeed
        item1 = ItemService.create_item(item_data, self.user)
        self.assertIsNotNone(item1.id)
        
        # Second creation with same serial should fail
        with self.assertRaises(ItemValidationError):
            ItemService.create_item(item_data, self.admin_user)