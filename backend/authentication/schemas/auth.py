"""
Authentication Schemas

This file contains Pydantic v2 schemas for authentication operations.
These schemas validate and serialize data for login, logout, and
authentication status endpoints.

Schema Types:
- Request schemas: Validate incoming data from frontend
- Response schemas: Structure outgoing data to frontend
- Status schemas: Check authentication state

Purpose:
- Ensure consistent API responses
- Validate frontend requests
- Document authentication API
- Type safety for authentication data
"""

from datetime import datetime
from typing import Optional, Dict, Any
from pydantic import BaseModel, Field, ConfigDict, field_validator


class AuthStatusSchema(BaseModel):
    """
    Schema for authentication status responses.
    
    Used by /auth/api/status/ endpoint to tell frontend
    if user is authenticated and what their permissions are.
    
    Frontend Use Case:
    - Check on page load if user is logged in
    - Decide whether to show login page or dashboard
    - Get user permissions for UI rendering
    """
    
    authenticated: bool = Field(..., description="Whether user is authenticated")
    
    # ✅ User info (only if authenticated)
    user: Optional[Dict[str, Any]] = Field(None, description="User information if authenticated")
    
    # ✅ Login info (only if not authenticated)
    login_url: Optional[str] = Field(None, description="Login URL if not authenticated")
    
    # ✅ Provider info
    provider: Optional[str] = Field(None, description="OAuth provider name")
    
    model_config = ConfigDict(
        # Allow extra fields for future expansion
        extra='allow',
        # Validate data types strictly
        validate_assignment=True,
    )


class LoginResponseSchema(BaseModel):
    """
    Schema for successful login responses.
    
    This schema structures the response after a successful OAuth login.
    Contains all the information frontend needs to set up user session.
    
    Used After:
    - Successful OAuth callback
    - User profile creation/update
    - Permission calculation
    """
    
    success: bool = Field(default=True, description="Login success status")
    message: str = Field(default="Login successful", description="Human-readable message")
    
    # ✅ User information
    user: Dict[str, Any] = Field(..., description="Complete user profile data")
    
    # ✅ Session information
    session_id: Optional[str] = Field(None, description="Session identifier")
    expires_at: Optional[datetime] = Field(None, description="Session expiration time")
    
    # ✅ Redirect information
    redirect_url: str = Field(default="/dashboard", description="Where to redirect user")
    
    # ✅ Provider information
    provider: str = Field(..., description="OAuth provider used")
    
    model_config = ConfigDict(from_attributes=True)


class LogoutRequestSchema(BaseModel):
    """
    Schema for logout requests from frontend.
    
    Validates logout requests and provides options for
    different types of logout (current session, all sessions).
    
    Frontend Use Case:
    - User clicks "Logout" button
    - User clicks "Logout from all devices"
    - Automatic logout on session expiry
    """
    
    logout_all: bool = Field(
        default=False, 
        description="Whether to logout from all sessions/devices"
    )
    
    redirect_url: Optional[str] = Field(
        default="/", 
        description="Where to redirect after logout"
    )
    
    model_config = ConfigDict(
        # Strict validation
        validate_assignment=True,
        # Strip whitespace from strings
        str_strip_whitespace=True,
    )
    
    @field_validator('redirect_url')
    @classmethod
    def validate_redirect_url(cls, v):
        """Ensure redirect URL is safe"""
        if v and not v.startswith('/'):
            # Only allow relative URLs for security
            raise ValueError('Redirect URL must be relative (start with /)')
        return v


class LogoutResponseSchema(BaseModel):
    """
    Schema for logout responses.
    
    Provides confirmation of logout and information
    about what was cleaned up.
    
    Frontend Use Case:
    - Confirm logout was successful
    - Show logout message to user
    - Redirect to appropriate page
    """
    
    success: bool = Field(default=True, description="Logout success status")
    message: str = Field(default="Logout successful", description="Human-readable message")
    
    # ✅ Cleanup information
    sessions_terminated: int = Field(default=1, description="Number of sessions terminated")
    
    # ✅ Redirect information
    redirect_url: str = Field(default="/", description="Where user should go next")
    
    # ✅ Provider information
    provider: Optional[str] = Field(None, description="OAuth provider user was using")
    
    model_config = ConfigDict(from_attributes=True)


class OAuthCallbackSchema(BaseModel):
    """
    Schema for OAuth callback data validation.
    
    Validates the data we receive from OAuth providers
    during the callback phase of authentication.
    
    Used by Pipeline:
    - Validate OAuth response data
    - Ensure required fields are present
    - Handle different provider response formats
    """
    
    # ✅ Standard OAuth fields
    sub: str = Field(..., description="Subject ID from OAuth provider")
    preferred_username: Optional[str] = Field(None, description="Preferred username")
    email: Optional[str] = Field(None, description="User email address")
    given_name: Optional[str] = Field(None, description="First name")
    family_name: Optional[str] = Field(None, description="Last name")
    
    # ✅ Company/organizational fields
    department: Optional[str] = Field(None, description="User's department")
    job_title: Optional[str] = Field(None, description="User's job title")
    employee_id: Optional[str] = Field(None, description="Employee ID")
    
    # ✅ Role/group information
    realm_access: Optional[Dict[str, Any]] = Field(None, description="Keycloak realm roles")
    resource_access: Optional[Dict[str, Any]] = Field(None, description="Keycloak client roles")
    groups: Optional[list] = Field(None, description="Azure AD group memberships")
    
    # ✅ Raw OAuth response (for debugging)
    raw_data: Dict[str, Any] = Field(default_factory=dict, description="Complete OAuth response")
    
    model_config = ConfigDict(
        # Allow extra fields from OAuth providers
        extra='allow',
        # Validate strictly
        validate_assignment=True,
    )
    
    @field_validator('email')
    @classmethod
    def validate_email(cls, v):
        """Basic email validation"""
        if v and '@' not in v:
            raise ValueError('Invalid email format')
        return v