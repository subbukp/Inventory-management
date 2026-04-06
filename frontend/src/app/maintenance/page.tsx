'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import {
  Wrench,
  Plus,
  Search,
  AlertTriangle,
  Clock,
  DollarSign,
  Filter,
  X,
  Send,
  Package,
  CheckCircle
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { itemsApi } from '@/lib/api';
import { Item } from '@/types';

// Maintenance record structure derived from items with MAINTENANCE status
interface MaintenanceRecord {
  id: number;
  item_id: number;
  item_name: string;
  item_serial: string;
  maintenance_type: 'SCHEDULED' | 'REPAIR' | 'INSPECTION' | 'UPGRADE';
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  scheduled_date: string;
  completed_date?: string;
  technician: string;
  description: string;
  cost?: number;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

const MaintenancePage = () => {
  const [maintenanceRecords, setMaintenanceRecords] = useState<MaintenanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  // Schedule Maintenance Modal state
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [availableItems, setAvailableItems] = useState<Item[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [scheduleSearch, setScheduleSearch] = useState('');
  const [sendingToMaintenance, setSendingToMaintenance] = useState<number | null>(null);
  const [completingMaintenance, setCompletingMaintenance] = useState<number | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch all items from API
        const response = await itemsApi.getAll();
        const allItems = response.items || [];
        
        // Filter items that are in maintenance status and convert to maintenance records
        const maintenanceItems = allItems.filter((item: Item) => item.status === 'MAINTENANCE');
        
        // Convert items to maintenance records with simulated data
        const records: MaintenanceRecord[] = maintenanceItems.map((item: Item) => {
          // Simulate maintenance data based on item properties
          const maintenanceTypes: ('SCHEDULED' | 'REPAIR' | 'INSPECTION' | 'UPGRADE')[] = ['SCHEDULED', 'REPAIR', 'INSPECTION', 'UPGRADE'];
          const statuses: ('PENDING' | 'IN_PROGRESS' | 'COMPLETED')[] = ['PENDING', 'IN_PROGRESS'];
          const priorities: ('LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL')[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
          const technicians = ['Tech Support', 'Hardware Team', 'Quality Team', 'Maintenance Crew'];
          
          // Use item ID to consistently generate the same "random" data
          const typeIndex = item.id % maintenanceTypes.length;
          const statusIndex = item.id % statuses.length;
          const priorityIndex = item.id % priorities.length;
          const techIndex = item.id % technicians.length;
          
          // Generate scheduled date (within last 30 days)
          const scheduledDate = new Date();
          scheduledDate.setDate(scheduledDate.getDate() - (item.id % 30));
          
          return {
            id: item.id,
            item_id: item.id,
            item_name: item.name,
            item_serial: item.serial_number,
            maintenance_type: maintenanceTypes[typeIndex],
            status: statuses[statusIndex],
            scheduled_date: scheduledDate.toISOString().split('T')[0],
            technician: technicians[techIndex],
            description: `${maintenanceTypes[typeIndex].toLowerCase()} maintenance for ${item.name}`,
            cost: item.price ? Math.round(item.price * 0.1) : undefined, // 10% of item price as maintenance cost
            priority: priorities[priorityIndex],
            category: item.category,
            brand: item.brand,
            location: item.location,
          };
        });
        
        setMaintenanceRecords(records);
        setLastUpdated(new Date());
        
      } catch (error) {
        console.error('Error fetching maintenance data:', error);
        setMaintenanceRecords([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Auto-refresh every 30 seconds for real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      const fetchMaintenanceData = async () => {
        try {
          // Fetch all items from API
          const response = await itemsApi.getAll();
          const allItems = response.items || [];
          
          // Filter items that are in maintenance status and convert to maintenance records
          const maintenanceItems = allItems.filter((item: Item) => item.status === 'MAINTENANCE');
          
          // Convert items to maintenance records with simulated data
          const records: MaintenanceRecord[] = maintenanceItems.map((item: Item) => {
            // Simulate maintenance data based on item properties
            const maintenanceTypes: ('SCHEDULED' | 'REPAIR' | 'INSPECTION' | 'UPGRADE')[] = ['SCHEDULED', 'REPAIR', 'INSPECTION', 'UPGRADE'];
            const statuses: ('PENDING' | 'IN_PROGRESS' | 'COMPLETED')[] = ['PENDING', 'IN_PROGRESS'];
            const priorities: ('LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL')[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
            const technicians = ['Tech Support', 'Hardware Team', 'Quality Team', 'Maintenance Crew'];
            
            // Use item ID to consistently generate the same "random" data
            const typeIndex = item.id % maintenanceTypes.length;
            const statusIndex = item.id % statuses.length;
            const priorityIndex = item.id % priorities.length;
            const techIndex = item.id % technicians.length;
            
            // Generate scheduled date (within last 30 days)
            const scheduledDate = new Date();
            scheduledDate.setDate(scheduledDate.getDate() - (item.id % 30));
            
            return {
              id: item.id,
              item_id: item.id,
              item_name: item.name,
              item_serial: item.serial_number,
              maintenance_type: maintenanceTypes[typeIndex],
              status: statuses[statusIndex],
              scheduled_date: scheduledDate.toISOString().split('T')[0],
              technician: technicians[techIndex],
              description: `${maintenanceTypes[typeIndex].toLowerCase()} maintenance for ${item.name}`,
              cost: item.price ? Math.round(item.price * 0.1) : undefined, // 10% of item price as maintenance cost
              priority: priorities[priorityIndex],
              category: item.category,
              brand: item.brand,
              location: item.location,
            };
          });
          
          setMaintenanceRecords(records);
          setLastUpdated(new Date());
          
        } catch (error) {
          console.error('Error refreshing maintenance data:', error);
        }
      };

      if (!loading) {
        fetchMaintenanceData();
      }
    }, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, [loading]);

  // Manual refresh function
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      // Fetch all items from API
      const response = await itemsApi.getAll();
      const allItems = response.items || [];
      
      // Filter items that are in maintenance status and convert to maintenance records
      const maintenanceItems = allItems.filter((item: Item) => item.status === 'MAINTENANCE');
      
      // Convert items to maintenance records with simulated data
      const records: MaintenanceRecord[] = maintenanceItems.map((item: Item) => {
        // Simulate maintenance data based on item properties
        const maintenanceTypes: ('SCHEDULED' | 'REPAIR' | 'INSPECTION' | 'UPGRADE')[] = ['SCHEDULED', 'REPAIR', 'INSPECTION', 'UPGRADE'];
        const statuses: ('PENDING' | 'IN_PROGRESS' | 'COMPLETED')[] = ['PENDING', 'IN_PROGRESS'];
        const priorities: ('LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL')[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
        const technicians = ['Tech Support', 'Hardware Team', 'Quality Team', 'Maintenance Crew'];
        
        // Use item ID to consistently generate the same "random" data
        const typeIndex = item.id % maintenanceTypes.length;
        const statusIndex = item.id % statuses.length;
        const priorityIndex = item.id % priorities.length;
        const techIndex = item.id % technicians.length;
        
        // Generate scheduled date (within last 30 days)
        const scheduledDate = new Date();
        scheduledDate.setDate(scheduledDate.getDate() - (item.id % 30));
        
        return {
          id: item.id,
          item_id: item.id,
          item_name: item.name,
          item_serial: item.serial_number,
          maintenance_type: maintenanceTypes[typeIndex],
          status: statuses[statusIndex],
          scheduled_date: scheduledDate.toISOString().split('T')[0],
          technician: technicians[techIndex],
          description: `${maintenanceTypes[typeIndex].toLowerCase()} maintenance for ${item.name}`,
          cost: item.price ? Math.round(item.price * 0.1) : undefined, // 10% of item price as maintenance cost
          priority: priorities[priorityIndex],
          category: item.category,
          brand: item.brand,
          location: item.location,
        };
      });
      
      setMaintenanceRecords(records);
      setLastUpdated(new Date());
      
    } catch (error) {
      console.error('Error refreshing maintenance data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  // Open schedule modal and fetch non-maintenance items
  const openScheduleModal = async () => {
    setShowScheduleModal(true);
    setLoadingItems(true);
    setScheduleSearch('');
    try {
      const response = await itemsApi.getAll();
      const allItems = response.items || [];
      // Show items that are NOT in maintenance (candidates to send to maintenance)
      const nonMaintenanceItems = allItems.filter(
        (item: Item) => item.status !== 'MAINTENANCE' && item.status !== 'RETIRED' && !item.is_deleted
      );
      setAvailableItems(nonMaintenanceItems);
    } catch (error) {
      console.error('Error fetching items:', error);
      setAvailableItems([]);
    } finally {
      setLoadingItems(false);
    }
  };

  // Send an item to maintenance
  const handleSendToMaintenance = async (item: Item) => {
    setSendingToMaintenance(item.id);
    try {
      await itemsApi.update(item.id, { status: 'MAINTENANCE' });
      // Remove from available list
      setAvailableItems(prev => prev.filter(i => i.id !== item.id));
      // Refresh maintenance records
      await handleRefresh();
    } catch (error) {
      console.error('Error sending item to maintenance:', error);
    } finally {
      setSendingToMaintenance(null);
    }
  };

  // Mark maintenance as done — move item back to AVAILABLE
  const handleCompleteMaintenance = async (record: MaintenanceRecord) => {
    setCompletingMaintenance(record.item_id);
    try {
      await itemsApi.update(record.item_id, { status: 'AVAILABLE' });
      await handleRefresh();
    } catch (error) {
      console.error('Error completing maintenance:', error);
    } finally {
      setCompletingMaintenance(null);
    }
  };

  const filteredAvailableItems = availableItems.filter(item => {
    if (scheduleSearch === '') return true;
    const q = scheduleSearch.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.serial_number.toLowerCase().includes(q) ||
      (item.category || '').toLowerCase().includes(q) ||
      (item.brand || '').toLowerCase().includes(q)
    );
  });

  const getItemStatusBadge = (status: string) => {
    const classes: Record<string, string> = {
      'AVAILABLE': 'badge-available',
      'IN_USE': 'badge-in-use',
      'DAMAGED': 'badge-damaged',
    };
    return classes[status] || 'badge-retired';
  };

  const filteredRecords = maintenanceRecords.filter(record => {
    const matchesSearch = search === '' || 
      record.item_name.toLowerCase().includes(search.toLowerCase()) ||
      record.item_serial.toLowerCase().includes(search.toLowerCase()) ||
      record.technician.toLowerCase().includes(search.toLowerCase());
    
    const matchesStatus = statusFilter === '' || record.status === statusFilter;
    const matchesPriority = priorityFilter === '' || record.priority === priorityFilter;
    
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const stats = React.useMemo(() => {
    const total = maintenanceRecords.length;
    const pending = maintenanceRecords.filter(r => r.status === 'PENDING').length;
    const inProgress = maintenanceRecords.filter(r => r.status === 'IN_PROGRESS').length;
    const completed = maintenanceRecords.filter(r => r.status === 'COMPLETED').length;
    const totalCost = maintenanceRecords.reduce((sum, r) => sum + (r.cost || 0), 0);
    
    return { total, pending, inProgress, completed, totalCost };
  }, [maintenanceRecords]);

  const headerActions = (
    <div className="flex space-x-3">
      <Button 
        variant="outline"
        onClick={handleRefresh}
        disabled={refreshing}
      >
        <Filter className="mr-2 h-4 w-4" />
        {refreshing ? 'Refreshing...' : 'Refresh'}
      </Button>
      <Button variant="outline">
        <Filter className="mr-2 h-4 w-4" />
        Export Report
      </Button>
      <Button variant="primary" onClick={openScheduleModal}>
        <Plus className="mr-2 h-4 w-4" />
        Schedule Maintenance
      </Button>
    </div>
  );

  const getStatusBadgeClass = (status: string) => {
    const classes = {
      'PENDING': 'badge-maintenance',
      'IN_PROGRESS': 'badge-in-use',
      'COMPLETED': 'badge-available',
      'CANCELLED': 'badge-retired',
    };
    return classes[status as keyof typeof classes] || 'badge-retired';
  };

  const getPriorityBadgeClass = (priority: string) => {
    const classes = {
      'CRITICAL': 'badge-damaged',
      'HIGH': 'badge-maintenance',
      'MEDIUM': 'badge-in-use',
      'LOW': 'badge-available',
    };
    return classes[priority as keyof typeof classes] || 'badge-retired';
  };

  return (
    <ProtectedRoute>
      <DashboardLayout 
        title="Maintenance" 
        subtitle={`${stats.total} records • ${stats.pending} pending • ${formatCurrency(stats.totalCost)} total cost${lastUpdated ? ` • Updated ${lastUpdated.toLocaleTimeString()}` : ''}`}
        headerActions={headerActions}
      >
        <div className="space-y-8">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <Card className="stats-card-compact animate-fade-in">
              <div className="flex items-center justify-between mb-5">
                <div className="stats-title">Total Records</div>
                <div className="p-2.5 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl">
                  <Wrench className="h-6 w-6 text-blue-600" />
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="stats-value-large">{stats.total}</div>
              </div>
            </Card>

            <Card className="stats-card-compact animate-fade-in">
              <div className="flex items-center justify-between mb-5">
                <div className="stats-title">Pending</div>
                <div className="p-2.5 bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl">
                  <Clock className="h-6 w-6 text-yellow-600" />
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="stats-value-large">{stats.pending}</div>
              </div>
            </Card>

            <Card className="stats-card-compact animate-fade-in">
              <div className="flex items-center justify-between mb-5">
                <div className="stats-title">In Progress</div>
                <div className="p-2.5 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl">
                  <AlertTriangle className="h-6 w-6 text-blue-600" />
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="stats-value-large">{stats.inProgress}</div>
              </div>
            </Card>

            <Card className="stats-card-compact animate-fade-in">
              <div className="flex items-center justify-between mb-5">
                <div className="stats-title">Total Cost</div>
                <div className="p-2.5 bg-gradient-to-br from-green-50 to-green-100 rounded-xl">
                  <DollarSign className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="stats-value-large">{formatCurrency(stats.totalCost)}</div>
              </div>
            </Card>
          </div>

          {/* Search and Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search maintenance records..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="input-enhanced pl-12 pr-4 w-full"
                    />
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="select-enhanced"
                  >
                    <option value="">All Status</option>
                    <option value="PENDING">Pending</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                  
                  <select
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value)}
                    className="select-enhanced"
                  >
                    <option value="">All Priority</option>
                    <option value="CRITICAL">Critical</option>
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Maintenance Records */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h2 className="heading-enhanced text-2xl flex items-center">
                  <Wrench className="h-6 w-6 mr-3" />
                  Maintenance Records ({filteredRecords.length})
                </h2>
              </div>
            </CardHeader>
            
            <CardContent className="p-0">
              {loading ? (
                <div className="p-8 text-center">
                  <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading maintenance records...</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredRecords.map((record) => (
                    <div key={record.id} className="list-item-enhanced">
                      <div className="list-item-content">
                        <div className="icon-container bg-gradient-to-br from-orange-500 to-red-600 w-12 h-12 mr-4">
                          <Wrench className="h-6 w-6 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-3">
                            <span className="font-semibold text-gray-900">{record.item_name}</span>
                            <span className="text-gray-400">•</span>
                            <span className="text-sm text-gray-600">{record.item_serial}</span>
                            <span className="text-gray-400">•</span>
                            <span className="text-sm text-gray-500">{record.maintenance_type}</span>
                            <span className="text-gray-400">•</span>
                            <span className="text-sm text-gray-500">{record.technician}</span>
                          </div>
                          <div className="text-sm text-gray-600 mt-1 truncate">{record.description}</div>
                        </div>
                      </div>
                      <div className="list-item-meta">
                        {record.cost && (
                          <span className="font-bold text-lg text-gray-900">{formatCurrency(record.cost)}</span>
                        )}
                        <span className={`badge-enhanced ${getPriorityBadgeClass(record.priority)}`}>
                          {record.priority}
                        </span>
                        <span className={`badge-enhanced ${getStatusBadgeClass(record.status)}`}>
                          {record.status}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCompleteMaintenance(record)}
                          loading={completingMaintenance === record.item_id}
                          disabled={completingMaintenance !== null}
                        >
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Mark Done
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Schedule Maintenance Modal */}
        {showScheduleModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowScheduleModal(false)} />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[80vh] flex flex-col mx-4">
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 flex items-center">
                    <Package className="h-5 w-5 mr-2 text-indigo-600" />
                    Schedule Maintenance
                  </h2>
                  <p className="text-sm text-gray-500 mt-1">
                    Select items to send to maintenance ({filteredAvailableItems.length} items available)
                  </p>
                </div>
                <button
                  onClick={() => setShowScheduleModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>

              {/* Search */}
              <div className="p-4 border-b border-gray-100">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by name, serial number, category, or brand..."
                    value={scheduleSearch}
                    onChange={(e) => setScheduleSearch(e.target.value)}
                    className="input-enhanced pl-12 pr-4 w-full"
                  />
                </div>
              </div>

              {/* Items List */}
              <div className="flex-1 overflow-y-auto p-4">
                {loadingItems ? (
                  <div className="p-8 text-center">
                    <div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading inventory items...</p>
                  </div>
                ) : filteredAvailableItems.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <Package className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                    <p className="font-medium">No items available for maintenance</p>
                    <p className="text-sm mt-1">All items are either already in maintenance or retired.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredAvailableItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-4 rounded-xl border border-gray-200 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all"
                      >
                        <div className="flex items-center flex-1 min-w-0">
                          <div className="icon-container bg-gradient-to-br from-indigo-500 to-purple-600 w-10 h-10 mr-3">
                            <Wrench className="h-5 w-5 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2">
                              <span className="font-semibold text-gray-900">{item.name}</span>
                              <span className={`badge-enhanced ${getItemStatusBadge(item.status)}`}>
                                {item.status}
                              </span>
                            </div>
                            <div className="text-sm text-gray-500 flex items-center space-x-2 mt-0.5">
                              <span>{item.serial_number}</span>
                              <span className="text-gray-300">•</span>
                              <span>{item.category}</span>
                              {item.brand && (
                                <>
                                  <span className="text-gray-300">•</span>
                                  <span>{item.brand}</span>
                                </>
                              )}
                              {item.location && (
                                <>
                                  <span className="text-gray-300">•</span>
                                  <span>{item.location}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleSendToMaintenance(item)}
                          loading={sendingToMaintenance === item.id}
                          disabled={sendingToMaintenance !== null}
                        >
                          <Send className="h-3.5 w-3.5 mr-1.5" />
                          Send to Maintenance
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-gray-200 flex justify-end">
                <Button variant="outline" onClick={() => setShowScheduleModal(false)}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}
      </DashboardLayout>
    </ProtectedRoute>
  );
};

export default MaintenancePage;
