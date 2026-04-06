"""
User Data Schemas

This file contains Pydantic v2 schemas for user-related data.
These schemas handle user profiles, permissions, and user
management operations.

Schema Categories:
- Profile schemas: User profile information
- Permission schemas: Role-based permissions
- List schemas: Multiple user responses

Purpose:
- Validate user profile updates
- Serialize user data for frontend
- Document user API structure
- Ensure permission data consistency
"""

from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, ConfigDict, field_validator
import re


class UserPermissionsSchema(BaseModel):
    """
    Schema for user permissions data.
    
    This schema defines what permissions a user has based on their role.
    Frontend uses this to show/hide features and enable/disable buttons.
    
    Frontend Use Cases:
    - Show "Add Item" button only if can_add_items is True
    - Enable assignment features only if can_assign_items is True
    - Hide admin sections if not is_admin
    """
    
    # ✅ Role information
    role: str = Field(..., description="User's role (ADMIN, USER, VIEWER)")
    
    # ✅ Specific permissions
    can_add_items: bool = Field(..., description="Can create new inventory items")
    can_edit_items: bool = Field(..., description="Can edit existing inventory items")
    can_assign_items: bool = Field(..., description="Can assign items to users")
    can_delete_items: bool = Field(..., description="Can delete inventory items")
    can_view_reports: bool = Field(..., description="Can access reports and analytics")
    can_manage_users: bool = Field(..., description="Can manage other users")
    is_admin: bool = Field(..., description="Has administrator privileges")
    
    model_config = ConfigDict(from_attributes=True)
    
    @field_validator('role')
    @classmethod
    def validate_role(cls, v):
        """Ensure role is valid"""
        allowed_roles = ['ADMIN', 'USER', 'VIEWER']
        if v not in allowed_roles:
            raise ValueError(f'Role must be one of: {", ".join(allowed_roles)}')
        return v


class UserProfileSchema(BaseModel):
    """
    Schema for complete user profile data.
    
    This schema represents all user information including
    basic Django User fields and extended profile data.
    
    Frontend Use Cases:
    - Display user information in profile page
    - Show user details in assignment forms
    - Populate user dropdowns
    - Display current user info in header
    """
    
    model_config = ConfigDict(from_attributes=True)
    
    # ✅ Basic user information
    id: int = Field(..., description="User ID")
    username: str = Field(..., min_length=1, max_length=150, description="Username")
    email: str = Field(..., description="Email address")
    first_name: str = Field(default="", max_length=150, description="First name")
    last_name: str = Field(default="", max_length=150, description="Last name")
    full_name: str = Field(..., description="Full display name")
    
    # ✅ Account status
    is_active: bool = Field(..., description="Whether account is active")
    date_joined: datetime = Field(..., description="Account creation date")
    last_login: Optional[datetime] = Field(None, description="Last login timestamp")
    
    # ✅ Extended profile information
    role: str = Field(..., description="User role")
    department: Optional[str] = Field(None, description="Department/team")
    position: Optional[str] = Field(None, description="Job title")
    employee_id: Optional[str] = Field(None, description="Employee ID")
    
    # ✅ OAuth provider information
    provider: Optional[str] = Field(None, description="OAuth provider (keycloak, azure)")
    provider_id: Optional[str] = Field(None, description="Provider user ID")
    last_sso_login: Optional[datetime] = Field(None, description="Last SSO login")
    
    # ✅ Permissions (embedded for convenience)
    permissions: UserPermissionsSchema = Field(..., description="User permissions")
    
    @field_validator('username')
    @classmethod
    def validate_username(cls, v):
        """Validate username format"""
        if not re.match(r'^[a-zA-Z0-9._-]+$', v):
            raise ValueError('Username can only contain letters, numbers, dots, hyphens, and underscores')
        return v
    
    @field_validator('email')
    @classmethod
    def validate_email(cls, v):
        """Basic email validation"""
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if v and not re.match(email_pattern, v):
            raise ValueError('Invalid email format')
        return v


class UserListResponseSchema(BaseModel):
    """
    Schema for user list responses.
    
    Used when returning multiple users (e.g., user management page,
    assignment user selection dropdown).
    
    Frontend Use Cases:
    - User management table
    - Assignment form user dropdown
    - User search results
    """
    
    count: int = Field(..., description="Total number of users")
    users: List[UserProfileSchema] = Field(..., description="List of user profiles")
    
    # ✅ Pagination support (for future)
    page: int = Field(default=1, description="Current page number")
    page_size: int = Field(default=50, description="Users per page")
    total_pages: int = Field(default=1, description="Total number of pages")
    
    model_config = ConfigDict(from_attributes=True)


class UserUpdateRequestSchema(BaseModel):
    """
    Schema for user profile update requests.
    
    Validates data when updating user profiles.
    Different fields are allowed based on user permissions.
    
    Permission Levels:
    - Self: Can update basic info (phone, preferences)
    - Admin: Can update roles, departments, permissions
    """
    
    # ✅ Basic info (users can update their own)
    first_name: Optional[str] = Field(None, max_length=150, description="First name")
    last_name: Optional[str] = Field(None, max_length=150, description="Last name")
    
    # ✅ Profile info (admins can update)
    role: Optional[str] = Field(None, description="User role (admin only)")
    department: Optional[str] = Field(None, max_length=100, description="Department")
    position: Optional[str] = Field(None, max_length=100, description="Job title")
    
    model_config = ConfigDict(
        # Strip whitespace
        str_strip_whitespace=True,
        # Validate on assignment
        validate_assignment=True,
    )
    
    @field_validator('role')
    @classmethod
    def validate_role(cls, v):
        """Validate role if provided"""
        if v:
            allowed_roles = ['ADMIN', 'USER', 'VIEWER']
            if v not in allowed_roles:
                raise ValueError(f'Role must be one of: {", ".join(allowed_roles)}')
        return v


class ProviderConfigSchema(BaseModel):
    """
    Schema for OAuth provider configuration.
    
    Validates OAuth provider settings and provides
    a consistent interface for different providers.
    
    Use Cases:
    - Validate environment variables
    - Document required configuration
    - Switch between providers easily
    """
    
    provider_name: str = Field(..., description="Provider name (keycloak, azure)")
    client_id: str = Field(..., description="OAuth client ID")
    client_secret: str = Field(..., description="OAuth client secret")
    
    # ✅ Provider-specific endpoints
    auth_url: str = Field(..., description="Authorization endpoint")
    token_url: str = Field(..., description="Token endpoint") 
    userinfo_url: str = Field(..., description="User info endpoint")
    
    # ✅ OAuth configuration
    scopes: List[str] = Field(default=['openid', 'profile', 'email'], description="OAuth scopes")
    redirect_uri: str = Field(..., description="Callback URL")
    
    model_config = ConfigDict(
        # Validate URLs
        validate_assignment=True,
    )
    
    @field_validator('provider_name')
    @classmethod
    def validate_provider(cls, v):
        """Ensure provider is supported"""
        supported_providers = ['keycloak', 'azure', 'google', 'github']
        if v.lower() not in supported_providers:
            raise ValueError(f'Provider must be one of: {", ".join(supported_providers)}')
        return v.lower()
    
    @field_validator('scopes')
    @classmethod
    def validate_scopes(cls, v):
        """Ensure required scopes are present"""
        required_scopes = ['openid', 'profile', 'email']
        for scope in required_scopes:
            if scope not in v:
                raise ValueError(f'Required scope missing: {scope}')
        return v