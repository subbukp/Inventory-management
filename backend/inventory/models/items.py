from django.db import models
from django.contrib.auth.models import User
from .base import BaseModel


class Items(BaseModel):  # Inherit from BaseModel instead of models.Model
    """
    Model to represent an item in the inventory.
    """
    
    # Status choices for better data validation
    STATUS_CHOICES = [
        ('AVAILABLE', 'Available'),
        ('IN_USE', 'In Use'),
        ('MAINTENANCE', 'Under Maintenance'),
        ('RETIRED', 'Retired'),
        ('DAMAGED', 'Damaged'),
    ]
    
    CATEGORY_CHOICES = [
        ('DESKTOP', 'Desktop'),
        ('LAPTOP', 'Laptop'), 
        ('RPI', 'Raspberry Pi'),
        ('PENDRIVE', 'Pendrive'),
        ('MONITOR', 'Monitor'),
        ('OTHER', 'Other'),
    ]
    
    WARRANTY_STATUS_CHOICES = [
        ('ACTIVE', 'Active'),
        ('EXPIRED', 'Expired'),
        ('VOID', 'Void'),
        ('UNKNOWN', 'Unknown'),
    ]
    
    # Item-specific fields only (common fields are inherited from BaseModel)
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField(default=1)
    serial_number = models.CharField(max_length=255, unique=True)
    
    # Category and classification
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES)
    brand = models.CharField(max_length=255, blank=True, null=True)
    supplier = models.CharField(max_length=255, blank=True, null=True)
    model = models.CharField(max_length=255, blank=True, null=True)
    location = models.CharField(max_length=255, blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='AVAILABLE')
    
    # Project assignment
    assigned_to_project = models.CharField(max_length=255, blank=True, null=True, help_text="Project this item is assigned to")

    # Additional field specific to Items
    added_by = models.ForeignKey(User, on_delete=models.PROTECT, related_name='added_items')
    
    # Warranty fields
    warranty = models.PositiveIntegerField(blank=True, null=True, help_text="Warranty period in months")
    warranty_status = models.CharField(max_length=20, choices=WARRANTY_STATUS_CHOICES, default='UNKNOWN')
    purchase_date = models.DateField()
    
    class Meta:
        verbose_name = "Item"
        verbose_name_plural = "Items"
        ordering = ['-created_at']  # Inherited from BaseModel
    
    def __str__(self):
        return f"{self.name} ({self.serial_number})"
    
    