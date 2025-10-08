'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { itemsApi } from '@/lib/api';
import { Item } from '@/types';
import { Package, Edit, ArrowLeft, Calendar, DollarSign, Hash, Tag } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import Link from 'next/link';

const ItemDetailPage = () => {
  const params = useParams();
  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchItem = async () => {
      try {
        setLoading(true);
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

    if (params.id) {
      fetchItem();
    }
  }, [params.id]);

  const headerActions = (
    <div className="flex space-x-3">
      <Link href="/inventory">
        <Button variant="outline">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Inventory
        </Button>
      </Link>
      {item && (
        <Link href={`/inventory/${item.id}/edit`}>
          <Button variant="primary">
            <Edit className="mr-2 h-4 w-4" />
            Edit Item
          </Button>
        </Link>
      )}
    </div>
  );

  if (loading) {
    return (
      <ProtectedRoute>
        <DashboardLayout title="Loading..." headerActions={headerActions}>
          <div className="max-w-4xl mx-auto">
            <Card>
              <CardContent className="p-8">
                <div className="animate-pulse space-y-4">
                  <div className="h-8 bg-gray-200 rounded w-1/3"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="h-4 bg-gray-200 rounded"></div>
                    <div className="h-4 bg-gray-200 rounded"></div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  if (error || !item) {
    return (
      <ProtectedRoute>
        <DashboardLayout title="Item Not Found" headerActions={headerActions}>
          <div className="max-w-4xl mx-auto">
            <Card className="border-red-200 bg-red-50">
              <CardContent className="p-8 text-center">
                <Package className="h-12 w-12 text-red-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-red-800 mb-2">Item Not Found</h3>
                <p className="text-red-600">{error || 'The requested item could not be found.'}</p>
              </CardContent>
            </Card>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <DashboardLayout 
        title={item.name}
        subtitle={`${item.category} • ${item.serial_number}`}
        headerActions={headerActions}
      >
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Main Item Information */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Item Details */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <div className="flex items-center">
                    <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl mr-4">
                      <Package className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h2 className="heading-enhanced text-2xl">{item.name}</h2>
                      <p className="text-enhanced">Complete item information</p>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="flex items-center space-x-3">
                        <Hash className="h-5 w-5 text-gray-400" />
                        <div>
                          <div className="text-sm text-gray-600">Serial Number</div>
                          <div className="font-semibold text-gray-900">{item.serial_number}</div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-3">
                        <Tag className="h-5 w-5 text-gray-400" />
                        <div>
                          <div className="text-sm text-gray-600">Category</div>
                          <div className="font-semibold text-gray-900">{item.category}</div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-3">
                        <Package className="h-5 w-5 text-gray-400" />
                        <div>
                          <div className="text-sm text-gray-600">Status</div>
                          <span className={`badge-enhanced ${
                            item.status === 'AVAILABLE' ? 'badge-available' :
                            item.status === 'IN_USE' ? 'badge-in-use' :
                            item.status === 'MAINTENANCE' ? 'badge-maintenance' :
                            item.status === 'DAMAGED' ? 'badge-damaged' :
                            'badge-retired'
                          }`}>
                            {item.status}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center space-x-3">
                        <DollarSign className="h-5 w-5 text-gray-400" />
                        <div>
                          <div className="text-sm text-gray-600">Price</div>
                          <div className="font-bold text-xl text-gray-900">{formatCurrency(item.price)}</div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-3">
                        <Hash className="h-5 w-5 text-gray-400" />
                        <div>
                          <div className="text-sm text-gray-600">Quantity</div>
                          <div className="font-semibold text-gray-900">{item.quantity}</div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-3">
                        <Calendar className="h-5 w-5 text-gray-400" />
                        <div>
                          <div className="text-sm text-gray-600">Purchase Date</div>
                          <div className="font-semibold text-gray-900">{item.purchase_date}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {item.description && (
                    <div className="mt-6 pt-6 border-t border-gray-200">
                      <h4 className="font-semibold text-gray-900 mb-2">Description</h4>
                      <p className="text-gray-700">{item.description}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Quick Stats */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <h3 className="component-title">Quick Stats</h3>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="text-center p-4 bg-blue-50 rounded-xl">
                      <div className="text-2xl font-bold text-blue-600">{formatCurrency(item.price * item.quantity)}</div>
                      <div className="text-sm text-blue-700">Total Value</div>
                    </div>
                    
                    {item.brand && (
                      <div className="text-center p-4 bg-gray-50 rounded-xl">
                        <div className="text-lg font-semibold text-gray-900">{item.brand}</div>
                        <div className="text-sm text-gray-600">Brand</div>
                        {item.model && (
                          <div className="text-sm text-gray-500 mt-1">{item.model}</div>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
};

export default ItemDetailPage;
