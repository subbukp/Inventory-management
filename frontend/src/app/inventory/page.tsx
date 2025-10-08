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
  Plus, 
  Search, 
  Filter, 
  Grid3X3, 
  List,
  Eye,
  Edit,
  Download
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import Link from 'next/link';

// Category configuration with icons and labels
const CATEGORIES = [
  { key: 'ALL', label: 'All Items', icon: Package, color: 'bg-gray-100 text-gray-800' },
  { key: 'LAPTOP', label: 'Laptops', icon: Package, color: 'bg-blue-100 text-blue-800' },
  { key: 'DESKTOP', label: 'Desktops', icon: Package, color: 'bg-green-100 text-green-800' },
  { key: 'MONITOR', label: 'Monitors', icon: Package, color: 'bg-purple-100 text-purple-800' },
  { key: 'RPI', label: 'Raspberry Pi', icon: Package, color: 'bg-red-100 text-red-800' },
  { key: 'PENDRIVE', label: 'Pendrives', icon: Package, color: 'bg-yellow-100 text-yellow-800' },
  { key: 'OTHER', label: 'Other', icon: Package, color: 'bg-gray-100 text-gray-800' },
] as const;

const InventoryPage = () => {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  useEffect(() => {
    const fetchItems = async () => {
      try {
        setLoading(true);
        const response = await itemsApi.getAll();
        setItems(response.items);
        setError(null);
      } catch (err) {
        console.error('Error fetching items:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch items');
      } finally {
        setLoading(false);
      }
    };

    fetchItems();
  }, []);

  // Filter items based on active tab, search, and status
  const filteredItems = items.filter(item => {
    const matchesSearch = search === '' || 
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.serial_number.toLowerCase().includes(search.toLowerCase()) ||
      (item.brand && item.brand.toLowerCase().includes(search.toLowerCase()));
    
    const matchesCategory = activeTab === 'ALL' || item.category === activeTab;
    const matchesStatus = statusFilter === '' || item.status === statusFilter;
    
    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Calculate stats for each category
  const categoryStats = React.useMemo(() => {
    const stats: Record<string, { count: number; value: number; available: number }> = {};
    
    CATEGORIES.forEach(category => {
      const categoryItems = category.key === 'ALL' 
        ? items 
        : items.filter(item => item.category === category.key);
      
      stats[category.key] = {
        count: categoryItems.length,
        value: categoryItems.reduce((sum, item) => sum + (item.price * item.quantity), 0),
        available: categoryItems.filter(item => item.status === 'AVAILABLE').length,
      };
    });
    
    return stats;
  }, [items]);

  const activeCategory = CATEGORIES.find(cat => cat.key === activeTab);
  const activeCategoryStats = categoryStats[activeTab] || { count: 0, value: 0, available: 0 };

  const headerActions = (
    <div className="flex space-x-3">
      <Button variant="outline">
        <Download className="mr-2 h-4 w-4" />
        Export
      </Button>
      <Link href="/inventory/create">
        <Button variant="primary">
          <Plus className="mr-2 h-4 w-4" />
          Add New Item
        </Button>
      </Link>
    </div>
  );

  return (
    <ProtectedRoute>
      <DashboardLayout 
        title="Inventory" 
        subtitle={`${activeCategoryStats.count} items • ${formatCurrency(activeCategoryStats.value)} total value • ${activeCategoryStats.available} available`}
        headerActions={headerActions}
      >
        <div className="space-y-8">
          {/* Category Tabs */}
          <Card>
            <CardContent className="p-0">
              <div className="border-b border-gray-200">
                <nav className="flex space-x-8 px-6" aria-label="Tabs">
                  {CATEGORIES.map((category) => {
                    const Icon = category.icon;
                    const stats = categoryStats[category.key] || { count: 0, value: 0, available: 0 };
                    const isActive = activeTab === category.key;
                    
                    return (
                      <button
                        key={category.key}
                        onClick={() => setActiveTab(category.key)}
                        className={`tab-enhanced whitespace-nowrap ${isActive ? 'active' : ''}`}
                      >
                        <div className="flex items-center space-x-2">
                          <Icon className="h-4 w-4" />
                          <span>{category.label}</span>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            isActive ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                          }`}>
                            {stats.count}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </CardContent>
          </Card>

          {/* Search and Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col lg:flex-row gap-4">
                {/* Search */}
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search items by name, serial number, or brand..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="input-enhanced pl-12 pr-4 w-full"
                    />
                  </div>
                </div>
                
                {/* Status Filter and View Mode */}
                <div className="flex gap-3">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="select-enhanced"
                  >
                    <option value="">All Status</option>
                    <option value="AVAILABLE">Available</option>
                    <option value="IN_USE">In Use</option>
                    <option value="MAINTENANCE">Maintenance</option>
                    <option value="RETIRED">Retired</option>
                    <option value="DAMAGED">Damaged</option>
                  </select>
                  
                  {/* View Mode Toggle */}
                  <div className="flex border border-gray-300 rounded-lg">
                    <button
                      onClick={() => setViewMode('list')}
                      className={`px-3 py-2 rounded-l-lg transition-colors ${
                        viewMode === 'list' 
                          ? 'bg-blue-600 text-white' 
                          : 'bg-white text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <List className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setViewMode('grid')}
                      className={`px-3 py-2 rounded-r-lg transition-colors ${
                        viewMode === 'grid' 
                          ? 'bg-blue-600 text-white' 
                          : 'bg-white text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <Grid3X3 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
              
              {/* Filter Summary */}
              {(search || statusFilter) && (
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Filter className="h-4 w-4" />
                    <span>
                      Showing {filteredItems.length} of {activeCategoryStats.count} items
                      {activeTab !== 'ALL' && ` in ${activeCategory?.label}`}
                      {search && ` matching "${search}"`}
                      {statusFilter && ` with status ${statusFilter}`}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setSearch('');
                      setStatusFilter('');
                    }}
                    className="text-sm text-blue-600 hover:text-blue-800"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Error Display */}
          {error && (
            <Card className="border-red-200 bg-red-50">
              <CardContent className="p-4">
                <p className="text-red-600">{error}</p>
              </CardContent>
            </Card>
          )}

          {/* Items Display */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h2 className="heading-enhanced text-2xl flex items-center">
                  {activeCategory && <activeCategory.icon className="h-6 w-6 mr-3" />}
                  {activeCategory?.label || 'Items'} ({filteredItems.length})
                </h2>
                
                <div className="flex items-center space-x-3 text-large">
                  <span className="font-semibold">Total Value: {formatCurrency(activeCategoryStats.value)}</span>
                  <span className="text-gray-400">•</span>
                  <span className="font-semibold text-green-600">{activeCategoryStats.available} Available</span>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="p-0">
              {loading ? (
                <div className="p-8 text-center">
                  <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading items...</p>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="p-8 text-center">
                  <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    {items.length === 0 ? 'No items found' : 'No items match your filters'}
                  </h3>
                  <p className="text-gray-600 mb-4">
                    {items.length === 0 
                      ? 'Get started by adding your first inventory item.'
                      : 'Try adjusting your search or filter criteria.'
                    }
                  </p>
                  {items.length === 0 && (
                    <Link href="/inventory/create">
                      <Button variant="primary">
                        <Plus className="mr-2 h-4 w-4" />
                        Add First Item
                      </Button>
                    </Link>
                  )}
                </div>
              ) : viewMode === 'list' ? (
                <ItemsList items={filteredItems} />
              ) : (
                <ItemsGrid items={filteredItems} />
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
};

// Items List View
const ItemsList: React.FC<{ items: Item[] }> = ({ items }) => {
  return (
    <div className="table-enhanced overflow-hidden">
      <table className="w-full">
        <thead>
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Item
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Category
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Price
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Status
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="animate-fade-in">
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
                    <Package className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-900">
                      {item.name}
                    </div>
                    <div className="text-sm text-gray-500">
                      {item.serial_number}
                    </div>
                    {item.brand && (
                      <div className="text-xs text-gray-400">
                        {item.brand} {item.model && `• ${item.model}`}
                      </div>
                    )}
                  </div>
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                  {item.category}
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="text-sm font-medium text-gray-900">
                  {formatCurrency(item.price)}
                </div>
                <div className="text-xs text-gray-500">
                  Qty: {item.quantity}
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span className={`badge-enhanced ${
                  item.status === 'AVAILABLE' ? 'badge-available' :
                  item.status === 'IN_USE' ? 'badge-in-use' :
                  item.status === 'MAINTENANCE' ? 'badge-maintenance' :
                  item.status === 'DAMAGED' ? 'badge-damaged' :
                  'badge-retired'
                }`}>
                  {item.status}
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                <div className="flex items-center space-x-2">
                  <Link href={`/inventory/${item.id}`}>
                    <Button variant="outline" size="sm">
                      <Eye className="h-3 w-3 mr-1" />
                      View
                    </Button>
                  </Link>
                  <Link href={`/inventory/${item.id}/edit`}>
                    <Button variant="outline" size="sm">
                      <Edit className="h-3 w-3 mr-1" />
                      Edit
                    </Button>
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// Items Grid View
const ItemsGrid: React.FC<{ items: Item[] }> = ({ items }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 p-6">
      {items.map((item) => (
        <Card key={item.id} className="hover:shadow-lg transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Package className="h-6 w-6 text-blue-600" />
              </div>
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
            
            <div className="mb-3">
              <h3 className="font-semibold text-gray-900 truncate">{item.name}</h3>
              <p className="text-sm text-gray-500">{item.serial_number}</p>
              {item.brand && (
                <p className="text-xs text-gray-400">{item.brand} {item.model}</p>
              )}
            </div>
            
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-lg font-bold text-gray-900">{formatCurrency(item.price)}</div>
                <div className="text-xs text-gray-500">Qty: {item.quantity}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-gray-500">Category</div>
                <div className="text-sm font-medium">{item.category}</div>
              </div>
            </div>
            
            <div className="flex space-x-2">
              <Link href={`/inventory/${item.id}`} className="flex-1">
                <Button variant="outline" size="sm" className="w-full">
                  <Eye className="h-3 w-3 mr-1" />
                  View
                </Button>
              </Link>
              <Link href={`/inventory/${item.id}/edit`} className="flex-1">
                <Button variant="outline" size="sm" className="w-full">
                  <Edit className="h-3 w-3 mr-1" />
                  Edit
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default InventoryPage;
