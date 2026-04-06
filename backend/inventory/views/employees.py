"""
Employee API Views

This module provides API endpoints for employee data
fetched from Slack integration. Used primarily for
assignment dropdowns and user selection.
"""

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.authentication import SessionAuthentication
from rest_framework.response import Response
from django.db.models import Q

from ..models.employees import Employee
from ..services.slack import SlackService, SlackAPIError


class CsrfExemptSessionAuthentication(SessionAuthentication):
    """Session authentication without CSRF enforcement for API endpoints"""
    def enforce_csrf(self, request):
        return  # Skip CSRF check


@api_view(['GET'])
@permission_classes([IsAuthenticated])
@authentication_classes([CsrfExemptSessionAuthentication])
def list_employees(request):
    """
    List employees for assignment dropdowns.
    
    Query Parameters:
    - search: Search by name, username, or email
    - active_only: Filter to active employees only (default: true)
    - department: Filter by department
    - limit: Limit number of results (default: 50)
    
    Returns:
    - List of employees with basic information
    """
    try:
        # Get query parameters
        search = request.GET.get('search', '').strip()
        active_only = request.GET.get('active_only', 'true').lower() == 'true'
        department = request.GET.get('department', '').strip()
        limit = int(request.GET.get('limit', 50))
        
        # Build queryset
        queryset = Employee.objects.all()
        
        # Debug logging
        total_count = queryset.count()
        print(f"🔍 Total employees in DB: {total_count}")
        
        # Filter by active status
        if active_only:
            queryset = queryset.filter(is_active=True, is_bot=False)
            print(f"🔍 After active filter: {queryset.count()}")
        
        # Search filter
        if search:
            queryset = queryset.filter(
                Q(real_name__icontains=search) |
                Q(display_name__icontains=search) |
                Q(username__icontains=search) |
                Q(email__icontains=search) |
                Q(first_name__icontains=search) |
                Q(last_name__icontains=search)
            )
            print(f"🔍 After search filter '{search}': {queryset.count()}")
        
        # Department filter
        if department:
            queryset = queryset.filter(department__icontains=department)
            print(f"🔍 After department filter '{department}': {queryset.count()}")
        
        # Order and limit - convert to list to evaluate
        queryset_list = list(queryset.order_by('real_name', 'username')[:limit])
        print(f"🔍 Final queryset (limit {limit}): {len(queryset_list)}")
        
        # Build response
        employees_data = []
        for employee in queryset_list:
            try:
                # Get full_name safely
                try:
                    full_name = employee.full_name
                except Exception as fn_error:
                    print(f"⚠️ Error getting full_name for {employee.id}: {fn_error}")
                    full_name = employee.real_name or employee.display_name or employee.username
                
                employees_data.append({
                    'id': employee.id,
                    'slack_user_id': employee.slack_user_id,
                    'username': employee.username,
                    'display_name': employee.display_name,
                    'real_name': employee.real_name,
                        'full_name': full_name,
                    'email': employee.email,
                        'title': employee.title or '',
                        'department': employee.department or '',
                        'avatar_url': employee.avatar_url or '',
                    'is_active': employee.is_active,
                        'slack_mention': f"<@{employee.slack_user_id}>",
                    })
                print(f"✅ Serialized employee: {full_name}")
            except Exception as e:
                print(f"❌ Error serializing employee {employee.id}: {e}")
                import traceback
                traceback.print_exc()
                continue
        
        print(f"🔍 Total employees in response: {len(employees_data)}")
        
        return Response({
            'count': len(employees_data),
            'employees': employees_data
        }, status=status.HTTP_200_OK)
        
    except ValueError as e:
        return Response({
            'error': 'Invalid parameters',
            'detail': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)
        
    except Exception as e:
        return Response({
            'error': 'Failed to fetch employees',
            'detail': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
@authentication_classes([CsrfExemptSessionAuthentication])
def get_employee(request, employee_id):
    """
    Get detailed employee information.
    
    Parameters:
    - employee_id: Employee ID or Slack user ID
    
    Returns:
    - Detailed employee information
    """
    try:
        # Try to find by ID first, then by Slack user ID
        try:
            if employee_id.startswith('U'):  # Slack user ID format
                employee = Employee.objects.get(slack_user_id=employee_id)
            else:
                employee = Employee.objects.get(id=int(employee_id))
        except (Employee.DoesNotExist, ValueError):
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
        # Build detailed response
        employee_data = {
            'id': employee.id,
            'slack_user_id': employee.slack_user_id,
            'slack_team_id': employee.slack_team_id,
            'username': employee.username,
            'display_name': employee.display_name,
            'real_name': employee.real_name,
            'full_name': employee.full_name,
            'first_name': employee.first_name,
            'last_name': employee.last_name,
            'email': employee.email,
            'phone': employee.phone,
            'title': employee.title,
            'department': employee.department,
            'avatar_url': employee.avatar_url,
            'status_text': employee.status_text,
            'status_emoji': employee.status_emoji,
            'is_active': employee.is_active,
            'is_bot': employee.is_bot,
            'is_admin': employee.is_admin,
            'is_owner': employee.is_owner,
            'timezone': employee.timezone,
            'locale': employee.locale,
            'last_sync': employee.last_sync,
            'slack_updated': employee.slack_updated,
            'slack_mention': employee.slack_mention,
            'profile_url': employee.profile_url,
            'created_at': employee.created_at,
            'updated_at': employee.updated_at,
        }
        
        return Response(employee_data, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'error': 'Failed to fetch employee',
            'detail': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@authentication_classes([CsrfExemptSessionAuthentication])
def sync_employees(request):
    """
    Trigger sync of employees from Slack.
    
    Body Parameters:
    - force_update: Whether to update existing employees (default: false)
    - user_id: Specific Slack user ID to sync (optional)
    
    Returns:
    - Sync statistics or employee data
    """
    try:
        force_update = request.data.get('force_update', False)
        user_id = request.data.get('user_id')
        
        slack_service = SlackService()
        
        if user_id:
            # Sync specific user
            employee = slack_service.sync_employee(user_id)
            
            return Response({
                'message': 'Employee synced successfully',
                'employee': {
                    'id': employee.id,
                    'full_name': employee.full_name,
                    'username': employee.username,
                    'email': employee.email,
                    'slack_user_id': employee.slack_user_id,
                }
            }, status=status.HTTP_200_OK)
        else:
            # Sync all employees
            stats = slack_service.sync_employees(force_update=force_update)
            
            return Response({
                'message': 'Employees synced successfully',
                'statistics': stats
            }, status=status.HTTP_200_OK)
        
    except SlackAPIError as e:
        return Response({
            'error': 'Slack API error',
            'detail': str(e)
        }, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        
    except Exception as e:
        return Response({
            'error': 'Sync failed',
            'detail': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
@authentication_classes([CsrfExemptSessionAuthentication])
def get_departments(request):
    """
    Get list of departments from employee data.
    
    Returns:
    - List of unique departments
    """
    try:
        departments = Employee.objects.filter(
            is_active=True,
            department__isnull=False
        ).exclude(
            department=''
        ).values_list('department', flat=True).distinct().order_by('department')
        
        return Response({
            'departments': list(departments)
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'error': 'Failed to fetch departments',
            'detail': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
