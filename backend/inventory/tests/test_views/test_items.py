"""
Tests for Item API views.
These tests verify that our REST API endpoints work correctly with proper HTTP responses.
"""

import json
from decimal import Decimal
from datetime import date, timedelta
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from inventory.models import Items
from inventory.tests.factories import UserFactory, ItemFactory, TestDataFactory
from inventory.tests.base import BaseAPITestCase


class ItemAPITest(BaseAPITestCase):
    """Test the Items API endpoints"""
    
    def setUp(self):
        """Set up test data for API tests"""
        super().setUp()
        self.test_scenario = TestDataFactory.create_basic_scenario()
        self.test_user = self.test_scenario['user']
        self.test_items = self.test_scenario['items']
        
        # API URLs
        self.list_url = '/api/items/'
        self.create_url = '/api/items/create/'
    
    def get_detail_url(self, item_id):
        """Get URL for item detail"""
        return f'/api/items/{item_id}/'
    
    def get_update_url(self, item_id):
        """Get URL for item update"""
        return f'/api/items/{item_id}/update/'
    
    def get_delete_url(self, item_id):
        """Get URL for item delete"""
        return f'/api/items/{item_id}/delete/'


class GetItemsAPITest(ItemAPITest):
    """Test GET /api/items/ endpoint"""
    
    def test_get_items_success_authenticated(self):
        """Test retrieving items list when authenticated"""
        self.authenticate_user(self.test_user)
        
        response = self.client.get(self.list_url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        data = response.json()
        self.assertIn('count', data)
        self.assertIn('items', data)
        self.assertEqual(data['count'], 3)
        self.assertEqual(len(data['items']), 3)
        
        # Check first item structure
        first_item = data['items'][0]
        required_fields = [
            'id', 'name', 'price', 'quantity', 'serial_number', 
            'category', 'status', 'created_at', 'updated_at'
        ]
        for field in required_fields:
            self.assertIn(field, first_item)

    def test_get_items_unauthenticated(self):
        """Test that unauthenticated requests are rejected"""
        response = self.client.get(self.list_url)
        
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_get_items_with_active_filter(self):
        """Test filtering items by active status"""
        self.authenticate_user(self.test_user)
        
        # Mark one item as inactive
        inactive_item = self.test_items[0]
        inactive_item.is_active = False
        inactive_item.save()
        
        # Test with is_active=true filter
        response = self.client.get(self.list_url, {'is_active': 'true'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        data = response.json()
        self.assertEqual(data['count'], 2)  # Only active items
        
        # Test with is_active=false filter
        response = self.client.get(self.list_url, {'is_active': 'false'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        data = response.json()
        self.assertEqual(data['count'], 1)  # Only inactive items

    def test_get_items_excludes_deleted(self):
        """Test that soft-deleted items are excluded from list"""
        self.authenticate_user(self.test_user)
        
        # Soft delete one item
        deleted_item = self.test_items[0]
        deleted_item.soft_delete()
        
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        data = response.json()
        self.assertEqual(data['count'], 2)  # Should exclude deleted item
        
        # Verify deleted item is not in the response
        item_ids = [item['id'] for item in data['items']]
        self.assertNotIn(deleted_item.id, item_ids)


class GetSingleItemAPITest(ItemAPITest):
    """Test GET /api/items/{id}/ endpoint"""
    
    def test_get_single_item_success(self):
        """Test retrieving a single item successfully"""
        self.authenticate_user(self.test_user)
        target_item = self.test_items[0]
        
        response = self.client.get(self.get_detail_url(target_item.id))
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        data = response.json()
        self.assertEqual(data['id'], target_item.id)
        self.assertEqual(data['name'], target_item.name)
        self.assertEqual(data['serial_number'], target_item.serial_number)
        self.assertEqual(float(data['price']), float(target_item.price))

    def test_get_single_item_not_found(self):
        """Test retrieving non-existent item returns 404"""
        self.authenticate_user(self.test_user)
        
        response = self.client.get(self.get_detail_url(99999))
        
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        
        data = response.json()
        self.assertIn('error', data)
        self.assertIn('not found', data['error'].lower())

    def test_get_single_item_soft_deleted(self):
        """Test that soft-deleted items return 404"""
        self.authenticate_user(self.test_user)
        target_item = self.test_items[0]
        target_item.soft_delete()
        
        response = self.client.get(self.get_detail_url(target_item.id))
        
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_get_single_item_unauthenticated(self):
        """Test that unauthenticated requests are rejected"""
        target_item = self.test_items[0]
        
        response = self.client.get(self.get_detail_url(target_item.id))
        
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class CreateItemAPITest(ItemAPITest):
    """Test POST /api/items/create/ endpoint"""
    
    def test_create_item_success(self):
        """Test creating a new item successfully"""
        self.authenticate_user(self.test_user)
        
        item_data = {
            'name': 'New API Test Laptop',
            'description': 'Created via API test',
            'price': '1599.99',
            'quantity': 1,
            'serial_number': 'API001',
            'category': 'LAPTOP',
            'brand': 'TestBrand',
            'supplier': 'TestSupplier',
            'model': 'TestModel',
            'location': 'Test Office',
            'status': 'AVAILABLE',
            'warranty': 24,
            'warranty_status': 'ACTIVE',
            'purchase_date': str(date.today())
        }
        
        response = self.client.post(
            self.create_url, 
            data=json.dumps(item_data),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
        data = response.json()
        self.assertEqual(data['name'], item_data['name'])
        self.assertEqual(data['serial_number'], item_data['serial_number'])
        self.assertEqual(float(data['price']), float(item_data['price']))
        
        # Verify item was actually created in database
        self.assertTrue(Items.objects.filter(serial_number='API001').exists())

    def test_create_item_minimal_data(self):
        """Test creating item with only required fields"""
        self.authenticate_user(self.test_user)
        
        minimal_data = {
            'name': 'Minimal Item',
            'price': '99.99',
            'quantity': 1,
            'serial_number': 'MIN001',
            'category': 'OTHER',
            'purchase_date': str(date.today())
        }
        
        response = self.client.post(
            self.create_url,
            data=json.dumps(minimal_data),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
        data = response.json()
        self.assertEqual(data['name'], minimal_data['name'])
        self.assertEqual(data['status'], 'AVAILABLE')  # Default value

    def test_create_item_validation_errors(self):
        """Test validation errors for invalid data"""
        self.authenticate_user(self.test_user)
        
        invalid_data = {
            'name': '',  # Empty name
            'price': '-100',  # Negative price
            'quantity': 0,  # Zero quantity
            'serial_number': '',  # Empty serial number
            'category': 'INVALID_CATEGORY',  # Invalid category
            'purchase_date': 'invalid-date'  # Invalid date
        }
        
        response = self.client.post(
            self.create_url,
            data=json.dumps(invalid_data),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        
        data = response.json()
        self.assertIn('error', data)
        self.assertIn('detail', data)

    def test_create_item_duplicate_serial_number(self):
        """Test creating item with duplicate serial number fails"""
        self.authenticate_user(self.test_user)
        existing_item = self.test_items[0]
        
        duplicate_data = {
            'name': 'Duplicate Serial Item',
            'price': '999.99',
            'quantity': 1,
            'serial_number': existing_item.serial_number,  # Duplicate
            'category': 'LAPTOP',
            'purchase_date': str(date.today())
        }
        
        response = self.client.post(
            self.create_url,
            data=json.dumps(duplicate_data),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        
        data = response.json()
        self.assertIn('already exists', str(data).lower())

    def test_create_item_unauthenticated(self):
        """Test that unauthenticated users cannot create items"""
        item_data = {
            'name': 'Unauthorized Item',
            'price': '999.99',
            'quantity': 1,
            'serial_number': 'UNAUTH001',
            'category': 'LAPTOP',
            'purchase_date': str(date.today())
        }
        
        response = self.client.post(
            self.create_url,
            data=json.dumps(item_data),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class UpdateItemAPITest(ItemAPITest):
    """Test PUT/PATCH /api/items/{id}/update/ endpoint"""
    
    def test_update_item_success(self):
        """Test updating an item successfully"""
        self.authenticate_user(self.test_user)
        target_item = self.test_items[0]
        
        update_data = {
            'name': 'Updated Item Name',
            'price': '1299.99',
            'warranty': 36
        }
        
        response = self.client.put(
            self.get_update_url(target_item.id),
            data=json.dumps(update_data),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        data = response.json()
        self.assertEqual(data['name'], update_data['name'])
        self.assertEqual(float(data['price']), float(update_data['price']))
        self.assertEqual(data['warranty'], update_data['warranty'])
        
        # Verify changes in database
        target_item.refresh_from_db()
        self.assertEqual(target_item.name, update_data['name'])

    def test_update_item_partial_patch(self):
        """Test partial update using PATCH"""
        self.authenticate_user(self.test_user)
        target_item = self.test_items[0]
        original_price = target_item.price
        
        update_data = {'name': 'Only Name Updated'}
        
        response = self.client.patch(
            self.get_update_url(target_item.id),
            data=json.dumps(update_data),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        data = response.json()
        self.assertEqual(data['name'], update_data['name'])
        self.assertEqual(float(data['price']), float(original_price))  # Unchanged

    def test_update_item_not_found(self):
        """Test updating non-existent item returns 404"""
        self.authenticate_user(self.test_user)
        
        update_data = {'name': 'New Name'}
        
        response = self.client.put(
            self.get_update_url(99999),
            data=json.dumps(update_data),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_update_item_duplicate_serial_number(self):
        """Test updating to duplicate serial number fails"""
        self.authenticate_user(self.test_user)
        item1 = self.test_items[0]
        item2 = self.test_items[1]
        
        update_data = {'serial_number': item2.serial_number}
        
        response = self.client.put(
            self.get_update_url(item1.id),
            data=json.dumps(update_data),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_update_item_validation_errors(self):
        """Test validation errors during update"""
        self.authenticate_user(self.test_user)
        target_item = self.test_items[0]
        
        invalid_data = {
            'price': '-500',  # Negative price
            'quantity': -1,   # Negative quantity
        }
        
        response = self.client.put(
            self.get_update_url(target_item.id),
            data=json.dumps(invalid_data),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_update_item_unauthenticated(self):
        """Test that unauthenticated users cannot update items"""
        target_item = self.test_items[0]
        update_data = {'name': 'Unauthorized Update'}
        
        response = self.client.put(
            self.get_update_url(target_item.id),
            data=json.dumps(update_data),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class DeleteItemAPITest(ItemAPITest):
    """Test DELETE /api/items/{id}/delete/ endpoint"""
    
    def test_delete_item_success(self):
        """Test soft deleting an item successfully"""
        self.authenticate_user(self.test_user)
        target_item = self.test_items[0]
        
        response = self.client.delete(self.get_delete_url(target_item.id))
        
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        
        # Verify item is soft deleted
        target_item.refresh_from_db()
        self.assertTrue(target_item.is_deleted)
        
        # Verify item still exists in database
        self.assertTrue(Items.objects.filter(id=target_item.id).exists())

    def test_delete_item_not_found(self):
        """Test deleting non-existent item returns 404"""
        self.authenticate_user(self.test_user)
        
        response = self.client.delete(self.get_delete_url(99999))
        
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_delete_already_deleted_item(self):
        """Test deleting already soft-deleted item returns 404"""
        self.authenticate_user(self.test_user)
        target_item = self.test_items[0]
        target_item.soft_delete()
        
        response = self.client.delete(self.get_delete_url(target_item.id))
        
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_delete_item_unauthenticated(self):
        """Test that unauthenticated users cannot delete items"""
        target_item = self.test_items[0]
        
        response = self.client.delete(self.get_delete_url(target_item.id))
        
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class ItemAPIContentTypeTest(ItemAPITest):
    """Test different content types and edge cases"""
    
    def test_create_item_form_data(self):
        """Test creating item with form data instead of JSON"""
        self.authenticate_user(self.test_user)
        
        item_data = {
            'name': 'Form Data Item',
            'price': '999.99',
            'quantity': 1,
            'serial_number': 'FORM001',
            'category': 'LAPTOP',
            'purchase_date': str(date.today())
        }
        
        response = self.client.post(self.create_url, data=item_data)
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_invalid_json_format(self):
        """Test invalid JSON format handling"""
        self.authenticate_user(self.test_user)
        
        invalid_json = '{"name": "Invalid JSON", "price": }'  # Invalid JSON
        
        response = self.client.post(
            self.create_url,
            data=invalid_json,
            content_type='application/json'
        )
        
        # Should handle JSON parsing error gracefully
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_missing_content_type(self):
        """Test requests without content type"""
        self.authenticate_user(self.test_user)
        
        item_data = {
            'name': 'No Content Type',
            'price': '999.99',
            'quantity': 1,
            'serial_number': 'NOCT001',
            'category': 'LAPTOP',
            'purchase_date': str(date.today())
        }
        
        response = self.client.post(self.create_url, data=item_data)
        
        # Should still work with form data
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)


class ItemAPIResponseFormatTest(ItemAPITest):
    """Test API response formats and structure"""
    
    def test_list_response_format(self):
        """Test that list responses have correct format"""
        self.authenticate_user(self.test_user)
        
        response = self.client.get(self.list_url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response['Content-Type'], 'application/json')
        
        data = response.json()
        
        # Check response structure
        self.assertIsInstance(data, dict)
        self.assertIn('count', data)
        self.assertIn('items', data)
        self.assertIsInstance(data['count'], int)
        self.assertIsInstance(data['items'], list)

    def test_error_response_format(self):
        """Test that error responses have correct format"""
        self.authenticate_user(self.test_user)
        
        response = self.client.get(self.get_detail_url(99999))
        
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(response['Content-Type'], 'application/json')
        
        data = response.json()
        
        # Check error response structure
        self.assertIsInstance(data, dict)
        self.assertIn('error', data)
        self.assertIsInstance(data['error'], str)

    def test_datetime_serialization(self):
        """Test that datetime fields are properly serialized"""
        self.authenticate_user(self.test_user)
        target_item = self.test_items[0]
        
        response = self.client.get(self.get_detail_url(target_item.id))
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        data = response.json()
        
        # Check datetime fields are strings in ISO format
        self.assertIsInstance(data['created_at'], str)
        self.assertIsInstance(data['updated_at'], str)
        self.assertIn('T', data['created_at'])  # ISO format indicator