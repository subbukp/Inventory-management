"""
Pydantic schemas for ItemAssignment model validation and serialization.
"""

from datetime import datetime, date
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict, computed_field


class AssignmentCreateSchema(BaseModel):
    """Schema for creating new assignments"""
    
    item_id: int = Field(..., description="ID of item to assign")
    assigned_to_id: int = Field(..., description="ID of employee to assign to (Employee model)")
    expected_return_date: Optional[date] = Field(None, description="Expected return date")
    assignment_notes: Optional[str] = Field(None, description="Assignment notes")
    condition_when_assigned: str = Field(default="Good", description="Item condition when assigned")


class AssignmentReturnSchema(BaseModel):
    """Schema for returning assignments"""
    
    condition_when_returned: str = Field(default="Good", description="Item condition when returned")
    return_notes: Optional[str] = Field(None, description="Return notes")


class AssignmentResponseSchema(BaseModel):
    """Response schema for assignment data"""
    
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    item_id: int
    item_name: str
    item_serial_number: str
    item_category: str
    assigned_to_id: int
    assigned_to_username: str
    assigned_to_full_name: str
    assigned_by_id: int
    assigned_by_username: str
    assignment_date: datetime
    expected_return_date: Optional[date] = None
    actual_return_date: Optional[datetime] = None
    status: str
    assignment_notes: Optional[str] = None
    return_notes: Optional[str] = None
    condition_when_assigned: str
    condition_when_returned: Optional[str] = None
    
    # ✅ Remove is_overdue and days_assigned from the schema
    # These will be computed on the frontend or in the service layer


class AssignmentListResponseSchema(BaseModel):
    """Response schema for assignment lists"""
    
    count: int
    assignments: list[AssignmentResponseSchema]


class UserAssignmentsResponseSchema(BaseModel):
    """Response schema for user's assignments"""
    
    user_id: int
    username: str
    full_name: str
    active_assignments: list[AssignmentResponseSchema]
    assignment_history: list[AssignmentResponseSchema]