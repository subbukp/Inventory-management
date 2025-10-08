"""
Service layer for AuditLog operations.
Handles business logic for audit logging and retrieval.
"""

from typing import List, Dict, Any, Optional
from django.contrib.auth.models import User
from django.core.paginator import Paginator
from django.db.models import Q
from datetime import datetime

from ..models.logs import AuditLog
from ..schemas.logs import AuditLogFilterSchema, AuditLogResponseSchema, AuditLogListResponseSchema


class AuditLogService:
    """Service for audit log operations"""

    @staticmethod
    def create_log(
        user: User,
        action: str,
        object_type: str,
        object_id: str,
        description: str,
        object_name: Optional[str] = None,
        old_values: Optional[Dict[str, Any]] = None,
        new_values: Optional[Dict[str, Any]] = None,
        request=None,
        additional_data: Optional[Dict[str, Any]] = None
    ) -> AuditLog:
        """Create a new audit log entry"""
        
        return AuditLog.log_action(
            user=user,
            action=action,
            object_type=object_type,
            object_id=object_id,
            description=description,
            object_name=object_name,
            old_values=old_values,
            new_values=new_values,
            request=request
        )

    @staticmethod
    def get_logs(filters: AuditLogFilterSchema) -> AuditLogListResponseSchema:
        """Get paginated audit logs with filters"""
        
        queryset = AuditLog.objects.select_related('user').all()
        
        # Apply filters
        if filters.user_id:
            queryset = queryset.filter(user_id=filters.user_id)
            
        if filters.action:
            queryset = queryset.filter(action=filters.action)
            
        if filters.object_type:
            queryset = queryset.filter(object_type=filters.object_type)
            
        if filters.object_id:
            queryset = queryset.filter(object_id=filters.object_id)
            
        if filters.date_from:
            queryset = queryset.filter(created_at__gte=filters.date_from)
            
        if filters.date_to:
            queryset = queryset.filter(created_at__lte=filters.date_to)
        
        # Paginate
        paginator = Paginator(queryset, filters.page_size)
        page_obj = paginator.get_page(filters.page)
        
        # Convert to response format - ✅ Fix the field mapping
        logs_data = []
        for log in page_obj:
            log_dict = {
                'id': log.id,
                'user_id': log.user.id,
                'user__username': log.user.username,  # ✅ Use the alias field name
                'action': log.action,
                'object_type': log.object_type,
                'object_id': log.object_id,
                'object_name': log.object_name,
                'description': log.description,
                'old_values': log.old_values,
                'new_values': log.new_values,
                'ip_address': log.ip_address,
                'user_agent': log.user_agent,
                'request_url': log.request_url,
                'additional_data': log.additional_data,
                'created_at': log.created_at,
                'updated_at': log.updated_at,
            }
            logs_data.append(AuditLogResponseSchema(**log_dict))
        
        return AuditLogListResponseSchema(
            count=paginator.count,
            logs=logs_data,
            page=filters.page,
            page_size=filters.page_size,
            total_pages=paginator.num_pages
        )

    @staticmethod
    def get_object_history(object_type: str, object_id: str) -> List[AuditLogResponseSchema]:
        """Get audit history for a specific object"""
        
        logs = AuditLog.get_object_history(object_type, object_id).select_related('user')
        
        logs_data = []
        for log in logs:
            log_dict = {
                'id': log.id,
                'user_id': log.user.id,
                'user__username': log.user.username,  # ✅ Use the alias field name
                'action': log.action,
                'object_type': log.object_type,
                'object_id': log.object_id,
                'object_name': log.object_name,
                'description': log.description,
                'old_values': log.old_values,
                'new_values': log.new_values,
                'ip_address': log.ip_address,
                'user_agent': log.user_agent,
                'request_url': log.request_url,
                'additional_data': log.additional_data,
                'created_at': log.created_at,
                'updated_at': log.updated_at,
            }
            logs_data.append(AuditLogResponseSchema(**log_dict))
        
        return logs_data

    @staticmethod
    def get_user_activity(user_id: int, limit: int = 20) -> List[AuditLogResponseSchema]:
        """Get recent activity for a specific user"""
        
        logs = AuditLog.objects.filter(user_id=user_id).select_related('user')[:limit]
        
        logs_data = []
        for log in logs:
            log_dict = {
                'id': log.id,
                'user_id': log.user.id,
                'user__username': log.user.username,  # ✅ Use the alias field name
                'action': log.action,
                'object_type': log.object_type,
                'object_id': log.object_id,
                'object_name': log.object_name,
                'description': log.description,
                'old_values': log.old_values,
                'new_values': log.new_values,
                'ip_address': log.ip_address,
                'user_agent': log.user_agent,
                'request_url': log.request_url,
                'additional_data': log.additional_data,
                'created_at': log.created_at,
                'updated_at': log.updated_at,
            }
            logs_data.append(AuditLogResponseSchema(**log_dict))
        
        return logs_data

    @staticmethod
    def get_statistics() -> Dict[str, Any]:
        """Get audit log statistics"""
        
        from django.db.models import Count
        from datetime import timedelta
        from django.utils import timezone
        
        now = timezone.now()
        last_24h = now - timedelta(hours=24)
        last_7d = now - timedelta(days=7)
        last_30d = now - timedelta(days=30)
        
        stats = {
            'total_logs': AuditLog.objects.count(),
            'logs_24h': AuditLog.objects.filter(created_at__gte=last_24h).count(),
            'logs_7d': AuditLog.objects.filter(created_at__gte=last_7d).count(),
            'logs_30d': AuditLog.objects.filter(created_at__gte=last_30d).count(),
            'actions_breakdown': dict(
                AuditLog.objects.values('action').annotate(count=Count('action')).values_list('action', 'count')
            ),
            'object_types_breakdown': dict(
                AuditLog.objects.values('object_type').annotate(count=Count('object_type')).values_list('object_type', 'count')
            ),
            'top_users': list(
                AuditLog.objects.values('user__username').annotate(count=Count('user')).order_by('-count')[:10].values_list('user__username', 'count')
            )
        }
        
        return stats