'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { 
  BarChart3, 
  Search, 
  Filter, 
  Download,
  Eye,
  Package,
  Calendar,
  Activity,
  AlertCircle,
  CheckCircle,
  Edit,
  Trash2,
  Plus,
  UserCheck,
  Lock
} from 'lucide-react';
import { logsApi } from '@/lib/api';

// Audit log structure matching backend response
interface AuditLog {
  id: number;
  user_id: number;
  user_username: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'ASSIGN' | 'RETURN' | 'LOGIN' | 'LOGOUT' | 'EXPORT' | 'IMPORT';
  object_type: string;
  object_id: string;
  object_name?: string;
  description: string;
  old_values?: Record<string, unknown>;
  new_values?: Record<string, unknown>;
  ip_address?: string;
  user_agent?: string;
  request_url?: string;
  additional_data?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

// API filters type
interface LogFilters {
  page: number;
  page_size: number;
  action?: string;
  object_type?: string;
}

const LogsPage = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [objectFilter, setObjectFilter] = useState('');

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        setLoading(true);
        
        // Build filters for API call
        const filters: LogFilters = {
          page: 1,
          page_size: 50,
        };
        
        if (actionFilter) filters.action = actionFilter;
        if (objectFilter) filters.object_type = objectFilter;
        
        // Fetch real audit logs from API
        const response = await logsApi.getAll(filters);
        
