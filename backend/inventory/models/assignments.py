"""
Assignment model to track which user has which item.
Essential for asset management and accountability.
"""

from django.db import models
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from .base import BaseModel
from .items import Items


class ItemAssignment(BaseModel):
    """
    Model to track item assignments to users.
    Handles who has what item and when.
    """
    
    # What item is assigned
    item = models.ForeignKey(
        Items,
        on_delete=models.PROTECT,
        related_name='assignments'
    )
    
    # Who it's assigned to
    assigned_to = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name='assigned_items'
    )
    
    # Who made the assignment
    assigned_by = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name='assignments_made'
    )
    
    # Assignment details
    assignment_date = models.DateTimeField(auto_now_add=True)
    expected_return_date = models.DateField(
        blank=True,
        null=True,
        help_text="When the item should be returned"
    )
    
    actual_return_date = models.DateTimeField(
        blank=True,
        null=True,
        help_text="When the item was actually returned"
    )
    
    # Assignment status
    ASSIGNMENT_STATUS_CHOICES = [
        ('ACTIVE', 'Active'),
        ('RETURNED', 'Returned'),
        ('OVERDUE', 'Overdue'),
        ('LOST', 'Lost/Missing'),
    ]
    
    status = models.CharField(
        max_length=20,
        choices=ASSIGNMENT_STATUS_CHOICES,
        default='ACTIVE'
    )
    
    # Notes and conditions
    assignment_notes = models.TextField(
        blank=True,
        null=True,
        help_text="Notes about the assignment"
    )
    
    return_notes = models.TextField(
        blank=True,
        null=True,
        help_text="Notes when item is returned"
    )
    
    # Condition tracking
    condition_when_assigned = models.CharField(
        max_length=50,
        default='Good',
        help_text="Item condition when assigned"
    )
    
    condition_when_returned = models.CharField(
        max_length=50,
        blank=True,
        null=True,
        help_text="Item condition when returned"
    )
    
    class Meta:
        verbose_name = "Item Assignment"
        verbose_name_plural = "Item Assignments"
        ordering = ['-assignment_date']
        indexes = [
            models.Index(fields=['assigned_to', 'status']),
            models.Index(fields=['item', 'status']),
            models.Index(fields=['assignment_date']),
        ]
        
        # Ensure one active assignment per item
        constraints = [
            models.UniqueConstraint(
                fields=['item'],
                condition=models.Q(status='ACTIVE'),
                name='unique_active_assignment_per_item'
            )
        ]
    
    def __str__(self):
        return f"{self.item.name} → {self.assigned_to.get_full_name() or self.assigned_to.username}"
    
    def clean(self):
        """Validate assignment rules"""
        if self.status == 'ACTIVE' and self.actual_return_date:
            raise ValidationError("Active assignments cannot have a return date")
        
        if self.status == 'RETURNED' and not self.actual_return_date:
            raise ValidationError("Returned assignments must have a return date")
    
    @property
    def is_overdue(self):
        """Check if assignment is overdue"""
        from django.utils import timezone
        return (
            self.status == 'ACTIVE' and 
            self.expected_return_date and 
            self.expected_return_date < timezone.now().date()
        )
    
    @property
    def days_assigned(self):
        """Calculate how many days item has been assigned"""
        from django.utils import timezone
        end_date = self.actual_return_date or timezone.now()
        return (end_date.date() - self.assignment_date.date()).days
    
    @classmethod
    def assign_item(cls, item, assigned_to, assigned_by, expected_return_date=None, notes=None):
        """Assign an item to a user"""
        
        # Check if item is available
        if item.status != 'AVAILABLE':
            raise ValidationError(f"Item {item.name} is not available for assignment (status: {item.status})")
        
        # Check if item is already assigned
        existing_assignment = cls.objects.filter(
            item=item,
            status='ACTIVE'
        ).first()
        
        if existing_assignment:
            raise ValidationError(f"Item {item.name} is already assigned to {existing_assignment.assigned_to}")
        
        # Create assignment
        assignment = cls.objects.create(
            item=item,
            assigned_to=assigned_to,
            assigned_by=assigned_by,
            expected_return_date=expected_return_date,
            assignment_notes=notes,
            created_by=assigned_by,
            updated_by=assigned_by
        )
        
        # Update item status
        item.status = 'IN_USE'
        item.updated_by = assigned_by
        item.save()
        
        return assignment
    
    @classmethod
    def return_item(cls, assignment, returned_by, condition=None, notes=None):
        """Return an assigned item"""
        
        from django.utils import timezone
        
        if assignment.status != 'ACTIVE':
            raise ValidationError("Only active assignments can be returned")
        
        # Update assignment
        assignment.status = 'RETURNED'
        assignment.actual_return_date = timezone.now()
        assignment.condition_when_returned = condition or 'Good'
        assignment.return_notes = notes
        assignment.updated_by = returned_by
        assignment.save()
        
        # Update item status
        assignment.item.status = 'AVAILABLE'
        assignment.item.updated_by = returned_by
        assignment.item.save()
        
        return assignment