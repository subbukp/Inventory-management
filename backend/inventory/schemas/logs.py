"""
Pydantic schemas for AuditLog model validation and serialization.
These schemas define the structure for audit log API data.
"""

from datetime import datetime
from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field, ConfigDict


class AuditLogResponseSchema(BaseModel):
    """Response schema for audit log data"""
    
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    user_id: int
    user_username: str = Field(alias="user__username")
    action: str
    object_type: str
    object_id: str
    object_name: Optional[str] = None
    description: str
    old_values: Optional[Dict[str, Any]] = None
    new_values: Optional[Dict[str, Any]] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    request_url: Optional[str] = None
    additional_data: Dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime


class AuditLogListResponseSchema(BaseModel):
    """Response schema for paginated audit log list"""
    
    count: int
    logs: List[AuditLogResponseSchema]
    page: int = 1
    page_size: int = 50
    total_pages: int


class AuditLogFilterSchema(BaseModel):
    """Schema for filtering audit logs"""
    
    user_id: Optional[int] = None
    action: Optional[str] = None
    object_type: Optional[str] = None
    object_id: Optional[str] = None
    date_from: Optional[datetime] = None
    date_to: Optional[datetime] = None
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=50, ge=1, le=100)


class AuditLogCreateSchema(BaseModel):
    """Schema for creating audit logs (internal use)"""
    
    action: str
    object_type: str
    object_id: str
    object_name: Optional[str] = None
    description: str
    old_values: Optional[Dict[str, Any]] = None
    new_values: Optional[Dict[str, Any]] = None
    additional_data: Optional[Dict[str, Any]] = None