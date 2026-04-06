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
  X,
  Clock,
  Globe,
  Monitor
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
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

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
                          onClick={() => setSelectedLog(log)}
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

        {/* Log Detail Modal */}
        {selectedLog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setSelectedLog(null)} />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col mx-4">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl bg-gray-100 ${getActionColor(selectedLog.action)}`}>
                    {getActionIcon(selectedLog.action)}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">Log Details</h2>
                    <p className="text-sm text-gray-500">#{selectedLog.id}</p>
                  </div>
                </div>
                <button onClick={() => setSelectedLog(null)} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Action Summary */}
                <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-sm font-bold">
                      {selectedLog.user_username[0]?.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900">
                      <span className="font-semibold">{selectedLog.user_username}</span>
                      {' performed '}
                      <span className={`font-semibold ${getActionColor(selectedLog.action)}`}>{selectedLog.action}</span>
                      {' on '}
                      <span className="font-semibold">{selectedLog.object_type}</span>
                      {selectedLog.object_name && (
                        <>
                          {' — '}
                          <span className="font-semibold">{selectedLog.object_name}</span>
                        </>
                      )}
                    </p>
                    <p className="text-sm text-gray-600 mt-0.5">{selectedLog.description}</p>
                  </div>
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-start gap-3">
                    <Clock className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">Timestamp</div>
                      <div className="text-sm text-gray-900 mt-0.5">{new Date(selectedLog.created_at).toLocaleString()}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Package className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">Object ID</div>
                      <div className="text-sm text-gray-900 mt-0.5">{selectedLog.object_id}</div>
                    </div>
                  </div>
                  {selectedLog.ip_address && (
                    <div className="flex items-start gap-3">
                      <Globe className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">IP Address</div>
                        <div className="text-sm text-gray-900 mt-0.5">{selectedLog.ip_address}</div>
                      </div>
                    </div>
                  )}
                  {selectedLog.request_url && (
                    <div className="flex items-start gap-3">
                      <Monitor className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">Endpoint</div>
                        <div className="text-sm text-gray-900 mt-0.5 font-mono text-xs break-all">{selectedLog.request_url}</div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Changes Diff (for UPDATE actions) */}
                {selectedLog.old_values && selectedLog.new_values && Object.keys(selectedLog.old_values).length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">Changes</h3>
                    <div className="border border-gray-200 rounded-xl overflow-hidden">
                      <div className="grid grid-cols-3 bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200">
                        <span>Field</span>
                        <span>Before</span>
                        <span>After</span>
                      </div>
                      <div className="divide-y divide-gray-100">
                        {Object.keys(selectedLog.new_values).map(key => {
                          const oldVal = selectedLog.old_values?.[key];
                          const newVal = selectedLog.new_values?.[key];
                          const changed = JSON.stringify(oldVal) !== JSON.stringify(newVal);
                          if (!changed) return null;
                          return (
                            <div key={key} className="grid grid-cols-3 px-4 py-2.5 text-sm">
                              <span className="font-medium text-gray-700 capitalize">{key.replace(/_/g, ' ')}</span>
                              <span className="text-red-600 bg-red-50 px-2 py-0.5 rounded text-xs font-mono break-all">
                                {oldVal !== null && oldVal !== undefined ? String(oldVal) : '—'}
                              </span>
                              <span className="text-green-700 bg-green-50 px-2 py-0.5 rounded text-xs font-mono break-all">
                                {newVal !== null && newVal !== undefined ? String(newVal) : '—'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* New Values only (for CREATE / ASSIGN actions) */}
                {selectedLog.new_values && !selectedLog.old_values && Object.keys(selectedLog.new_values).length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">Values</h3>
                    <div className="border border-gray-200 rounded-xl overflow-hidden divide-y divide-gray-100">
                      {Object.entries(selectedLog.new_values).map(([key, val]) => (
                        <div key={key} className="flex items-center justify-between px-4 py-2.5 text-sm">
                          <span className="font-medium text-gray-700 capitalize">{key.replace(/_/g, ' ')}</span>
                          <span className="text-gray-900 font-mono text-xs bg-gray-50 px-2 py-0.5 rounded">
                            {val !== null && val !== undefined ? String(val) : '—'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* User Agent */}
                {selectedLog.user_agent && (
                  <div>
                    <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1.5">User Agent</h3>
                    <p className="text-xs text-gray-500 font-mono bg-gray-50 p-3 rounded-lg break-all">{selectedLog.user_agent}</p>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-gray-200 flex justify-end">
                <Button variant="outline" onClick={() => setSelectedLog(null)}>Close</Button>
              </div>
            </div>
          </div>
        )}
      </DashboardLayout>
    </ProtectedRoute>
  );
};

export default LogsPage;
