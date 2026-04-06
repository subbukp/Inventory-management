"""
API views for ItemAssignment operations.
Handles item assignments, returns, and tracking.
"""

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.authentication import SessionAuthentication
from rest_framework.response import Response
from pydantic import ValidationError
from django.contrib.auth.models import User

from ..services.assignments import AssignmentService
from ..schemas.assignments import AssignmentCreateSchema, AssignmentReturnSchema
from ..models.logs import AuditLog
from ..models.employees import Employee
from ..models.items import Items


class CsrfExemptSessionAuthentication(SessionAuthentication):
    """Session authentication without CSRF enforcement for API endpoints"""
    def enforce_csrf(self, request):
        return  # Skip CSRF check


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@authentication_classes([CsrfExemptSessionAuthentication])
def assign_item(request):
    """
    Assign an item to a user.
    """
    try:
        # Validate input data
        assignment_data = AssignmentCreateSchema(**request.data)
        
        # Get user who's making the assignment
        assigned_by = request.user
        
        # Create assignment
        result = AssignmentService.assign_item(assignment_data, assigned_by)
        
        # ✅ Create audit log
        AuditLog.log_action(
            user=assigned_by,
            action='ASSIGN',
            object_type='Item',
            object_id=str(assignment_data.item_id),
            object_name=result.item_name,
            description=f'Assigned item "{result.item_name}" to {result.assigned_to_username}',
            new_values={
                'assigned_to': result.assigned_to_username,
                'assignment_date': result.assignment_date.isoformat(),
                'expected_return_date': str(result.expected_return_date) if result.expected_return_date else None,
                'status': result.status
            },
            request=request
        )
        
        return Response(result.model_dump(), status=status.HTTP_201_CREATED)
        
    except ValidationError as e:
        return Response({
            "error": "Validation failed",
            "detail": e.errors()
        }, status=status.HTTP_400_BAD_REQUEST)
        
    except Employee.DoesNotExist:
        return Response({
            "error": "Employee not found",
            "detail": f"Employee with ID {assignment_data.assigned_to_id} does not exist"
        }, status=status.HTTP_404_NOT_FOUND)
        
    except Items.DoesNotExist:
        return Response({
            "error": "Item not found", 
            "detail": f"Item with ID {assignment_data.item_id} does not exist"
        }, status=status.HTTP_404_NOT_FOUND)
        
    except Exception as e:
        import traceback
        print(f"❌ Error in assign_item: {e}")
        print(f"❌ Traceback: {traceback.format_exc()}")
        return Response({
            "error": "Failed to assign item",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@authentication_classes([CsrfExemptSessionAuthentication])
def return_item(request, assignment_id):
    """
    Return an assigned item.
    """
    try:
        # Validate input data
        return_data = AssignmentReturnSchema(**request.data)
        
        # Get user who's processing the return
        returned_by = request.user
        
        # Process return
        result = AssignmentService.return_item(assignment_id, return_data, returned_by)
        
        # ✅ Create audit log
        AuditLog.log_action(
            user=returned_by,
            action='RETURN',
            object_type='Item',
            object_id=str(result.item_id),
            object_name=result.item_name,
            description=f'Returned item "{result.item_name}" from {result.assigned_to_username}',
            old_values={
                'status': 'ACTIVE',
                'assigned_to': result.assigned_to_username
            },
            new_values={
                'status': 'RETURNED',
                'return_date': result.actual_return_date.isoformat() if result.actual_return_date else None,
                'condition': result.condition_when_returned
            },
            request=request
        )
        
        return Response(result.model_dump(), status=status.HTTP_200_OK)
        
    except ValidationError as e:
        return Response({
            "error": "Validation failed",
            "detail": e.errors()
        }, status=status.HTTP_400_BAD_REQUEST)
        
    except Exception as e:
        print(f"❌ Error in return_item: {e}")
        return Response({
            "error": "Failed to return item",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
@authentication_classes([CsrfExemptSessionAuthentication])
def get_active_assignments(request):
    """
    Get all active assignments.
    """
    try:
        result = AssignmentService.get_active_assignments()
        
        # ✅ Create audit log for view
        '''AuditLog.log_action(
            user=request.user,
            action='VIEW',
            object_type='Assignment',
            object_id='all',
            description=f'Viewed active assignments list (count: {result.count})',
            request=request
        )'''
        
        return Response(result.model_dump(), status=status.HTTP_200_OK)
        
    except Exception as e:
        print(f"❌ Error in get_active_assignments: {e}")
        return Response({
            "error": "Failed to fetch assignments",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
@authentication_classes([CsrfExemptSessionAuthentication])
def get_user_assignments(request, user_id):
    """
    Get assignments for a specific user.
    """
    try:
        result = AssignmentService.get_user_assignments(user_id)
        
        return Response(result.model_dump(), status=status.HTTP_200_OK)
        
    except Exception as e:
        print(f"❌ Error in get_user_assignments: {e}")
        return Response({
            "error": "Failed to fetch user assignments",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
@authentication_classes([CsrfExemptSessionAuthentication])
def get_item_assignment_history(request, item_id):
    """
    Get assignment history for a specific item.
    """
    try:
        history = AssignmentService.get_item_assignment_history(item_id)
        
        return Response({
            "item_id": item_id,
            "history": [assignment.model_dump() for assignment in history]
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        print(f"❌ Error in get_item_assignment_history: {e}")
        return Response({
            "error": "Failed to fetch assignment history",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)