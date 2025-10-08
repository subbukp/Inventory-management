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
  CheckCircle,
  Package,
  Calendar,
  User,
  DollarSign,
  Filter,
  Eye
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import Link from 'next/link';

// Mock maintenance record structure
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
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Mock maintenance records
        setMaintenanceRecords([
          {
            id: 1,
            item_id: 1,
            item_name: 'Dell Laptop XPS 13',
            item_serial: 'DL-001',
            maintenance_type: 'SCHEDULED',
            status: 'PENDING',
            scheduled_date: '2024-02-01',
            technician: 'Tech Support',
            description: 'Regular maintenance and cleaning',
            priority: 'MEDIUM',
          },
          {
            id: 2,
            item_id: 2,
            item_name: 'HP Monitor 24"',
            item_serial: 'HP-MON-001',
            maintenance_type: 'REPAIR',
            status: 'IN_PROGRESS',
            scheduled_date: '2024-01-20',
            technician: 'Hardware Team',
            description: 'Screen flickering issue',
            cost: 2500,
            priority: 'HIGH',
          },
          {
            id: 3,
            item_id: 3,
            item_name: 'MacBook Air',
            item_serial: 'MBA-001',
            maintenance_type: 'INSPECTION',
            status: 'COMPLETED',
            scheduled_date: '2024-01-15',
            completed_date: '2024-01-16',
            technician: 'Quality Team',
            description: 'Annual inspection completed',
            cost: 500,
            priority: 'LOW',
          },
        ]);
        
      } catch (error) {
        console.error('Error fetching maintenance data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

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
      <Button variant="outline">
        <Filter className="mr-2 h-4 w-4" />
        Export Report
      </Button>
      <Button variant="primary">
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
        subtitle={`${stats.total} records • ${stats.pending} pending • ${formatCurrency(stats.totalCost)} total cost`}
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
                        <Button variant="outline" size="sm">
                          <Eye className="h-3 w-3 mr-1" />
                          View
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
};

export default MaintenancePage;