        setLogs(response.logs || []);
        setLastUpdated(new Date());
        
      } catch (error) {
        console.error('Error fetching logs:', error);
        setLogs([]);
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();
  }, [actionFilter, objectFilter]);

  // Auto-refresh every 30 seconds for real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      const refreshLogs = async () => {
        try {
          // Build filters for API call
          const filters: LogFilters = {
            page: 1,
            page_size: 50,
          };
          
          if (actionFilter) filters.action = actionFilter;
          if (objectFilter) filters.object_type = objectFilter;
          
          // Fetch real audit logs from API
          const response = await logsApi.getAll(filters);
          
          setLogs(response.logs || []);
          setLastUpdated(new Date());
          
        } catch (error) {
          console.error('Error refreshing logs:', error);
        }
      };

      if (!loading) {
        refreshLogs();
      }
    }, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, [loading, actionFilter, objectFilter]);

  // Manual refresh function
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      // Build filters for API call
      const filters: LogFilters = {
        page: 1,
        page_size: 50,
      };
      
      if (actionFilter) filters.action = actionFilter;
      if (objectFilter) filters.object_type = objectFilter;
      
      // Fetch real audit logs from API
      const response = await logsApi.getAll(filters);
      
      setLogs(response.logs || []);
      setLastUpdated(new Date());
      
    } catch (error) {
      console.error('Error refreshing logs:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = search === '' || 
      log.user_username.toLowerCase().includes(search.toLowerCase()) ||
      (log.object_name && log.object_name.toLowerCase().includes(search.toLowerCase())) ||
      log.description.toLowerCase().includes(search.toLowerCase()) ||
      log.object_type.toLowerCase().includes(search.toLowerCase()) ||
      log.object_id.toLowerCase().includes(search.toLowerCase());
    
    return matchesSearch;
  });

  const stats = React.useMemo(() => {
    const total = logs.length;
    const today = logs.filter(l => new Date(l.created_at).toDateString() === new Date().toDateString()).length;
    const successful = logs.length; // All logs in response are successful (failed ones might not be stored)
    const failed = 0; // Backend doesn't track failed operations in audit logs
    
    return { total, today, successful, failed };
  }, [logs]);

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
        <Download className="mr-2 h-4 w-4" />
        Export Logs
      </Button>
      <Button variant="outline">
        <Filter className="mr-2 h-4 w-4" />
        Advanced Filters
      </Button>
    </div>
  );

  const getActionIcon = (action: string) => {
    const icons = {
      'CREATE': Plus,
      'UPDATE': Edit,
      'DELETE': Trash2,
      'VIEW': Eye,
      'ASSIGN': UserCheck,
      'RETURN': Package,
    };
    const IconComponent = icons[action as keyof typeof icons] || Activity;
    return <IconComponent className="h-4 w-4" />;
  };

  const getActionColor = (action: string) => {
    const colors = {
      'CREATE': 'text-green-600',
      'UPDATE': 'text-blue-600',
      'DELETE': 'text-red-600',
      'VIEW': 'text-gray-600',
      'ASSIGN': 'text-purple-600',
      'RETURN': 'text-orange-600',
    };
    return colors[action as keyof typeof colors] || 'text-gray-600';
  };

  return (
    <ProtectedRoute>
      <DashboardLayout 
        title="Audit Logs" 
        subtitle={`${stats.total} entries • ${stats.today} today • ${stats.successful} successful${lastUpdated ? ` • Updated ${lastUpdated.toLocaleTimeString()}` : ''}`}
        headerActions={headerActions}
      >
        <PermissionGate permission="can_view_reports" showAccessDenied>
        <div className="space-y-8">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <Card className="stats-card-compact animate-fade-in">
              <div className="flex items-center justify-between mb-5">
                <div className="stats-title">Total Logs</div>
                <div className="p-2.5 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl">
                  <BarChart3 className="h-6 w-6 text-blue-600" />
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="stats-value-large">{stats.total}</div>
              </div>
            </Card>

            <Card className="stats-card-compact animate-fade-in">
              <div className="flex items-center justify-between mb-5">
                <div className="stats-title">Today</div>
                <div className="p-2.5 bg-gradient-to-br from-green-50 to-green-100 rounded-xl">
                  <Calendar className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="stats-value-large">{stats.today}</div>
              </div>
            </Card>

            <Card className="stats-card-compact animate-fade-in">
              <div className="flex items-center justify-between mb-5">
                <div className="stats-title">Successful</div>
                <div className="p-2.5 bg-gradient-to-br from-green-50 to-green-100 rounded-xl">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="stats-value-large">{stats.successful}</div>
              </div>
            </Card>

            <Card className="stats-card-compact animate-fade-in">
              <div className="flex items-center justify-between mb-5">
                <div className="stats-title">Failed</div>
                <div className="p-2.5 bg-gradient-to-br from-red-50 to-red-100 rounded-xl">
                  <AlertCircle className="h-6 w-6 text-red-600" />
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="stats-value-large">{stats.failed}</div>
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
                      placeholder="Search logs by user, object, or description..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="input-enhanced pl-12 pr-4 w-full"
                    />
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <select
                    value={actionFilter}
                    onChange={(e) => setActionFilter(e.target.value)}
                    className="select-enhanced"
                  >
                    <option value="">All Actions</option>
                    <option value="CREATE">Create</option>
                    <option value="UPDATE">Update</option>
                    <option value="DELETE">Delete</option>
                    <option value="VIEW">View</option>
                    <option value="ASSIGN">Assign</option>
                    <option value="RETURN">Return</option>
                  </select>
                  
                  <select
                    value={objectFilter}
                    onChange={(e) => setObjectFilter(e.target.value)}
                    className="select-enhanced"
                  >
                    <option value="">All Objects</option>
                    <option value="Item">Items</option>
                    <option value="Assignment">Assignments</option>
                    <option value="User">Users</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Audit Logs */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h2 className="heading-enhanced text-2xl flex items-center">
                  <BarChart3 className="h-6 w-6 mr-3" />
                  Audit Logs ({filteredLogs.length})
                </h2>
              </div>
            </CardHeader>
            
            <CardContent className="p-0">
              {loading ? (
                <div className="p-8 text-center">
                  <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading audit logs...</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredLogs.map((log) => (
                    <div key={log.id} className="list-item-enhanced">
                      <div className="list-item-content">
                        <div className={`icon-container w-10 h-10 mr-4 ${getActionColor(log.action)} bg-gray-100`}>
                          {getActionIcon(log.action)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-3">
                            <span className="font-semibold text-gray-900">{log.user_username}</span>
                            <span className="text-gray-400">•</span>
                            <span className="text-sm text-gray-600">{log.action}</span>
                            <span className="text-gray-400">•</span>
                            <span className="text-sm text-gray-500">{log.object_type}</span>
                            {log.object_name && (
                              <>
                                <span className="text-gray-400">•</span>
                                <span className="text-sm text-gray-500">{log.object_name}</span>
                              </>
                            )}
                          </div>
                          <div className="text-sm text-gray-600 mt-1 truncate">{log.description}</div>
                          <div className="text-xs text-gray-400 mt-1">
                            {new Date(log.created_at).toLocaleString()}
                            {log.ip_address && (
                              <>
                                <span> • </span>
                                <span>{log.ip_address}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="list-item-meta">
                        <span className="badge-enhanced badge-available">
                          SUCCESS
                        </span>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            alert(`Audit Log Details:

ID: ${log.id}
User: ${log.user_username} (ID: ${log.user_id})
Action: ${log.action}
Object Type: ${log.object_type}
Object ID: ${log.object_id}
Object Name: ${log.object_name || 'N/A'}

Description: ${log.description}

Timestamp: ${new Date(log.created_at).toLocaleString()}
IP Address: ${log.ip_address || 'N/A'}
User Agent: ${log.user_agent || 'N/A'}
Request URL: ${log.request_url || 'N/A'}

${log.old_values ? `Old Values: ${JSON.stringify(log.old_values, null, 2)}` : ''}
${log.new_values ? `New Values: ${JSON.stringify(log.new_values, null, 2)}` : ''}
${log.additional_data && Object.keys(log.additional_data).length > 0 ? `Additional Data: ${JSON.stringify(log.additional_data, null, 2)}` : ''}`);
                          }}
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          Details
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        </PermissionGate>
      </DashboardLayout>
    </ProtectedRoute>
  );
};

export default LogsPage;
