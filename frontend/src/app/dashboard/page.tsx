'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/Progress';
import Button from '@/components/ui/Button';
import { itemsApi, assignmentsApi } from '@/lib/api';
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
  Activity,
  CheckCircle,
  XCircle,
  Laptop,
  Monitor,
  HardDrive,
  Usb,
  Bell,
  UserCircle
} from 'lucide-react';
import { formatCurrency, formatCurrencyCompact, formatNumber } from '@/lib/utils';
import Link from 'next/link';

interface Assignment {
  id: number;
  item_id: number;
  item_name: string;
  item_serial_number: string;
  assigned_to_name: string;
  expected_return_date: string | null;
  status: string;
}

const DashboardPage = () => {
  const [items, setItems] = useState<Item[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [itemsResponse, assignmentsResponse] = await Promise.all([
          itemsApi.getAll(),
          assignmentsApi.getAll().catch(() => ({ assignments: [] }))
        ]);
        setItems(itemsResponse.items);
        setAssignments(assignmentsResponse.assignments || assignmentsResponse || []);
        setError(null);
      } catch (err) {
        console.error('Dashboard API Error:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const stats = React.useMemo(() => {
    if (!items.length) return { 
      totalItems: 0, 
      totalValue: 0, 
      availableItems: 0, 
      inUseItems: 0,
      maintenanceItems: 0,
      availablePercentage: 0,
      utilizationPercentage: 0,
      maintenancePercentage: 0
    };

    const totalItems = items.length;
    const totalValue = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const availableItems = items.filter(item => item.status === 'AVAILABLE').length;
    const inUseItems = items.filter(item => item.status === 'IN_USE').length;
    const maintenanceItems = items.filter(item => item.status === 'MAINTENANCE').length;

    return {
      totalItems,
      totalValue,
      availableItems,
      inUseItems,
      maintenanceItems,
      availablePercentage: Math.round((availableItems / totalItems) * 100),
      utilizationPercentage: Math.round((inUseItems / totalItems) * 100),
      maintenancePercentage: Math.round((maintenanceItems / totalItems) * 100),
    };
  }, [items]);

  // Calculate overdue returns
  const overdueReturns = React.useMemo(() => {
    const today = new Date();
    return assignments
      .filter(assignment => {
        if (!assignment.expected_return_date || assignment.status !== 'ACTIVE') return false;
        const returnDate = new Date(assignment.expected_return_date);
        return returnDate < today;
      })
      .map(assignment => {
        const returnDate = new Date(assignment.expected_return_date!);
        const daysOverdue = Math.floor((today.getTime() - returnDate.getTime()) / (1000 * 60 * 60 * 24));
        return {
          id: assignment.id,
          device: assignment.item_name,
          deviceId: assignment.item_serial_number,
          user: assignment.assigned_to_name,
          returnDate: assignment.expected_return_date,
          daysOverdue,
        };
      })
      .sort((a, b) => b.daysOverdue - a.daysOverdue);
  }, [assignments]);

  // Calculate category stats
  const categoryStats = React.useMemo(() => {
    const categories: Record<string, { total: number; available: number; inUse: number; maintenance: number }> = {};
    
    items.forEach(item => {
      if (!categories[item.category]) {
        categories[item.category] = { total: 0, available: 0, inUse: 0, maintenance: 0 };
      }
      categories[item.category].total += item.quantity;
      if (item.status === 'AVAILABLE') categories[item.category].available += item.quantity;
      if (item.status === 'IN_USE') categories[item.category].inUse += item.quantity;
      if (item.status === 'MAINTENANCE') categories[item.category].maintenance += item.quantity;
    });

    return Object.entries(categories).map(([name, stats]) => ({
      name,
      ...stats,
      fullyAssigned: stats.available === 0 && stats.total > 0,
    }));
  }, [items]);

  const fullyAssignedCategories = categoryStats.filter(cat => cat.fullyAssigned);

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

          {/* Main Stats Grid - Updated with Maintenance */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <StatsCard
              title="Total Items"
              value={formatNumber(stats.totalItems)}
              icon={<Package className="h-6 w-6 text-blue-600" />}
              loading={loading}
            />
            
            <StatsCard
              title="Available Items"
              value={`${formatNumber(stats.availableItems)} (${stats.availablePercentage}%)`}
              icon={<CheckCircle className="h-6 w-6 text-emerald-600" />}
              loading={loading}
            />
            
            <StatsCard
              title="In Use"
              value={`${formatNumber(stats.inUseItems)} (${stats.utilizationPercentage}%)`}
              icon={<Package className="h-6 w-6 text-blue-600" />}
              loading={loading}
            />
            
            <StatsCard
              title="Maintenance"
              value={`${formatNumber(stats.maintenanceItems)} (${stats.maintenancePercentage}%)`}
              icon={<Wrench className="h-6 w-6 text-amber-600" />}
              subtitle="Under repair"
              loading={loading}
            />
          </div>

          {/* Inventory by Category Section */}
          <div className="space-y-6 mt-10">
            <div className="mb-6">
              <h2 className="text-2xl font-bold">Inventory by Category</h2>
              <p className="text-slate-600 mt-1">Detailed breakdown of all inventory items</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {categoryStats.map((cat) => {
                const availablePercent = cat.total > 0 ? (cat.available / cat.total) * 100 : 0;
                const inUsePercent = cat.total > 0 ? (cat.inUse / cat.total) * 100 : 0;
                const maintenancePercent = cat.total > 0 ? (cat.maintenance / cat.total) * 100 : 0;
                const isFullyAssigned = cat.available === 0;

                // Icon based on category
                const getCategoryIcon = (category: string) => {
                  const name = category.toUpperCase();
                  if (name.includes('LAPTOP')) return Laptop;
                  if (name.includes('PENDRIVE') || name.includes('USB')) return Usb;
                  if (name.includes('RPI') || name.includes('PI')) return HardDrive;
                  if (name.includes('MONITOR')) return Monitor;
                  return Package;
                };

                const Icon = getCategoryIcon(cat.name);
                const colorClass = 
                  cat.name.toUpperCase().includes('LAPTOP') ? 'from-blue-500 to-indigo-600' :
                  cat.name.toUpperCase().includes('PENDRIVE') ? 'from-purple-500 to-pink-600' :
                  cat.name.toUpperCase().includes('RPI') ? 'from-emerald-500 to-teal-600' :
                  'from-slate-500 to-slate-600';

                return (
                  <Card key={cat.name} className="border-none shadow-lg hover:shadow-xl transition-shadow">
                    <CardHeader className="pb-4">
                      <div className="flex items-center justify-between">
                        <div className={`p-3 rounded-xl bg-gradient-to-br ${colorClass}`}>
                          <Icon className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <Badge variant="secondary" className="text-sm">
                            {cat.total} units
                          </Badge>
                          {isFullyAssigned && (
                            <Badge variant="destructive" className="text-xs">
                              Fully Assigned
                            </Badge>
                          )}
                        </div>
                      </div>
                      <CardTitle className="mt-4">{cat.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Available */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-2 text-emerald-600">
                            <CheckCircle className="w-4 h-4" />
                            Available
                          </span>
                          <span className="font-semibold">
                            {cat.available} ({availablePercent.toFixed(0)}%)
                          </span>
                        </div>
                        <Progress 
                          value={availablePercent} 
                          className="h-2 bg-emerald-100"
                          indicatorClassName="bg-emerald-600"
                        />
                      </div>

                      {/* In Use */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-2 text-blue-600">
                            <Package className="w-4 h-4" />
                            In Use
                          </span>
                          <span className="font-semibold">
                            {cat.inUse} ({inUsePercent.toFixed(0)}%)
                          </span>
                        </div>
                        <Progress 
                          value={inUsePercent} 
                          className="h-2 bg-blue-100"
                          indicatorClassName="bg-blue-600"
                        />
                      </div>

                      {/* Maintenance */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-2 text-amber-600">
                            <Wrench className="w-4 h-4" />
                            Maintenance
                          </span>
                          <span className="font-semibold">
                            {cat.maintenance} ({maintenancePercent.toFixed(0)}%)
                          </span>
                        </div>
                        <Progress 
                          value={maintenancePercent} 
                          className="h-2 bg-amber-100"
                          indicatorClassName="bg-amber-600"
                        />
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Alerts and Warnings Section */}
          <div className="space-y-6 mt-10">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <AlertTriangle className="w-6 h-6 text-red-600" />
              Alerts & Warnings
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Fully Assigned Categories */}
              {fullyAssignedCategories.length > 0 && (
                <Card className="border-red-200 shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-red-700">
                      <XCircle className="w-5 h-5" />
                      Fully Assigned Categories
                    </CardTitle>
                    <CardDescription>No available units in these categories</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {fullyAssignedCategories.map((cat) => (
                      <div
                        key={cat.name}
                        className="flex items-center gap-3 p-3 rounded-lg bg-red-50 border border-red-200"
                      >
                        <Laptop className="w-8 h-8 text-red-600" />
                        <div className="flex-1">
                          <p className="font-semibold text-red-700">{cat.name}</p>
                          <p className="text-sm text-slate-600">
                            {cat.inUse} in use, {cat.maintenance} in maintenance
                          </p>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Overdue Returns */}
            {overdueReturns.length > 0 && (
              <Card className="border-red-300 shadow-lg bg-gradient-to-br from-red-50 to-orange-50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-red-700">
                    <AlertTriangle className="w-6 h-6" />
                    Overdue Returns - Action Required
                  </CardTitle>
                  <CardDescription className="text-red-600 font-medium">
                    {overdueReturns.length} device{overdueReturns.length !== 1 ? "s" : ""} past return date
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {overdueReturns.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-4 rounded-lg bg-white border-2 border-red-200 shadow-sm"
                      >
                        <div className="flex items-center gap-4 flex-1">
                          <div className="p-3 bg-red-100 rounded-lg">
                            <AlertTriangle className="w-6 h-6 text-red-600" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-bold text-lg text-red-700">{item.device}</p>
                              <Badge variant="outline" className="text-xs">
                                {item.deviceId}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-4 text-sm">
                              <p className="flex items-center gap-1 font-medium">
                                <UserCircle className="w-4 h-4" />
                                {item.user}
                              </p>
                              <p className="text-slate-600">Due: {item.returnDate}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge variant="destructive" className="text-base font-bold px-3 py-1">
                            {item.daysOverdue} day{item.daysOverdue !== 1 ? "s" : ""} overdue
                          </Badge>
                          <Button variant="default" size="sm" className="bg-red-600 hover:bg-red-700 text-white">
                            <Bell className="w-4 h-4 mr-2" />
                            Notify
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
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
