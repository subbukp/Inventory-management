"""
Service layer for ItemAssignment operations.
Handles business logic for item assignments and returns.
"""

from typing import List, Optional
from django.contrib.auth.models import User
from django.db import transaction
from django.utils import timezone
from datetime import date

from ..models.assignments import ItemAssignment
from ..models.items import Items
from ..models.employees import Employee
from ..schemas.assignments import (
    AssignmentCreateSchema, 
    AssignmentReturnSchema,
    AssignmentResponseSchema,
    AssignmentListResponseSchema,
    UserAssignmentsResponseSchema
)


class AssignmentService:
    """Service for assignment operations"""

    @staticmethod
    def assign_item(assignment_data: AssignmentCreateSchema, assigned_by: User) -> AssignmentResponseSchema:
        """Assign an item to an employee"""
        
        with transaction.atomic():
            # Get item
            item = Items.objects.get(id=assignment_data.item_id)
            
            # Get employee and create/get corresponding Django user
            employee = Employee.objects.get(id=assignment_data.assigned_to_id)
            
            # Create or get Django user for this employee
            assigned_to, created = User.objects.get_or_create(
                username=employee.username,
                defaults={
                    'email': employee.email,
                    'first_name': employee.first_name,
                    'last_name': employee.last_name,
                    'is_active': employee.is_active,
                }
            )
            
            if created:
                print(f"✅ Created Django user for employee: {employee.full_name}")
            
            # Create assignment using model method
            assignment = ItemAssignment.assign_item(
                item=item,
                assigned_to=assigned_to,
                assigned_by=assigned_by,
                expected_return_date=assignment_data.expected_return_date,
                notes=assignment_data.assignment_notes
            )
            
            return AssignmentService._convert_to_response(assignment)

    @staticmethod
    def return_item(assignment_id: int, return_data: AssignmentReturnSchema, returned_by: User) -> AssignmentResponseSchema:
        """Return an assigned item"""
        
        with transaction.atomic():
            assignment = ItemAssignment.objects.get(id=assignment_id)
            
            # Return item using model method
            assignment = ItemAssignment.return_item(
                assignment=assignment,
                returned_by=returned_by,
                condition=return_data.condition_when_returned,
                notes=return_data.return_notes
            )
            
            return AssignmentService._convert_to_response(assignment)

    @staticmethod
    def get_active_assignments() -> AssignmentListResponseSchema:
        """Get all active assignments"""
        
        assignments = ItemAssignment.objects.filter(
            status='ACTIVE'
        ).select_related('item', 'assigned_to', 'assigned_by')
        
        assignment_data = [
            AssignmentService._convert_to_response(assignment)
            for assignment in assignments
        ]
        
        return AssignmentListResponseSchema(
            count=len(assignment_data),
            assignments=assignment_data
        )

    @staticmethod
    def get_user_assignments(user_id: int) -> UserAssignmentsResponseSchema:
        """Get all assignments for a specific user"""
        
        user = User.objects.get(id=user_id)
        
        # Active assignments
        active_assignments = ItemAssignment.objects.filter(
            assigned_to=user,
            status='ACTIVE'
        ).select_related('item', 'assigned_by')
        
        # Assignment history
        history = ItemAssignment.objects.filter(
            assigned_to=user
        ).exclude(status='ACTIVE').select_related('item', 'assigned_by')[:10]
        
        return UserAssignmentsResponseSchema(
            user_id=user.id,
            username=user.username,
            full_name=user.get_full_name() or user.username,
            active_assignments=[
                AssignmentService._convert_to_response(assignment)
                for assignment in active_assignments
            ],
            assignment_history=[
                AssignmentService._convert_to_response(assignment)
                for assignment in history
            ]
        )

    @staticmethod
    def get_item_assignment_history(item_id: int) -> List[AssignmentResponseSchema]:
        """Get assignment history for a specific item"""
        
        assignments = ItemAssignment.objects.filter(
            item_id=item_id
        ).select_related('assigned_to', 'assigned_by').order_by('-assignment_date')
        
        return [
            AssignmentService._convert_to_response(assignment)
            for assignment in assignments
        ]

    @staticmethod
    def _convert_to_response(assignment: ItemAssignment) -> AssignmentResponseSchema:
        """Convert assignment model to response schema"""
        
        assignment_dict = {
            'id': assignment.id,
            'item_id': assignment.item.id,
            'item_name': assignment.item.name,
            'item_serial_number': assignment.item.serial_number,
            'item_category': assignment.item.category,
            'assigned_to_id': assignment.assigned_to.id,
            'assigned_to_username': assignment.assigned_to.username,
            'assigned_to_full_name': assignment.assigned_to.get_full_name() or assignment.assigned_to.username,
            'assigned_by_id': assignment.assigned_by.id,
            'assigned_by_username': assignment.assigned_by.username,
            'assignment_date': assignment.assignment_date,
            'expected_return_date': assignment.expected_return_date,
            'actual_return_date': assignment.actual_return_date,
            'status': assignment.status,
            'assignment_notes': assignment.assignment_notes,
            'return_notes': assignment.return_notes,
            'condition_when_assigned': assignment.condition_when_assigned,
            'condition_when_returned': assignment.condition_when_returned,
        }
        
        return AssignmentResponseSchema(**assignment_dict)