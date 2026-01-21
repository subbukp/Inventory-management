"""
API views for AuditLog operations.
Provides endpoints for viewing audit logs and activity history.
"""

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.authentication import SessionAuthentication
from rest_framework.response import Response
from pydantic import ValidationError
from datetime import datetime

from ..services import AuditLogService
from ..schemas.logs import AuditLogFilterSchema


class CsrfExemptSessionAuthentication(SessionAuthentication):
    """Session authentication without CSRF enforcement for API endpoints"""
    def enforce_csrf(self, request):
        return  # Skip CSRF check


@api_view(['GET'])
@permission_classes([IsAuthenticated])
@authentication_classes([CsrfExemptSessionAuthentication])
def get_all_logs(request):
    """
    Get all audit logs with filtering and pagination.
    """
    try:
        # Extract query parameters
        filters_data = {
            'user_id': request.GET.get('user_id'),
            'action': request.GET.get('action'),
            'object_type': request.GET.get('object_type'),
            'object_id': request.GET.get('object_id'),
            'page': int(request.GET.get('page', 1)),
            'page_size': int(request.GET.get('page_size', 50)),
        }
        
        # Handle date filters
        if request.GET.get('date_from'):
            filters_data['date_from'] = datetime.fromisoformat(request.GET.get('date_from'))
        if request.GET.get('date_to'):
            filters_data['date_to'] = datetime.fromisoformat(request.GET.get('date_to'))
        
        # Remove None values
        filters_data = {k: v for k, v in filters_data.items() if v is not None}
        
        # Validate filters
        filters = AuditLogFilterSchema(**filters_data)
        
        # Get logs
        result = AuditLogService.get_logs(filters)
        
        return Response(result.model_dump(), status=status.HTTP_200_OK)
        
    except ValidationError as e:
        return Response({
            "error": "Invalid filters",
            "detail": e.errors()
        }, status=status.HTTP_400_BAD_REQUEST)
        
    except Exception as e:
        return Response({
            "error": "Failed to fetch logs",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
@authentication_classes([CsrfExemptSessionAuthentication])
def get_object_history(request, object_type, object_id):
    """
    Get audit history for a specific object.
    """
    try:
        history = AuditLogService.get_object_history(object_type, str(object_id))
        
        return Response({
            "object_type": object_type,
            "object_id": object_id,
            "history": [log.model_dump() for log in history]
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            "error": "Failed to fetch object history",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
@authentication_classes([CsrfExemptSessionAuthentication])
def get_user_activity(request, user_id):
    """
    Get recent activity for a specific user.
    """
    try:
        limit = int(request.GET.get('limit', 20))
        activity = AuditLogService.get_user_activity(user_id, limit)
        
        return Response({
            "user_id": user_id,
            "activity": [log.model_dump() for log in activity]
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            "error": "Failed to fetch user activity",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
@authentication_classes([CsrfExemptSessionAuthentication])
def get_log_statistics(request):
    """
    Get audit log statistics and analytics.
    """
    try:
        stats = AuditLogService.get_statistics()
        
        return Response(stats, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            "error": "Failed to fetch statistics",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)