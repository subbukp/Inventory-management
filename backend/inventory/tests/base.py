"""
Base test classes and utilities for inventory tests.
"""

from django.test import TestCase, TransactionTestCase
from django.contrib.auth.models import User
from rest_framework.test import APITestCase, APIClient
from rest_framework import status
from django.db import transaction


class BaseTestCase(TestCase):
    """
    Base test case with common setup for all tests.
    """
    
    def setUp(self):
        """Set up test data"""
        self.user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123',
            first_name='Test',
            last_name='User'
        )
        
        self.admin_user = User.objects.create_user(
            username='admin',
            email='admin@example.com',
            password='adminpass123',
            first_name='Admin',
            last_name='User',
            is_staff=True,
            is_superuser=True
        )

    def tearDown(self):
        """Clean up after tests"""
        User.objects.all().delete()


class BaseAPITestCase(APITestCase):
    """
    Base API test case with authentication setup.
    """
    
    def setUp(self):
        """Set up API test data"""
        self.client = APIClient()
        
        # Create test users
        self.user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123',
            first_name='Test',
            last_name='User'
        )
        
        self.admin_user = User.objects.create_user(
            username='admin',
            email='admin@example.com',
            password='adminpass123',
            first_name='Admin',
            last_name='User',
            is_staff=True,
            is_superuser=True
        )
    
    def authenticate_user(self, user=None):
        """Helper to authenticate a user"""
        if user is None:
            user = self.user
        self.client.force_authenticate(user=user)
    
    def authenticate_admin(self):
        """Helper to authenticate admin user"""
        self.client.force_authenticate(user=self.admin_user)


class DatabaseTestCase(TransactionTestCase):
    """
    Test case for database-specific tests that need transaction control.
    """
    
    def setUp(self):
        """Set up database test data"""
        self.user = User.objects.create_user(
            username='dbtest',
            email='dbtest@example.com',
            password='testpass123'
        )