"""
Slack API Integration Service

This service handles communication with Slack API to fetch
employee data and synchronize it with the local database.

Features:
- Fetch user lists from Slack workspace
- Get detailed user profiles
- Sync employee data to local database
- Handle rate limiting and errors
- Support for pagination
"""

import requests
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime
from django.conf import settings
from django.db import transaction
from django.contrib.auth.models import User

from ..models.employees import Employee

logger = logging.getLogger(__name__)


class SlackAPIError(Exception):
    """Custom exception for Slack API errors"""
    pass


class SlackService:
    """
    Service for interacting with Slack API.
    
    This service provides methods to fetch employee data
    from Slack workspace and sync it with local database.
    """
    
    def __init__(self, token: Optional[str] = None):
        """
        Initialize Slack service.
        
        Args:
            token: Slack bot token (optional, uses settings if not provided)
        """
        self.token = token or getattr(settings, 'SLACK_BOT_TOKEN', None)
        if not self.token:
            raise SlackAPIError("Slack bot token not configured")
        
        self.base_url = "https://slack.com/api"
        self.headers = {
            'Authorization': f'Bearer {self.token}',
            'Content-Type': 'application/json'
        }
        
        # Get or create system user for Slack operations
        self.system_user = self._get_system_user()
    
    def _get_system_user(self) -> User:
        """Get or create system user for Slack operations"""
        user, created = User.objects.get_or_create(
            username='slack_system',
            defaults={
                'email': 'slack@system.local',
                'first_name': 'Slack',
                'last_name': 'System',
                'is_active': True,
            }
        )
        return user
    
    def _make_request(self, endpoint: str, params: Dict[str, Any] = None) -> Dict[str, Any]:
        """
        Make authenticated request to Slack API.
        
        Args:
            endpoint: API endpoint (e.g., 'users.list')
            params: Query parameters
            
        Returns:
            API response data
            
        Raises:
            SlackAPIError: If API request fails
        """
        url = f"{self.base_url}/{endpoint}"
        
        try:
            response = requests.get(url, headers=self.headers, params=params or {})
            response.raise_for_status()
            
            data = response.json()
            
            if not data.get('ok'):
                error = data.get('error', 'Unknown error')
                raise SlackAPIError(f"Slack API error: {error}")
            
            return data
            
        except requests.RequestException as e:
            logger.error(f"Slack API request failed: {e}")
            raise SlackAPIError(f"Request failed: {e}")
    
    def get_users(self, limit: int = 200, cursor: Optional[str] = None) -> Dict[str, Any]:
        """
        Get list of users from Slack workspace.
        
        Args:
            limit: Number of users to fetch (max 200)
            cursor: Pagination cursor
            
        Returns:
            Users data with pagination info
        """
        params = {
            'limit': min(limit, 200),  # Slack API limit
            'include_locale': True,
        }
        
        if cursor:
            params['cursor'] = cursor
        
        logger.info(f"Fetching users from Slack (limit: {limit}, cursor: {cursor})")
        return self._make_request('users.list', params)
    
    def get_user(self, user_id: str) -> Dict[str, Any]:
        """
        Get detailed information for a specific user.
        
        Args:
            user_id: Slack user ID
            
        Returns:
            User data
        """
        params = {
            'user': user_id,
            'include_locale': True,
        }
        
        logger.info(f"Fetching user details for {user_id}")
        return self._make_request('users.info', params)
    
    def get_all_users(self) -> List[Dict[str, Any]]:
        """
        Get all users from Slack workspace using pagination.
        
        Returns:
            List of all user data
        """
        all_users = []
        cursor = None
        
        while True:
            response = self.get_users(cursor=cursor)
            users = response.get('members', [])
            all_users.extend(users)
            
            # Check for pagination
            response_metadata = response.get('response_metadata', {})
            cursor = response_metadata.get('next_cursor')
            
            logger.info(f"Fetched {len(users)} users, total: {len(all_users)}")
            
            if not cursor:
                break
        
        logger.info(f"Fetched total of {len(all_users)} users from Slack")
        return all_users
    
    def sync_employees(self, force_update: bool = False) -> Dict[str, int]:
        """
        Sync all employees from Slack to local database.
        
        Args:
            force_update: Whether to update existing employees
            
        Returns:
            Dictionary with sync statistics
        """
        stats = {
            'fetched': 0,
            'created': 0,
            'updated': 0,
            'skipped': 0,
            'errors': 0
        }
        
        try:
            # Get all users from Slack
            slack_users = self.get_all_users()
            stats['fetched'] = len(slack_users)
            
            with transaction.atomic():
                for user_data in slack_users:
                    try:
                        # Skip bots and deleted users unless specifically requested
                        if user_data.get('is_bot') and not force_update:
                            stats['skipped'] += 1
                            continue
                        
                        slack_user_id = user_data.get('id')
                        if not slack_user_id:
                            stats['errors'] += 1
                            continue
                        
                        # Get or create employee
                        employee, created = Employee.objects.get_or_create(
                            slack_user_id=slack_user_id,
                            defaults={
                                'slack_team_id': user_data.get('team_id', ''),
                                'created_by': self.system_user,
                                'updated_by': self.system_user,
                            }
                        )
                        
                        if created:
                            stats['created'] += 1
                            logger.info(f"Created new employee: {slack_user_id}")
                        elif force_update or not employee.last_sync:
                            stats['updated'] += 1
                            logger.info(f"Updated employee: {slack_user_id}")
                        else:
                            stats['skipped'] += 1
                            continue
                        
                        # Update employee data from Slack
                        employee.update_from_slack(user_data, updated_by=self.system_user)
                        
                    except Exception as e:
                        logger.error(f"Error syncing user {user_data.get('id', 'unknown')}: {e}")
                        stats['errors'] += 1
            
            logger.info(f"Slack sync completed: {stats}")
            return stats
            
        except Exception as e:
            logger.error(f"Slack sync failed: {e}")
            raise SlackAPIError(f"Sync failed: {e}")
    
    def sync_employee(self, slack_user_id: str) -> Employee:
        """
        Sync a specific employee from Slack.
        
        Args:
            slack_user_id: Slack user ID to sync
            
        Returns:
            Updated Employee instance
        """
        try:
            # Get user data from Slack
            response = self.get_user(slack_user_id)
            user_data = response.get('user')
            
            if not user_data:
                raise SlackAPIError(f"User {slack_user_id} not found in Slack")
            
            # Get or create employee
            employee, created = Employee.objects.get_or_create(
                slack_user_id=slack_user_id,
                defaults={
                    'slack_team_id': user_data.get('team_id', ''),
                    'created_by': self.system_user,
                    'updated_by': self.system_user,
                }
            )
            
            # Update employee data
            employee.update_from_slack(user_data, updated_by=self.system_user)
            
            action = "Created" if created else "Updated"
            logger.info(f"{action} employee: {employee.full_name} ({slack_user_id})")
            
            return employee
            
        except Exception as e:
            logger.error(f"Error syncing employee {slack_user_id}: {e}")
            raise SlackAPIError(f"Failed to sync employee: {e}")
    
    def test_connection(self) -> Dict[str, Any]:
        """
        Test Slack API connection and return workspace info.
        
        Returns:
            Workspace information
        """
        try:
            response = self._make_request('auth.test')
            
            workspace_info = {
                'team': response.get('team'),
                'team_id': response.get('team_id'),
                'user': response.get('user'),
                'user_id': response.get('user_id'),
                'bot_id': response.get('bot_id'),
                'url': response.get('url'),
            }
            
            logger.info(f"Slack connection successful: {workspace_info['team']}")
            return workspace_info
            
        except Exception as e:
            logger.error(f"Slack connection test failed: {e}")
            raise SlackAPIError(f"Connection test failed: {e}")


# Convenience functions
def get_slack_service() -> SlackService:
    """Get configured Slack service instance"""
    return SlackService()


def sync_all_employees(force_update: bool = False) -> Dict[str, int]:
    """Sync all employees from Slack"""
    service = get_slack_service()
    return service.sync_employees(force_update=force_update)


def sync_employee_by_id(slack_user_id: str) -> Employee:
    """Sync specific employee by Slack user ID"""
    service = get_slack_service()
    return service.sync_employee(slack_user_id)
