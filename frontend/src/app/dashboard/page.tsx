'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { itemsApi } from '@/lib/api';
import { Item } from '@/types';
import { 
  Package, 
  IndianRupee, 
  TrendingUp, 
  AlertTriangle, 
  Plus,
  Eye,
  BarChart3,
  Clock,
  UserCheck,
  Wrench,
  Activity
} from 'lucide-react';
import { formatCurrency, formatCurrencyCompact, formatNumber } from '@/lib/utils';
import Link from 'next/link';

const DashboardPage = () => {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchItems = async () => {
      try {
        setLoading(true);
        const response = await itemsApi.getAll();
        setItems(response.items);
        setError(null);
      } catch (err) {
        console.error('Dashboard API Error:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch items');
      } finally {
        setLoading(false);
      }
    };

    fetchItems();
  }, []);

  const stats = React.useMemo(() => {
    if (!items.length) return { totalItems: 0, totalValue: 0, availableItems: 0, inUseItems: 0 };

    const totalItems = items.length;
    const totalValue = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const availableItems = items.filter(item => item.status === 'AVAILABLE').length;
    const inUseItems = items.filter(item => item.status === 'IN_USE').length;

    return {
      totalItems,
      totalValue,
      availableItems,
      inUseItems,
      availablePercentage: Math.round((availableItems / totalItems) * 100),
      utilizationPercentage: Math.round((inUseItems / totalItems) * 100),
    };
  }, [items]);

  const headerActions = (
    <div className="flex space-x-4">
      <Link href="/inventory/create">
        <Button variant="primary">
          <Plus className="mr-2 h-4 w-4" />
          Add New Item
        </Button>
      </Link>
      <Link href="/inventory">
        <Button variant="outline">
          <Eye className="mr-2 h-4 w-4" />
          View All Items
        </Button>
      </Link>
    </div>
  );

  return (
    <ProtectedRoute>
      <DashboardLayout 
        title="Dashboard" 
        subtitle="Overview of your inventory system"
        headerActions={headerActions}
      >
        <div className="space-y-10">
          {/* Welcome Section */}
          <div className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 rounded-3xl p-8 text-white animate-fade-in shadow-2xl shadow-indigo-500/30">
            <div className="absolute inset-0 bg-grid-pattern opacity-10"></div>
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-400/20 rounded-full blur-3xl -ml-24 -mb-24"></div>

            <div className="relative flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md mr-5 shadow-xl ring-2 ring-white/30">
                  <Package className="h-10 w-10 text-white" />
                </div>
                <div>
                  <h2 className="text-3xl font-bold tracking-tight mb-1">Welcome to Qinventory</h2>
                  <p className="text-indigo-100 text-lg font-medium">Manage your inventory with ease and efficiency</p>
                </div>
              </div>
              <div className="hidden lg:flex items-center space-x-10">
                <div className="text-right">
                  <div className="text-4xl font-extrabold tracking-tight">{stats.totalItems}</div>
                  <div className="text-indigo-100 text-sm font-semibold uppercase tracking-wider">Total Items</div>
                </div>
                <div className="w-px h-16 bg-white/30"></div>
                <div className="text-right">
                  <div className="text-4xl font-extrabold tracking-tight">{formatCurrencyCompact(stats.totalValue)}</div>
                  <div className="text-indigo-100 text-sm font-semibold uppercase tracking-wider">Total Value</div>
                </div>
              </div>
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <Card className="border-red-200 bg-red-50 animate-fade-in">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <AlertTriangle className="h-6 w-6 text-red-600 mr-3" />
                  <p className="text-red-600 text-lg font-medium">{error}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Main Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <StatsCard
              title="Total Items"
              value={formatNumber(stats.totalItems)}
              change={{ value: 12, trend: 'up' }}
              icon={<Package className="h-6 w-6 text-blue-600" />}
              loading={loading}
            />
            
            <StatsCard
              title="Total Value"
              value={formatCurrencyCompact(stats.totalValue)}
              change={{ value: 8, trend: 'up' }}
              icon={<IndianRupee className="h-6 w-6 text-green-600" />}
              subtitle="Inventory worth"
              loading={loading}
            />
            
            <StatsCard
              title="Available Items"
              value={`${formatNumber(stats.availableItems)} (${stats.availablePercentage}%)`}
              change={{ value: 3, trend: 'up' }}
              icon={<TrendingUp className="h-6 w-6 text-blue-600" />}
              loading={loading}
            />
            
            <StatsCard
              title="In Use"
              value={`${formatNumber(stats.inUseItems)} (${stats.utilizationPercentage}%)`}
              change={{ value: 0, trend: 'up' }}
              icon={<Package className="h-6 w-6 text-purple-600" />}
              loading={loading}
            />
          </div>

          {/* Interactive Quick Actions */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <Link href="/inventory/create" className="group">
              <div className="relative overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-100 hover:from-blue-100 hover:to-indigo-200 border-2 border-blue-200/60 hover:border-blue-300 rounded-2xl p-6 transition-all duration-300 group-hover:shadow-2xl group-hover:shadow-blue-500/20 group-hover:-translate-y-1 cursor-pointer">
                <div className="flex items-center">
                  <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center mr-4 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                    <Plus className="h-7 w-7 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 mb-0.5">Add Item</h3>
                    <p className="text-sm text-slate-600 font-medium">Create new items</p>
                  </div>
                </div>
              </div>
            </Link>

            <Link href="/inventory" className="group">
              <div className="relative overflow-hidden bg-gradient-to-br from-purple-50 to-pink-100 hover:from-purple-100 hover:to-pink-200 border-2 border-purple-200/60 hover:border-purple-300 rounded-2xl p-6 transition-all duration-300 group-hover:shadow-2xl group-hover:shadow-purple-500/20 group-hover:-translate-y-1 cursor-pointer">
                <div className="flex items-center">
                  <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center mr-4 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                    <Package className="h-7 w-7 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 mb-0.5">Inventory</h3>
                    <p className="text-sm text-slate-600 font-medium">Browse items</p>
                  </div>
                </div>
              </div>
            </Link>

            <Link href="/assignments" className="group">
              <div className="relative overflow-hidden bg-gradient-to-br from-yellow-50 to-orange-100 hover:from-yellow-100 hover:to-orange-200 border-2 border-yellow-200/60 hover:border-yellow-300 rounded-2xl p-6 transition-all duration-300 group-hover:shadow-2xl group-hover:shadow-yellow-500/20 group-hover:-translate-y-1 cursor-pointer">
                <div className="flex items-center">
                  <div className="w-14 h-14 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-xl flex items-center justify-center mr-4 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                    <UserCheck className="h-7 w-7 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 mb-0.5">Assignments</h3>
                    <p className="text-sm text-slate-600 font-medium">Manage assignments</p>
                  </div>
                </div>
              </div>
            </Link>

            <Link href="/logs" className="group">
              <div className="relative overflow-hidden bg-gradient-to-br from-green-50 to-emerald-100 hover:from-green-100 hover:to-emerald-200 border-2 border-green-200/60 hover:border-green-300 rounded-2xl p-6 transition-all duration-300 group-hover:shadow-2xl group-hover:shadow-green-500/20 group-hover:-translate-y-1 cursor-pointer">
                <div className="flex items-center">
                  <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center mr-4 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                    <BarChart3 className="h-7 w-7 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 mb-0.5">Audit Logs</h3>
                    <p className="text-sm text-slate-600 font-medium">View activity</p>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
};

// Stats Card Component
interface StatsCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  change?: { value: number; trend: 'up' | 'down'; label?: string };
  subtitle?: string;
  loading?: boolean;
}

const StatsCard: React.FC<StatsCardProps> = ({ title, value, icon, change, subtitle, loading }) => {
  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="flex items-center justify-between mb-2">
              <div className="h-4 bg-gray-200 rounded w-20"></div>
              <div className="h-6 w-6 bg-gray-200 rounded"></div>
            </div>
            <div className="h-8 bg-gray-200 rounded w-24 mb-1"></div>
            <div className="h-3 bg-gray-200 rounded w-16"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="stats-card-compact animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <div className="stats-title">{title}</div>
        <div className="p-2.5 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl">
          {icon}
        </div>
      </div>
      
      <div className="flex items-center justify-between mb-2">
        <div className="stats-value-large">{value}</div>
        {change && (
          <span className={`badge-enhanced ${
            change.trend === 'up' ? 'badge-available' : 'badge-damaged'
          }`}>
            {change.trend === 'up' ? '↗' : '↘'} {change.value}
          </span>
        )}
      </div>
      
      {subtitle && (
        <div className="stats-subtitle">{subtitle}</div>
      )}
    </Card>
  );
};

export default DashboardPage;
