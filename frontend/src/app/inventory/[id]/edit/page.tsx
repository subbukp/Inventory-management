'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import PermissionGate from '@/components/auth/PermissionGate';
import DashboardLayout from '@/components/layout/DashboardLayout';
import ItemForm from '@/components/inventory/ItemForm';
import { itemsApi } from '@/lib/api';
import { Item } from '@/types';
import { ArrowLeft, Package } from 'lucide-react';
import Button from '@/components/ui/Button';
import Link from 'next/link';

const EditItemPage = () => {
  const params = useParams();
  const router = useRouter();
  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchItem = async () => {
      try {
        setLoading(true);
        if (!params?.id) {
          setError('Invalid item ID');
          return;
        }
        const itemId = parseInt(params.id as string);
        const response = await itemsApi.getById(itemId);
        setItem(response);
        setError(null);
      } catch (err) {
        console.error('Error fetching item:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch item');
      } finally {
        setLoading(false);
      }
    };

    if (params?.id) {
      fetchItem();
    }
  }, [params?.id]);

  const handleSuccess = (updatedItem: Item) => {
    // Redirect back to inventory page after successful update
    router.push('/inventory');
  };

  const handleCancel = () => {
    // Go back to inventory page
    router.push('/inventory');
  };

  const headerActions = (
    <div className="flex space-x-3">
      <Link href="/inventory">
        <Button variant="outline">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Inventory
        </Button>
      </Link>
    </div>
  );

  if (loading) {
    return (
      <ProtectedRoute>
        <DashboardLayout 
          title="Edit Item" 
          subtitle="Loading item details..."
          headerActions={headerActions}
        >
          <div className="flex items-center justify-center min-h-64">
            <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full"></div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  if (error || !item) {
    return (
      <ProtectedRoute>
        <DashboardLayout 
          title="Edit Item" 
          subtitle="Item not found"
          headerActions={headerActions}
        >
          <div className="text-center py-12">
            <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Item Not Found</h3>
            <p className="text-gray-600 mb-4">
              {error || 'The item you are looking for does not exist.'}
            </p>
            <Link href="/inventory">
              <Button variant="primary">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Inventory
              </Button>
            </Link>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <PermissionGate permission="can_edit_items" showAccessDenied={true}>
        <DashboardLayout 
          title="Edit Item" 
          subtitle={`Editing ${item.name} (${item.serial_number})`}
          headerActions={headerActions}
        >
          <ItemForm 
            item={item}
            onSuccess={handleSuccess}
            onCancel={handleCancel}
          />
        </DashboardLayout>
      </PermissionGate>
    </ProtectedRoute>
  );
};

export default EditItemPage;
