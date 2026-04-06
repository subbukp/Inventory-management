"""
Pydantic schemas for Item model validation and serialization.
These schemas define the structure and validation rules for our API data.
"""

from datetime import date, datetime
from decimal import Decimal
from typing import Optional, Union
from pydantic import BaseModel, Field, ConfigDict, field_validator
from enum import Enum


class ItemStatus(str, Enum):
    """Enum for item status choices"""
    AVAILABLE = "AVAILABLE"
    IN_USE = "IN_USE"
    MAINTENANCE = "MAINTENANCE"
    RETIRED = "RETIRED"
    DAMAGED = "DAMAGED"


class ItemCategory(str, Enum):
    """Enum for item category choices"""
    DESKTOP = "DESKTOP"
    LAPTOP = "LAPTOP"
    RPI = "RPI"
    PENDRIVE = "PENDRIVE"
    MONITOR = "MONITOR"
    OTHER = "OTHER"


class WarrantyStatus(str, Enum):
    """Enum for warranty status choices"""
    ACTIVE = "ACTIVE"
    EXPIRED = "EXPIRED"
    VOID = "VOID"
    UNKNOWN = "UNKNOWN"


class ItemBaseSchema(BaseModel):
    """
    Base schema with common fields for item creation and updates.
    This contains the fields that users can input.
    """
    name: str = Field(..., min_length=1, max_length=255, description="Item name")
    description: Optional[str] = Field(None, description="Item description")
    price: Decimal = Field(..., ge=0, decimal_places=2, description="Item price")
    quantity: int = Field(..., ge=1, description="Quantity must be at least 1")
    serial_number: str = Field(..., min_length=1, max_length=255, description="Unique serial number")
    category: ItemCategory = Field(..., description="Item category")
    brand: Optional[str] = Field(None, max_length=255, description="Brand name")
    supplier: Optional[str] = Field(None, max_length=255, description="Supplier name")
    model: Optional[str] = Field(None, max_length=255, description="Model name")
    location: Optional[str] = Field(None, max_length=255, description="Physical location")
    assigned_to_project: Optional[str] = Field(None, max_length=255, description="Project this item is assigned to")
    status: ItemStatus = Field(default=ItemStatus.AVAILABLE, description="Current status")
    warranty: Optional[int] = Field(None, ge=0, description="Warranty period in months")
    warranty_status: WarrantyStatus = Field(default=WarrantyStatus.UNKNOWN, description="Warranty status")
    purchase_date: date = Field(..., description="Purchase date")

    # ✅ Validate purchase_date cannot be in the future
    @field_validator('purchase_date', mode='before')
    @classmethod
    def validate_purchase_date(cls, v):
        if v is None:
            return v
        # Convert string to date if needed
        if isinstance(v, str):
            try:
                v = date.fromisoformat(v)
            except ValueError:
                raise ValueError(f'Invalid date format. Please use YYYY-MM-DD format.')
        if v > date.today():
            raise ValueError(f'Purchase date cannot be in the future. Today is {date.today().strftime("%Y-%m-%d")}.')
        return v

    # ✅ Validate name is not empty or just whitespace
    @field_validator('name', mode='before')
    @classmethod
    def validate_name(cls, v):
        if v is None or (isinstance(v, str) and v.strip() == ''):
            raise ValueError('Item name is required and cannot be empty.')
        return v.strip() if isinstance(v, str) else v

    # ✅ Validate serial_number is not empty or just whitespace
    @field_validator('serial_number', mode='before')
    @classmethod
    def validate_serial_number(cls, v):
        if v is None or (isinstance(v, str) and v.strip() == ''):
            raise ValueError('Serial number is required and cannot be empty.')
        return v.strip() if isinstance(v, str) else v

    # ✅ Add validators to handle empty strings
    @field_validator('warranty', mode='before')
    @classmethod
    def validate_warranty(cls, v):
        if v == "" or v is None:
            return None
        if isinstance(v, int) and v < 0:
            raise ValueError('Warranty period must be a positive number (in months).')
        return v

    @field_validator('description', 'brand', 'supplier', 'model', 'location', 'assigned_to_project', mode='before')
    @classmethod
    def validate_optional_strings(cls, v):
        if v == "":
            return None
        return v

    @field_validator('price', mode='before')
    @classmethod
    def validate_price(cls, v):
        if v is None:
            raise ValueError('Price is required.')
        try:
            price = Decimal(str(v))
            if price < 0:
                raise ValueError('Price cannot be negative.')
            return price
        except:
            raise ValueError('Invalid price format. Please enter a valid number.')

    @field_validator('quantity', mode='before')
    @classmethod
    def validate_quantity(cls, v):
        if v is None:
            raise ValueError('Quantity is required.')
        try:
            qty = int(v)
            if qty < 1:
                raise ValueError('Quantity must be at least 1.')
            if qty > 1000:
                raise ValueError('Quantity cannot exceed 1000 items at once.')
            return qty
        except ValueError as e:
            if 'Quantity' in str(e):
                raise
            raise ValueError('Invalid quantity. Please enter a whole number.')

    model_config = ConfigDict(
        # This allows the schema to work with Django models
        from_attributes=True,
        # Use enum values instead of names
        use_enum_values=True,
        # Validate on assignment
        validate_assignment=True
    )


