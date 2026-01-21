'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { itemsApi, assignmentsApi } from '@/lib/api';
import { Item } from '@/types';

interface Assignment {
  id: number;
  item_id: number;
  assigned_to_full_name: string;
  status: string;
}
import { 
  Package, 
  Plus, 
  Search, 
  Filter, 
  Grid3X3, 
  List,
  Eye,
  Edit,
  Download,
  ArrowUpDown,
  Trash2,
  AlertTriangle
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/utils';
import Link from 'next/link';
import * as XLSX from 'xlsx';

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

// Sort options
const SORT_OPTIONS = [
  { key: 'name-asc', label: 'Name (A-Z)' },
  { key: 'name-desc', label: 'Name (Z-A)' },
  { key: 'date-newest', label: 'Date (Newest First)' },
  { key: 'date-oldest', label: 'Date (Oldest First)' },
  { key: 'category', label: 'Category' },
  { key: 'price-high', label: 'Price (High to Low)' },
  { key: 'price-low', label: 'Price (Low to High)' },
  { key: 'assigned-first', label: 'Assigned First' },
  { key: 'available-first', label: 'Available First' },
] as const;

type SortOption = typeof SORT_OPTIONS[number]['key'];

const InventoryPage = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState('');
  const [modelFilter, setModelFilter] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('name-asc');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  
  // Delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<Item | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isAdmin = user?.permissions?.can_delete_items || false;

  const fetchData = async () => {
    try {
      setLoading(true);
      const [itemsResponse, assignmentsResponse] = await Promise.all([
        itemsApi.getAll(),
        assignmentsApi.getAll().catch(() => ({ assignments: [] }))
      ]);
      setItems(itemsResponse.items);
      setAssignments(assignmentsResponse.assignments || []);
      setError(null);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch items');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openDeleteModal = (item: Item) => {
    setItemToDelete(item);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!itemToDelete) return;
    
    setDeleting(true);
    try {
      await itemsApi.delete(itemToDelete.id);
      setShowDeleteModal(false);
      setItemToDelete(null);
      fetchData();
    } catch (err: unknown) {
      console.error('Error deleting item:', err);
      const axiosError = err as { response?: { data?: { detail?: string; error?: string } } };
      setError(
        axiosError.response?.data?.detail || 
        axiosError.response?.data?.error || 
        'Failed to delete item'
      );
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };


  // Create a mapping from item_id to assigned person for active assignments
  const assignmentMap = React.useMemo(() => {
    const map: Record<number, string> = {};
    assignments
      .filter(a => a.status === 'ACTIVE')
      .forEach(a => {
        map[a.item_id] = a.assigned_to_full_name;
      });
    return map;
  }, [assignments]);

  // Get unique models for the filter dropdown
  const uniqueModels = React.useMemo(() => {
    const models = items
      .map(item => item.model)
      .filter((model): model is string => !!model && model.trim() !== '')
      .filter((model, index, self) => self.indexOf(model) === index)
      .sort();
    return models;
  }, [items]);

  // Filter and sort items
  const filteredItems = React.useMemo(() => {
    // First filter
    const filtered = items.filter(item => {
      const matchesSearch = search === '' || 
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.serial_number.toLowerCase().includes(search.toLowerCase()) ||
        (item.brand && item.brand.toLowerCase().includes(search.toLowerCase()));
      
      const matchesCategory = activeTab === 'ALL' || item.category === activeTab;
      const matchesStatus = statusFilter === '' || item.status === statusFilter;
      const matchesModel = modelFilter === '' || item.model === modelFilter;
      
      return matchesSearch && matchesCategory && matchesStatus && matchesModel;
    });

    // Then sort
    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'name-asc':
          return a.name.localeCompare(b.name);
        case 'name-desc':
          return b.name.localeCompare(a.name);
        case 'date-newest':
          return new Date(b.purchase_date).getTime() - new Date(a.purchase_date).getTime();
        case 'date-oldest':
          return new Date(a.purchase_date).getTime() - new Date(b.purchase_date).getTime();
        case 'category':
          return a.category.localeCompare(b.category);
        case 'price-high':
          return b.price - a.price;
        case 'price-low':
          return a.price - b.price;
        case 'assigned-first':
          // Items with IN_USE status (assigned) come first
          const aAssigned = a.status === 'IN_USE' ? 0 : 1;
          const bAssigned = b.status === 'IN_USE' ? 0 : 1;
          if (aAssigned !== bAssigned) return aAssigned - bAssigned;
          return a.name.localeCompare(b.name);
        case 'available-first':
          // Items with AVAILABLE status come first
          const aAvailable = a.status === 'AVAILABLE' ? 0 : 1;
          const bAvailable = b.status === 'AVAILABLE' ? 0 : 1;
          if (aAvailable !== bAvailable) return aAvailable - bAvailable;
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });
  }, [items, search, activeTab, statusFilter, modelFilter, sortBy]);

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

  // Export inventory to Excel
  const handleExport = () => {
    // Prepare data for export - use filtered items (current view)
    const exportData = filteredItems.map(item => ({
      'ID': item.id,
      'Name': item.name,
      'Serial Number': item.serial_number,
      'Category': item.category,
      'Brand': item.brand || '',
      'Model': item.model || '',
      'Description': item.description || '',
      'Price': item.price,
      'Quantity': item.quantity,
      'Total Value': item.price * item.quantity,
      'Status': item.status,
      'Assigned To': item.status === 'IN_USE' ? (assignmentMap[item.id] || 'Unknown') : '',
      'Location': item.location || '',
      'Supplier': item.supplier || '',
      'Purchase Date': item.purchase_date,
      'Warranty (Months)': item.warranty || '',
      'Warranty Status': item.warranty_status,
      'Added By': item.added_by_username || '',
      'Last Modified By': item.updated_by_username || '',
      'Created At': new Date(item.created_at).toLocaleDateString(),
      'Updated At': new Date(item.updated_at).toLocaleDateString(),
    }));

    // Create worksheet
    const worksheet = XLSX.utils.json_to_sheet(exportData);

    // Set column widths for better readability
    const columnWidths = [
      { wch: 6 },   // ID
      { wch: 25 },  // Name
      { wch: 20 },  // Serial Number
      { wch: 12 },  // Category
      { wch: 15 },  // Brand
      { wch: 15 },  // Model
      { wch: 30 },  // Description
      { wch: 12 },  // Price
      { wch: 10 },  // Quantity
      { wch: 12 },  // Total Value
      { wch: 12 },  // Status
      { wch: 20 },  // Assigned To
      { wch: 15 },  // Location
      { wch: 15 },  // Supplier
      { wch: 12 },  // Purchase Date
      { wch: 15 },  // Warranty
      { wch: 15 },  // Warranty Status
      { wch: 15 },  // Added By
      { wch: 15 },  // Last Modified By
      { wch: 12 },  // Created At
      { wch: 12 },  // Updated At
    ];
    worksheet['!cols'] = columnWidths;

    // Create workbook
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Inventory');

    // Generate filename with current date and category filter
    const dateStr = new Date().toISOString().split('T')[0];
    const categoryLabel = activeTab === 'ALL' ? 'All' : activeTab;
    const filename = `Inventory_${categoryLabel}_${dateStr}.xlsx`;

    // Download the file
    XLSX.writeFile(workbook, filename);
  };

  const headerActions = (
    <div className="flex space-x-3">
      <Button variant="outline" onClick={handleExport}>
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
                
                {/* Status Filter, Sort, and View Mode */}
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

                  {/* Model Filter */}
                  {uniqueModels.length > 0 && (
                    <select
                      value={modelFilter}
                      onChange={(e) => setModelFilter(e.target.value)}
                      className="select-enhanced"
                    >
                      <option value="">All Models</option>
                      {uniqueModels.map(model => (
                        <option key={model} value={model}>
                          {model}
                        </option>
                      ))}
                    </select>
                  )}

                  {/* Sort Dropdown */}
                  <div className="relative">
                    <ArrowUpDown className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="select-enhanced pl-9"
                    >
                      {SORT_OPTIONS.map(option => (
                        <option key={option.key} value={option.key}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  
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
              {(search || statusFilter || modelFilter || sortBy !== 'name-asc') && (
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Filter className="h-4 w-4" />
                    <span>
                      Showing {filteredItems.length} of {activeCategoryStats.count} items
                      {activeTab !== 'ALL' && ` in ${activeCategory?.label}`}
                      {search && ` matching "${search}"`}
                      {statusFilter && ` with status ${statusFilter}`}
                      {modelFilter && ` • Model: ${modelFilter}`}
                      {sortBy !== 'name-asc' && ` • Sorted by ${SORT_OPTIONS.find(o => o.key === sortBy)?.label}`}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setSearch('');
                      setStatusFilter('');
                      setModelFilter('');
                      setSortBy('name-asc');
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
                <ItemsList items={filteredItems} assignmentMap={assignmentMap} isAdmin={isAdmin} onDelete={openDeleteModal} />
              ) : (
                <ItemsGrid items={filteredItems} assignmentMap={assignmentMap} isAdmin={isAdmin} onDelete={openDeleteModal} />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteModal && itemToDelete && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
              <div className="p-6">
                <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full mb-4">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                </div>
                <h3 className="text-lg font-semibold text-center text-gray-900 mb-2">
                  Delete Item
                </h3>
                <p className="text-center text-gray-600 mb-2">
                  Are you sure you want to delete <strong>{itemToDelete.name}</strong>?
                </p>
                <p className="text-center text-sm text-gray-500 mb-6">
                  Serial: {itemToDelete.serial_number} • Category: {itemToDelete.category}
                </p>
                
                <div className="flex justify-center space-x-3">
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setShowDeleteModal(false);
                      setItemToDelete(null);
                    }}
                    disabled={deleting}
                  >
                    Cancel
                  </Button>
                  <Button 
                    variant="primary"
                    onClick={handleDelete}
                    disabled={deleting}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    {deleting ? (
                      <>
                        <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                        Deleting...
                      </>
                    ) : (
                      <>
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete Item
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </DashboardLayout>
    </ProtectedRoute>
  );
};

// Items List View
const ItemsList: React.FC<{ 
  items: Item[]; 
  assignmentMap: Record<number, string>;
  isAdmin: boolean;
  onDelete: (item: Item) => void;
}> = ({ items, assignmentMap, isAdmin, onDelete }) => {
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
              Assigned To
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
              <td className="px-6 py-4 whitespace-nowrap">
                {item.status === 'IN_USE' && assignmentMap[item.id] ? (
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-2">
                      <span className="text-green-700 text-xs font-medium">
                        {assignmentMap[item.id].split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                      </span>
                    </div>
                    <span className="text-sm text-gray-900">{assignmentMap[item.id]}</span>
                  </div>
                ) : (
                  <span className="text-sm text-gray-400">—</span>
                )}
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
                  {isAdmin && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => onDelete(item)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3 w-3 mr-1" />
                      Delete
                    </Button>
                  )}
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
const ItemsGrid: React.FC<{ 
  items: Item[]; 
  assignmentMap: Record<number, string>;
  isAdmin: boolean;
  onDelete: (item: Item) => void;
}> = ({ items, assignmentMap, isAdmin, onDelete }) => {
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

            {/* Show Assigned To for IN_USE items */}
            {item.status === 'IN_USE' && assignmentMap[item.id] && (
              <div className="mb-3 p-2 bg-green-50 rounded-lg">
                <div className="flex items-center">
                  <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center mr-2">
                    <span className="text-green-700 text-xs font-medium">
                      {assignmentMap[item.id].split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">Assigned to</div>
                    <div className="text-sm font-medium text-gray-900 truncate">{assignmentMap[item.id]}</div>
                  </div>
                </div>
              </div>
            )}
            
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
            {isAdmin && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => onDelete(item)}
                className="w-full mt-2 text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3 w-3 mr-1" />
                Delete
              </Button>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default InventoryPage;
