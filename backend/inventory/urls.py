"""
URLs for the inventory app.
"""
from django.urls import path
from .views import get_item_by_id, create_item, update_item, delete_item, get_all_items, get_all_logs, get_log_statistics, get_object_history, get_user_activity, assign_item, return_item, get_active_assignments, get_user_assignments, get_item_assignment_history, list_employees, get_employee, sync_employees, get_departments

app_name = 'inventory'

urlpatterns = [
     # Item CRUD endpoints
    path('api/v1/items/', get_all_items, name='get_all_items'),
    path('api/v1/items/create/', create_item, name='create_item'),
    path('api/v1/items/<int:item_id>/', get_item_by_id, name='get_item_by_id'),
    path('api/v1/items/<int:item_id>/update/', update_item, name='update_item'),
    path('api/v1/items/<int:item_id>/delete/', delete_item, name='delete_item'),
    
    # Log endpoints
    path('api/v1/logs/', get_all_logs, name='get_all_logs'),
    path('api/v1/logs/statistics/', get_log_statistics, name='get_log_statistics'),
    path('api/v1/logs/object/<str:object_type>/<str:object_id>/', get_object_history, name='get_object_history'),
    path('api/v1/logs/user/<int:user_id>/', get_user_activity, name='get_user_activity'),
    
    # Assignment endpoints
    path('api/v1/assignments/', get_active_assignments, name='get_active_assignments'),
    path('api/v1/assignments/assign/', assign_item, name='assign_item'),
    path('api/v1/assignments/<int:assignment_id>/return/', return_item, name='return_item'),
    path('api/v1/assignments/user/<int:user_id>/', get_user_assignments, name='get_user_assignments'),
    path('api/v1/assignments/item/<int:item_id>/history/', get_item_assignment_history, name='get_item_assignment_history'),
    
    # Employee endpoints (Slack integration)
    path('api/v1/employees/', list_employees, name='list_employees'),
    path('api/v1/employees/<str:employee_id>/', get_employee, name='get_employee'),
    path('api/v1/employees/sync/', sync_employees, name='sync_employees'),
    path('api/v1/employees/departments/', get_departments, name='get_departments'),
]
