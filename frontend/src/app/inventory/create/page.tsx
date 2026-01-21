'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { PermissionGate } from '@/components/auth/PermissionGate';
import ItemForm from '@/components/inventory/ItemForm';
import { Item } from '@/types';

const CreateItemPage = () => {
  const router = useRouter();

  const handleSuccess = (item: Item) => {
    router.push(`/inventory/${item.id}`);
  };

  const handleCancel = () => {
    router.push('/inventory');
  };

  return (
    <ProtectedRoute>
      <DashboardLayout 
        title="Add New Item" 
        subtitle="Create a new inventory item"
      >
        <PermissionGate permission="can_add_items" showAccessDenied>
          <div className="max-w-4xl mx-auto">
            <ItemForm 
              onSuccess={handleSuccess}
              onCancel={handleCancel}
            />
          </div>
        </PermissionGate>
      </DashboardLayout>
    </ProtectedRoute>
  );
};

export default CreateItemPage;
