"""
API views for Item CRUD operations with real authentication.
"""

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated  # ✅ Change from AllowAny
from rest_framework.response import Response
from pydantic import ValidationError

from ..services import ItemService
from ..schemas import ItemCreateSchema, ItemUpdateSchema
from ..models.logs import AuditLog

import logging

logger = logging.getLogger(__name__)
# ✅ Remove get_test_user function - use real authentication

@api_view(['GET'])
@permission_classes([IsAuthenticated])  # ✅ Require real authentication
def get_all_items(request):
    """Get all items with real user authentication"""
    try:
        user = request.user  # ✅ Use real authenticated user
        is_active = request.GET.get('is_active', 'true').lower() == 'true'
        
        items = ItemService.get_all_items(user, is_active=is_active)
        
        items_data = []
        for item in items:
            item_dict = {
                'id': item.id,
                'name': item.name,
                'description': item.description,
                'price': float(item.price),
                'quantity': item.quantity,
                'serial_number': item.serial_number,
                'category': item.category,
                'brand': item.brand,
                'supplier': item.supplier,
                'model': item.model,
                'location': item.location,
                'status': item.status,
                'warranty': item.warranty,
                'warranty_status': item.warranty_status,
                'purchase_date': str(item.purchase_date) if item.purchase_date else None,
                'added_by_id': item.added_by.id,
                'created_at': item.created_at.isoformat(),
                'updated_at': item.updated_at.isoformat(),
                'is_active': item.is_active,
                'is_deleted': item.is_deleted,
            }
            items_data.append(item_dict)
        
        result = {
            'count': len(items_data),
            'items': items_data
        }
        
        return Response(result, status=status.HTTP_200_OK)
        
    except Exception as e:
        print(f"❌ Error in get_all_items: {e}")
        return Response({
            "error": "Failed to fetch items",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_item_by_id(request, item_id):
    """
    Get a specific item by ID.
    """
    try:
        user = request.user
        item = ItemService.get_item_by_id(item_id, user)
        
        # ✅ Create audit log for VIEW action
        '''AuditLog.log_action(
            user=user,
            action='VIEW',
            object_type='Item',
            object_id=str(item_id),
            object_name=item.name,
            description=f'Viewed item "{item.name}" (ID: {item_id})',
            request=request
        )'''
        
        item_dict = {
            'id': item.id,
            'name': item.name,
            'description': item.description,
            'price': float(item.price),
            'quantity': item.quantity,
            'serial_number': item.serial_number,
            'category': item.category,
            'brand': item.brand,
            'supplier': item.supplier,
            'model': item.model,
            'location': item.location,
            'status': item.status,
            'warranty': item.warranty,
            'warranty_status': item.warranty_status,
            'purchase_date': str(item.purchase_date) if item.purchase_date else None,
            'added_by_id': item.added_by.id,
            'created_at': item.created_at.isoformat(),
            'updated_at': item.updated_at.isoformat(),
            'is_active': item.is_active,
            'is_deleted': item.is_deleted,
        }
        
        return Response(item_dict, status=status.HTTP_200_OK)
        
    except Exception as e:
        print(f"❌ Error in get_item_by_id: {e}")
        return Response({
            "error": "Item not found",
            "detail": str(e)
        }, status=status.HTTP_404_NOT_FOUND)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_item(request):
    """Create item(s) - handles both single and multiple items"""
    try:
        user = request.user
        logger.info(f"🔍 CREATE REQUEST from user: {user.username}")
        logger.info(f"🔍 Raw request data: {request.data}")
        
        # Check permission
        try:
            if not user.auth_profile.can_add_items:  # ✅ Fixed: use auth_profile
                logger.warning(f"❌ User {user.username} denied - role: {user.auth_profile.role}")
                return Response({
                    "error": "Permission denied",
                    "detail": f"Your role ({user.auth_profile.role}) cannot add items"
                }, status=status.HTTP_403_FORBIDDEN)
            logger.info(f"✅ User {user.username} has permission (role: {user.auth_profile.role})")
        except Exception as profile_error:
            logger.error(f"❌ Profile access error for {user.username}: {profile_error}")
            return Response({
                "error": "Permission denied", 
                "detail": "User profile not found"
            }, status=status.HTTP_403_FORBIDDEN)
        
        # ✅ Get quantity and serial numbers from request
        quantity = request.data.get('quantity', 1)
        serial_numbers = request.data.get('serial_numbers', [])
        
        logger.info(f"🔍 Quantity: {quantity}, Serial numbers: {serial_numbers}")
        
        if quantity > 1 and len(serial_numbers) == quantity:
            # ✅ Multiple items creation
            logger.info(f"🔄 Creating {quantity} items with unique serial numbers")
            
            created_items = []
            failed_items = []

            for i, serial_number in enumerate(serial_numbers):
                try:
                    # Create individual item data
                    individual_data = {**request.data}
                    individual_data['quantity'] = 1
                    individual_data['serial_number'] = serial_number.strip()

                    logger.info(f"🔍 Creating item {i+1}: {individual_data['name']} - {serial_number}")

                    item_data = ItemCreateSchema(**individual_data)
                    result = ItemService.create_item(item_data, user)

                    # Add to created items
                    created_items.append({
                        'id': result.id,
                        'name': result.name,
                        'serial_number': result.serial_number,
                        'price': float(result.price),
                        'category': result.category,
                        'status': result.status,
                        'created_at': result.created_at.isoformat(),
                    })

                    # ✅ Log each item creation
                    AuditLog.log_action(
                        user=user,
                        action='CREATE',
                        object_type='Item',
                        object_id=str(result.id),
                        object_name=result.name,
                        description=f'Batch created item "{result.name}" (#{i+1} of {quantity}) - Serial: {serial_number}',
                        request=request
                    )

                    logger.info(f"✅ Created item {i+1}: {result.name} - {result.serial_number}")

                except Exception as item_error:
                    error_message = str(item_error)
                    logger.error(f"❌ Failed to create item {i+1}: {error_message}")
                    print(f"❌ Failed to create item {i+1}: {error_message}")
                    failed_items.append({
                        'index': i + 1,
                        'serial_number': serial_number,
                        'error': error_message
                    })
                    continue

            return Response({
                'success': True,
                'message': f'Successfully created {len(created_items)} items',
                'items_created': len(created_items),
                'items_failed': len(failed_items),
                'total_requested': quantity,
                'items': created_items,
                'failed_items': failed_items,
            }, status=status.HTTP_201_CREATED)
            
        else:
            # ✅ Single item creation (original logic)
            logger.info(f"🔄 Creating single item")
            
            item_data = ItemCreateSchema(**request.data)
            result = ItemService.create_item(item_data, user)
            
            # Audit log
            AuditLog.log_action(
                user=user,
                action='CREATE',
                object_type='Item',
                object_id=str(result.id),
                object_name=result.name,
                description=f'Created new item "{result.name}" with serial number {result.serial_number}',
                request=request
            )
            
            # Convert to response format
            result_dict = {
                'id': result.id,
                'name': result.name,
                'description': result.description,
                'price': float(result.price),
                'quantity': result.quantity,
                'serial_number': result.serial_number,
                'category': result.category,
                'brand': result.brand,
                'supplier': result.supplier,
                'model': result.model,
                'location': result.location,
                'status': result.status,
                'warranty': result.warranty,
                'warranty_status': result.warranty_status,
                'purchase_date': str(result.purchase_date) if result.purchase_date else None,
                'added_by_id': result.added_by.id,
                'created_at': result.created_at.isoformat(),
                'updated_at': result.updated_at.isoformat(),
                'is_active': result.is_active,
                'is_deleted': result.is_deleted,
            }
            
            logger.info(f"✅ Single item created: {result.name} - {result.serial_number}")
            
            return Response(result_dict, status=status.HTTP_201_CREATED)
        
    except ValidationError as e:
        logger.error(f"❌ Validation error: {e}")
        return Response({
            "error": "Validation failed",
            "detail": e.errors()
        }, status=status.HTTP_400_BAD_REQUEST)
        
    except Exception as e:
        logger.error(f"❌ Error in create_item: {e}")
        logger.error(f"❌ Error type: {type(e)}")
        logger.error(f"❌ Request data that caused error: {request.data}")
        return Response({
            "error": "Failed to create item",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
def update_item(request, item_id):
    """
    Update an existing item.
    """
    try:
        user = request.user
        # ✅ Get the existing item first for old values
        old_item = ItemService.get_item_by_id(item_id, user)
        
        old_values = {
            'name': old_item.name,
            'category': old_item.category,
            'price': float(old_item.price),
            'quantity': old_item.quantity,
            'serial_number': old_item.serial_number,
            'status': old_item.status,
            'warranty_status': old_item.warranty_status,
            'purchase_date': str(old_item.purchase_date) if old_item.purchase_date else None,
            'description': old_item.description,
            'brand': old_item.brand,
            'supplier': old_item.supplier,
            'model': old_item.model,
            'location': old_item.location,
            'warranty': old_item.warranty,
        }
        
        item_data = ItemUpdateSchema(**request.data)
        result = ItemService.update_item(item_id, item_data, user)
        
        # ✅ Prepare new values
        new_values = {
            'name': result.name,
            'category': result.category,
            'price': float(result.price),
            'quantity': result.quantity,
            'serial_number': result.serial_number,
            'status': result.status,
            'warranty_status': result.warranty_status,
            'purchase_date': str(result.purchase_date) if result.purchase_date else None,
            'description': result.description,
            'brand': result.brand,
            'supplier': result.supplier,
            'model': result.model,
            'location': result.location,
            'warranty': result.warranty,
        }
        
        # ✅ Create audit log for UPDATE action
        AuditLog.log_action(
            user=user,
            action='UPDATE',
            object_type='Item',
            object_id=str(item_id),
            object_name=result.name,
            description=f'Updated item "{result.name}" (ID: {item_id})',
            old_values=old_values,
            new_values=new_values,
            request=request
        )
        
        result_dict = {
            'id': result.id,
            'name': result.name,
            'description': result.description,
            'price': float(result.price),
            'quantity': result.quantity,
            'serial_number': result.serial_number,
            'category': result.category,
            'brand': result.brand,
            'supplier': result.supplier,
            'model': result.model,
            'location': result.location,
            'status': result.status,
            'warranty': result.warranty,
            'warranty_status': result.warranty_status,
            'purchase_date': str(result.purchase_date) if result.purchase_date else None,
            'added_by_id': result.added_by.id,
            'created_at': result.created_at.isoformat(),
            'updated_at': result.updated_at.isoformat(),
            'is_active': result.is_active,
            'is_deleted': result.is_deleted,
        }
        
        return Response(result_dict, status=status.HTTP_200_OK)
        
    except ValidationError as e:
        return Response({
            "error": "Validation failed", 
            "detail": e.errors()
        }, status=status.HTTP_400_BAD_REQUEST)
        
    except Exception as e:
        print(f"❌ Error in update_item: {e}")
        return Response({
            "error": "Failed to update item",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_item(request, item_id):
    """
    Delete an item (soft delete).
    """
    try:
        user = request.user
        
        # ✅ Get the existing item first for audit log
        existing_item = ItemService.get_item_by_id(item_id, user)
        
        old_values = {
            'name': existing_item.name,
            'category': existing_item.category,
            'price': float(existing_item.price),
            'quantity': existing_item.quantity,
            'serial_number': existing_item.serial_number,
            'status': existing_item.status,
            'is_active': existing_item.is_active,
            'is_deleted': existing_item.is_deleted,
        }
        
        ItemService.delete_item(item_id, user)
        
        # ✅ Create audit log for DELETE action
        AuditLog.log_action(
            user=user,
            action='DELETE',
            object_type='Item',
            object_id=str(item_id),
            object_name=existing_item.name,
            description=f'Deleted item "{existing_item.name}" (ID: {item_id})',
            old_values=old_values,
            new_values={'is_deleted': True, 'is_active': False},
            request=request
        )
        
        return Response({
            "message": f"Item '{existing_item.name}' deleted successfully"
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        print(f"❌ Error in delete_item: {e}")
        return Response({
            "error": "Failed to delete item",
            "detail": str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)