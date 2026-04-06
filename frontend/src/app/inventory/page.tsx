'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent } from '@/components/ui/Card';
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
  AlertTriangle,
  MoreVertical,
  X,
  SlidersHorizontal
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
  
  // Mobile filter panel
  const [showFilters, setShowFilters] = useState(false);

  const isAdmin = user?.permissions?.can_delete_items || false;
  const canEdit = user?.permissions?.can_edit_items || false;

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
      'Assigned To Project': item.assigned_to_project || '',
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
    <div className="flex space-x-2 sm:space-x-3">
      <Button variant="outline" onClick={handleExport} className="hidden sm:flex">
        <Download className="mr-2 h-4 w-4" />
        Export
      </Button>
      <Button variant="outline" onClick={handleExport} className="sm:hidden p-2">
        <Download className="h-4 w-4" />
      </Button>
      <Link href="/inventory/create" className="hidden sm:block">
        <Button variant="primary">
          <Plus className="mr-2 h-4 w-4" />
          Add New Item
        </Button>
      </Link>
      <Link href="/inventory/create" className="sm:hidden">
        <Button variant="primary" className="p-2">
          <Plus className="h-4 w-4" />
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
        <div className="space-y-4 sm:space-y-6">
          {/* Category Tabs */}
          <div className="overflow-hidden">
            <nav 
              className="flex gap-2 px-1 py-2 overflow-x-auto scrollbar-none -mx-1" 
              aria-label="Tabs"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {CATEGORIES.map((category) => {
                const stats = categoryStats[category.key] || { count: 0, value: 0, available: 0 };
                const isActive = activeTab === category.key;
                
                return (
                  <button
                    key={category.key}
                    onClick={() => setActiveTab(category.key)}
                    className={`whitespace-nowrap flex-shrink-0 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isActive 
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-200' 
                        : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                    }`}
                  >
                    <span className="hidden sm:inline">{category.label}</span>
                    <span className="sm:hidden">{category.key === 'ALL' ? 'All' : category.label.split(' ')[0]}</span>
                    <span className={`ml-1.5 inline-flex items-center justify-center min-w-[20px] px-1.5 py-0.5 rounded-full text-xs font-semibold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {stats.count}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Search and Filters */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 sm:p-4">
            <div className="flex flex-col gap-3">
              {/* Search Row */}
              <div className="flex gap-2">
                {/* Search */}
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by name, serial..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border-0 rounded-xl text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                  />
                </div>
                
                {/* Mobile Filter Toggle */}
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`lg:hidden flex items-center justify-center w-11 h-11 rounded-xl transition-all ${
                    showFilters || statusFilter || modelFilter || sortBy !== 'name-asc'
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
                      : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>
                
                {/* View Mode Toggle */}
                <div className="flex bg-gray-50 rounded-xl p-1">
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 rounded-lg transition-all ${
                      viewMode === 'list' 
                        ? 'bg-white text-blue-600 shadow-sm' 
                        : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 rounded-lg transition-all ${
                      viewMode === 'grid' 
                        ? 'bg-white text-blue-600 shadow-sm' 
                        : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    <Grid3X3 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              
              {/* Desktop Filters */}
              <div className="hidden lg:flex gap-2 flex-wrap">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 bg-gray-50 border-0 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="">All Status</option>
                  <option value="AVAILABLE">Available</option>
                  <option value="IN_USE">In Use</option>
                  <option value="MAINTENANCE">Maintenance</option>
                  <option value="RETIRED">Retired</option>
                  <option value="DAMAGED">Damaged</option>
                </select>

                {uniqueModels.length > 0 && (
                  <select
                    value={modelFilter}
                    onChange={(e) => setModelFilter(e.target.value)}
                    className="px-3 py-2 bg-gray-50 border-0 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="">All Models</option>
                    {uniqueModels.map(model => (
                      <option key={model} value={model}>
                        {model}
                      </option>
                    ))}
                  </select>
                )}

                <div className="relative">
                  <ArrowUpDown className="absolute left-3 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-gray-400 pointer-events-none" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="pl-9 pr-3 py-2 bg-gray-50 border-0 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    {SORT_OPTIONS.map(option => (
                      <option key={option.key} value={option.key}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              
              {/* Mobile Filter Panel */}
              {showFilters && (
                <div className="lg:hidden bg-gray-50 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-gray-900">Filters</span>
                    <button
                      onClick={() => setShowFilters(false)}
                      className="p-1.5 hover:bg-gray-200 rounded-lg transition-colors"
                    >
                      <X className="h-4 w-4 text-gray-500" />
                    </button>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1.5">Status</label>
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">All Status</option>
                        <option value="AVAILABLE">Available</option>
                        <option value="IN_USE">In Use</option>
                        <option value="MAINTENANCE">Maintenance</option>
                        <option value="RETIRED">Retired</option>
                        <option value="DAMAGED">Damaged</option>
                      </select>
                    </div>
                    
                    {uniqueModels.length > 0 && (
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1.5">Model</label>
                        <select
                          value={modelFilter}
                          onChange={(e) => setModelFilter(e.target.value)}
                          className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">All Models</option>
                          {uniqueModels.map(model => (
                            <option key={model} value={model}>
                              {model}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1.5">Sort By</label>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortOption)}
                        className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {SORT_OPTIONS.map(option => (
                          <option key={option.key} value={option.key}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  
                  {(statusFilter || modelFilter || sortBy !== 'name-asc') && (
                    <button
                      onClick={() => {
                        setStatusFilter('');
                        setModelFilter('');
                        setSortBy('name-asc');
                      }}
                      className="w-full text-sm text-blue-600 font-medium py-2 mt-2"
                    >
                      Clear all filters
                    </button>
                  )}
                </div>
              )}
            </div>
            
            {/* Active Filters Bar */}
            {(search || statusFilter || modelFilter || sortBy !== 'name-asc') && (
              <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Filter className="h-3.5 w-3.5" />
                  <span>{filteredItems.length} results</span>
                  {statusFilter && (
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full">{statusFilter}</span>
                  )}
                </div>
                <button
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('');
                    setModelFilter('');
                    setSortBy('name-asc');
                  }}
                  className="text-xs text-blue-600 font-medium hover:text-blue-800"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          {/* Error Display */}
          {error && (
            <Card className="border-red-200 bg-red-50">
              <CardContent className="p-4">
                <p className="text-red-600">{error}</p>
              </CardContent>
            </Card>
          )}

          {/* Items Display */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            {/* Header - Hidden on mobile for cleaner look */}
            <div className="hidden sm:flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">
                {activeCategory?.label || 'Items'}
                <span className="ml-2 text-gray-400 font-normal">({filteredItems.length})</span>
              </h2>
              
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span className="text-gray-600">{formatCurrency(activeCategoryStats.value)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                  <span className="text-gray-600">{activeCategoryStats.available} available</span>
                </div>
              </div>
            </div>
            
            <div>
              {loading ? (
                <div className="p-12 text-center">
                  <div className="w-10 h-10 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-500 text-sm">Loading inventory...</p>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Package className="h-8 w-8 text-gray-300" />
                  </div>
                  <h3 className="text-base font-semibold text-gray-900 mb-1">
                    {items.length === 0 ? 'No items yet' : 'No matches found'}
                  </h3>
                  <p className="text-sm text-gray-500 mb-4 max-w-xs mx-auto">
                    {items.length === 0 
                      ? 'Add your first inventory item to get started.'
                      : 'Try adjusting your search or filters.'
                    }
                  </p>
                  {items.length === 0 && (
                    <Link href="/inventory/create">
                      <Button variant="primary" className="shadow-md shadow-blue-200">
                        <Plus className="mr-2 h-4 w-4" />
                        Add Item
                      </Button>
                    </Link>
                  )}
                </div>
              ) : viewMode === 'list' ? (
                <ItemsList items={filteredItems} assignmentMap={assignmentMap} isAdmin={isAdmin} canEdit={canEdit} onDelete={openDeleteModal} />
              ) : (
                <ItemsGrid items={filteredItems} assignmentMap={assignmentMap} isAdmin={isAdmin} canEdit={canEdit} onDelete={openDeleteModal} />
              )}
            </div>
          </div>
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

// Action Menu Component
const ActionMenu: React.FC<{
  item: Item;
  canEdit: boolean;
  isAdmin: boolean;
  onDelete: (item: Item) => void;
}> = ({ item, canEdit, isAdmin, onDelete }) => {
  const [isOpen, setIsOpen] = useState(false);
  
  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
      >
        <MoreVertical className="h-4 w-4 text-gray-500" />
      </button>
      
      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 top-full mt-1 w-40 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-20">
            <Link 
              href={`/inventory/${item.id}`}
              className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              onClick={() => setIsOpen(false)}
            >
              <Eye className="h-4 w-4" />
              View Details
            </Link>
            {canEdit && (
              <Link 
                href={`/inventory/${item.id}/edit`}
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                onClick={() => setIsOpen(false)}
              >
                <Edit className="h-4 w-4" />
                Edit Item
              </Link>
            )}
            {isAdmin && (
              <button
                onClick={() => {
                  setIsOpen(false);
                  onDelete(item);
                }}
                className="flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 w-full text-left"
              >
                <Trash2 className="h-4 w-4" />
                Delete Item
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
};

// Mobile Card Item Component
const MobileItemCard: React.FC<{
  item: Item;
  assignmentMap: Record<number, string>;
  canEdit: boolean;
  isAdmin: boolean;
  onDelete: (item: Item) => void;
}> = ({ item, assignmentMap, canEdit, isAdmin, onDelete }) => {
  const statusColors: Record<string, string> = {
    'AVAILABLE': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'IN_USE': 'bg-blue-50 text-blue-700 border-blue-200',
    'MAINTENANCE': 'bg-amber-50 text-amber-700 border-amber-200',
    'DAMAGED': 'bg-red-50 text-red-700 border-red-200',
    'RETIRED': 'bg-gray-50 text-gray-600 border-gray-200',
  };

  return (
    <Link href={`/inventory/${item.id}`} className="block">
      <div className="bg-white border border-gray-100 rounded-xl p-4">
        <div className="flex items-start gap-3">
          {/* Icon */}
          <div className="w-11 h-11 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <Package className="h-5 w-5 text-blue-600" />
          </div>
          
          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-semibold text-gray-900 truncate text-[15px]">{item.name}</h3>
                <p className="text-xs text-gray-500 truncate mt-0.5">{item.serial_number}</p>
              </div>
              <span className={`inline-flex px-2 py-0.5 text-[10px] font-semibold rounded-full border flex-shrink-0 ${statusColors[item.status] || statusColors['RETIRED']}`}>
                {item.status.replace('_', ' ')}
              </span>
            </div>
            
            {/* Meta info row */}
            <div className="flex items-center gap-3 mt-2">
              <span className="text-xs text-gray-400 bg-gray-50 px-2 py-0.5 rounded">{item.category}</span>
              {item.brand && (
                <span className="text-xs text-gray-400 truncate">{item.brand}</span>
              )}
            </div>
            
            {/* Assigned to */}
            {item.status === 'IN_USE' && assignmentMap[item.id] && (
              <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-50">
                <div className="w-5 h-5 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-emerald-700 text-[9px] font-bold">
                    {assignmentMap[item.id].split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                  </span>
                </div>
                <span className="text-xs text-gray-600 truncate">{assignmentMap[item.id]}</span>
              </div>
            )}

            {/* Project */}
            {item.assigned_to_project && (
              <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-50">
                <span className="text-xs font-medium text-purple-700 truncate">{item.assigned_to_project}</span>
              </div>
            )}
          </div>
          
          {/* Action menu */}
          <div onClick={(e) => e.preventDefault()}>
            <ActionMenu item={item} canEdit={canEdit} isAdmin={isAdmin} onDelete={onDelete} />
          </div>
        </div>
      </div>
    </Link>
  );
};

// Items List View
const ItemsList: React.FC<{ 
  items: Item[]; 
  assignmentMap: Record<number, string>;
  isAdmin: boolean;
  canEdit: boolean;
  onDelete: (item: Item) => void;
}> = ({ items, assignmentMap, isAdmin, canEdit, onDelete }) => {
  return (
    <>
      {/* Mobile: Card-based list */}
      <div className="md:hidden divide-y divide-gray-50 px-3 py-2">
        {items.map((item) => (
          <div key={item.id} className="py-2">
            <MobileItemCard 
              item={item} 
              assignmentMap={assignmentMap}
              canEdit={canEdit}
              isAdmin={isAdmin}
              onDelete={onDelete}
            />
          </div>
        ))}
      </div>

      {/* Desktop: Table view */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50/80 border-b border-gray-100">
            <tr>
              <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Item
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Category
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Assigned To
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Project
              </th>
              <th className="px-6 py-3.5 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {items.map((item) => (
              <tr key={item.id}>
                <td className="px-6 py-4">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl flex items-center justify-center mr-4 flex-shrink-0">
                      <Package className="h-5 w-5 text-blue-600" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-gray-900">{item.name}</div>
                      <div className="text-sm text-gray-500">{item.serial_number}</div>
                      {item.brand && (
                        <div className="text-xs text-gray-400 mt-0.5">
                          {item.brand} {item.model && `• ${item.model}`}
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="inline-flex px-2.5 py-1 text-xs font-medium rounded-lg bg-gray-100 text-gray-700">
                    {item.category}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex px-2.5 py-1 text-xs font-semibold rounded-lg ${
                    item.status === 'AVAILABLE' ? 'bg-emerald-50 text-emerald-700' :
                    item.status === 'IN_USE' ? 'bg-blue-50 text-blue-700' :
                    item.status === 'MAINTENANCE' ? 'bg-amber-50 text-amber-700' :
                    item.status === 'DAMAGED' ? 'bg-red-50 text-red-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {item.status.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-6 py-4">
                  {item.status === 'IN_USE' && assignmentMap[item.id] ? (
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center mr-2.5 flex-shrink-0">
                        <span className="text-emerald-700 text-xs font-bold">
                          {assignmentMap[item.id].split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                        </span>
                      </div>
                      <span className="text-sm text-gray-700">{assignmentMap[item.id]}</span>
                    </div>
                  ) : (
                    <span className="text-sm text-gray-300">—</span>
                  )}
                </td>
                <td className="px-6 py-4">
                  {item.assigned_to_project ? (
                    <span className="inline-flex px-2.5 py-1 text-xs font-medium rounded-lg bg-purple-50 text-purple-700">
                      {item.assigned_to_project}
                    </span>
                  ) : (
                    <span className="text-sm text-gray-300">—</span>
                  )}
                </td>
                <td className="px-6 py-4 text-right">
                  <ActionMenu item={item} canEdit={canEdit} isAdmin={isAdmin} onDelete={onDelete} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
};

// Items Grid View
const ItemsGrid: React.FC<{ 
  items: Item[]; 
  assignmentMap: Record<number, string>;
  isAdmin: boolean;
  canEdit: boolean;
  onDelete: (item: Item) => void;
}> = ({ items, assignmentMap, isAdmin, canEdit, onDelete }) => {
  const statusColors: Record<string, string> = {
    'AVAILABLE': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'IN_USE': 'bg-blue-50 text-blue-700 border-blue-200',
    'MAINTENANCE': 'bg-amber-50 text-amber-700 border-amber-200',
    'DAMAGED': 'bg-red-50 text-red-700 border-red-200',
    'RETIRED': 'bg-gray-50 text-gray-600 border-gray-200',
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 p-3 sm:p-5">
      {items.map((item) => (
        <Link key={item.id} href={`/inventory/${item.id}`} className="block">
          <div className="bg-white border border-gray-100 rounded-xl p-4">
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
              <div className="w-11 h-11 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl flex items-center justify-center">
                <Package className="h-5 w-5 text-blue-600" />
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${statusColors[item.status] || statusColors['RETIRED']}`}>
                  {item.status.replace('_', ' ')}
                </span>
                <div onClick={(e) => e.preventDefault()}>
                  <ActionMenu item={item} canEdit={canEdit} isAdmin={isAdmin} onDelete={onDelete} />
                </div>
              </div>
            </div>
            
            {/* Content */}
            <div className="mb-3">
              <h3 className="font-semibold text-gray-900 truncate text-[15px]">{item.name}</h3>
              <p className="text-xs text-gray-500 truncate mt-0.5">{item.serial_number}</p>
              {item.brand && (
                <p className="text-xs text-gray-400 truncate mt-0.5">{item.brand} {item.model}</p>
              )}
            </div>

            {/* Assigned To */}
            {item.status === 'IN_USE' && assignmentMap[item.id] && (
              <div className="mb-3 flex items-center gap-2 p-2 bg-emerald-50/50 rounded-lg">
                <div className="w-6 h-6 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-emerald-700 text-[9px] font-bold">
                    {assignmentMap[item.id].split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                  </span>
                </div>
                <span className="text-xs text-gray-700 truncate">{assignmentMap[item.id]}</span>
              </div>
            )}

            {/* Project */}
            {item.assigned_to_project && (
              <div className="mb-3 flex items-center gap-2 p-2 bg-purple-50/50 rounded-lg">
                <span className="text-xs font-medium text-purple-700 truncate">{item.assigned_to_project}</span>
              </div>
            )}

            {/* Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-gray-50">
              <span className="text-xs text-gray-400 bg-gray-50 px-2 py-0.5 rounded">{item.category}</span>
              <span className="text-xs text-gray-500">Qty: {item.quantity}</span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
};

export default InventoryPage;