class ItemCreateSchema(ItemBaseSchema):
    """
    Schema for creating new items.
    Inherits all fields from ItemBaseSchema.
    """
    pass


class ItemUpdateSchema(BaseModel):
    """
    Schema for updating existing items.
    All fields are optional to allow partial updates.
    """
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    price: Optional[Decimal] = Field(None, ge=0, decimal_places=2)
    quantity: Optional[int] = Field(None, ge=1)
    category: Optional[ItemCategory] = None
    brand: Optional[str] = Field(None, max_length=255)
    supplier: Optional[str] = Field(None, max_length=255)
    model: Optional[str] = Field(None, max_length=255)
    location: Optional[str] = Field(None, max_length=255)
    assigned_to_project: Optional[str] = Field(None, max_length=255)
    status: Optional[ItemStatus] = None
    warranty: Optional[int] = Field(None, ge=0)
    warranty_status: Optional[WarrantyStatus] = None
    purchase_date: Optional[date] = None

    # ✅ Validate purchase_date cannot be in the future
    @field_validator('purchase_date', mode='before')
    @classmethod
    def validate_purchase_date(cls, v):
        if v is None:
            return v
        # Convert string to date if needed
        if isinstance(v, str):
            try:
                v = date.fromisoformat(v)
            except ValueError:
                raise ValueError(f'Invalid date format. Please use YYYY-MM-DD format.')
        if v > date.today():
            raise ValueError(f'Purchase date cannot be in the future. Today is {date.today().strftime("%Y-%m-%d")}.')
        return v

    # ✅ Validate name is not just whitespace
    @field_validator('name', mode='before')
    @classmethod
    def validate_name(cls, v):
        if v is not None and isinstance(v, str) and v.strip() == '':
            raise ValueError('Item name cannot be empty.')
        return v.strip() if isinstance(v, str) else v

    # ✅ Add validators for update schema too
    @field_validator('warranty', mode='before')
    @classmethod
    def validate_warranty(cls, v):
        if v == "" or v is None:
            return None
        if isinstance(v, int) and v < 0:
            raise ValueError('Warranty period must be a positive number (in months).')
        return v

    @field_validator('description', 'brand', 'supplier', 'model', 'location', 'assigned_to_project', mode='before')
    @classmethod
    def validate_optional_strings(cls, v):
        if v == "":
            return None
        return v

    @field_validator('price', mode='before')
    @classmethod
    def validate_price(cls, v):
        if v is None:
            return v
        try:
            price = Decimal(str(v))
            if price < 0:
                raise ValueError('Price cannot be negative.')
            return price
        except:
            raise ValueError('Invalid price format. Please enter a valid number.')

    @field_validator('quantity', mode='before')
    @classmethod
    def validate_quantity(cls, v):
        if v is None:
            return v
        try:
            qty = int(v)
            if qty < 1:
                raise ValueError('Quantity must be at least 1.')
            if qty > 1000:
                raise ValueError('Quantity cannot exceed 1000 items at once.')
            return qty
        except ValueError as e:
            if 'Quantity' in str(e):
                raise
            raise ValueError('Invalid quantity. Please enter a whole number.')

    model_config = ConfigDict(
        from_attributes=True,
        use_enum_values=True,
        validate_assignment=True
    )


class ItemResponseSchema(ItemBaseSchema):
    """
    Schema for item responses.
    Includes all item data plus metadata fields.
    """
    id: int = Field(..., description="Item ID")
    added_by_id: int = Field(..., description="ID of user who added the item")
    created_at: datetime = Field(..., description="Creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")
    is_active: bool = Field(..., description="Whether item is active")
    is_deleted: bool = Field(..., description="Whether item is soft-deleted")

    model_config = ConfigDict(
        from_attributes=True,
        use_enum_values=True
    )


class ItemListResponseSchema(BaseModel):
    """
    Schema for paginated item list responses.
    """
    count: int = Field(..., description="Total number of items")
    items: list[ItemResponseSchema] = Field(..., description="List of items")

    model_config = ConfigDict(from_attributes=True)