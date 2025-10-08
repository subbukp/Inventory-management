"""
Factory classes for creating test data.
These help create consistent test objects with realistic data.
"""

from datetime import date, datetime, timedelta
from decimal import Decimal
from django.contrib.auth.models import User
from inventory.models import Items, UserProfile


class UserFactory:
    """Factory for creating test users"""
    
    @staticmethod
    def create_user(username="testuser", email="test@example.com", **kwargs):
        """Create a basic user"""
        defaults = {
            'password': 'testpass123',
            'first_name': 'Test',
            'last_name': 'User',
        }
        defaults.update(kwargs)
        
        return User.objects.create_user(
            username=username,
            email=email,
            **defaults
        )
    
    @staticmethod
    def create_admin(username="admin", email="admin@example.com", **kwargs):
        """Create an admin user"""
        defaults = {
            'is_staff': True,
            'is_superuser': True,
        }
        defaults.update(kwargs)
        
        return UserFactory.create_user(username, email, **defaults)


class UserProfileFactory:
    """Factory for creating test user profiles"""
    
    @staticmethod
    def create_profile(user=None, **kwargs):
        """Create a user profile"""
        if user is None:
            user = UserFactory.create_user()
        
        defaults = {
            'employee_id': 'EMP001',
            'department': 'IT',
            'position': 'Developer',
            'access_level': 'USER',
            'can_add_items': True,
            'can_assign_items': True,
        }
        defaults.update(kwargs)
        
        return UserProfile.objects.create(
            user=user,
            **defaults
        )


class ItemFactory:
    """Factory for creating test items"""
    
    @staticmethod
    def create_item(added_by=None, **kwargs):
        """Create a test item"""
        if added_by is None:
            added_by = UserFactory.create_user()
        
        defaults = {
            'name': 'Test Laptop',
            'description': 'A test laptop for testing',
            'price': Decimal('999.99'),
            'quantity': 1,
            'serial_number': 'TEST001',
            'category': 'LAPTOP',
            'brand': 'TestBrand',
            'supplier': 'TestSupplier',
            'model': 'TestModel',
            'location': 'Office A',
            'status': 'AVAILABLE',
            'warranty': 24,
            'warranty_status': 'ACTIVE',
            'purchase_date': date.today() - timedelta(days=30),
            'created_by': added_by,
            'updated_by': added_by,
        }
        defaults.update(kwargs)
        
        return Items.objects.create(**defaults)
    
    @staticmethod
    def create_multiple_items(count=3, added_by=None, **kwargs):
        """Create multiple test items"""
        items = []
        for i in range(count):
            item_kwargs = kwargs.copy()
            item_kwargs.update({
                'name': f'Test Item {i+1}',
                'serial_number': f'TEST{i+1:03d}',
            })
            items.append(ItemFactory.create_item(added_by=added_by, **item_kwargs))
        return items


class TestDataFactory:
    """Helper factory for creating complete test scenarios"""
    
    @staticmethod
    def create_basic_scenario():
        """Create a basic test scenario with user and items"""
        user = UserFactory.create_user()
        profile = UserProfileFactory.create_profile(user=user)
        items = ItemFactory.create_multiple_items(added_by=user)
        
        return {
            'user': user,
            'profile': profile,
            'items': items,
        }
    
    @staticmethod
    def create_admin_scenario():
        """Create an admin scenario"""
        admin = UserFactory.create_admin()
        profile = UserProfileFactory.create_profile(
            user=admin, 
            access_level='ADMIN'
        )
        items = ItemFactory.create_multiple_items(added_by=admin)
        
        return {
            'admin': admin,
            'profile': profile,
            'items': items,
        }