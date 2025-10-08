'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { assignmentsApi } from '@/lib/api';
import { 
  UserCheck, 
  Plus, 
  Search, 
  Filter, 
  Package,
  Clock,
  AlertTriangle,
  CheckCircle,
  ArrowRight,
  Eye
} from 'lucide-react';
import Link from 'next/link';

// Raw assignment data from backend
interface RawAssignment {
  id: number;
  item_name: string;
  item_serial_number: string;
  assigned_to_username: string;
  assigned_by_username: string;
  assignment_date: string;
  expected_return_date?: string;
  status: 'ACTIVE' | 'RETURNED' | 'OVERDUE';
}

// Assignment data structure with computed fields
interface Assignment extends RawAssignment {
  days_assigned: number; // This will be computed on frontend
}

const AssignmentsPage = () => {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    const fetchAssignments = async () => {
      try {
        setLoading(true);
        const response = await assignmentsApi.getAll();
        const assignmentsData = response.assignments || response.results || [];
        
        // Add computed days_assigned field
        const assignmentsWithDays = assignmentsData.map((assignment: RawAssignment): Assignment => ({
          ...assignment,
          days_assigned: assignment.assignment_date 
            ? Math.floor((new Date().getTime() - new Date(assignment.assignment_date).getTime()) / (1000 * 60 * 60 * 24))
            : 0
        }));
        
        setAssignments(assignmentsWithDays);
      } catch (error) {
        console.error('Error fetching assignments:', error);
        setAssignments([]);
      } finally {
        setLoading(false);
      }
    };
  
    fetchAssignments();
  }, []);
  
  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      const fetchAssignments = async () => {
        try {
          const response = await assignmentsApi.getAll();
          const assignmentsData = response.assignments || response.results || [];
          
          // Add computed days_assigned field
          const assignmentsWithDays = assignmentsData.map((assignment: RawAssignment): Assignment => ({
            ...assignment,
            days_assigned: assignment.assignment_date 
              ? Math.floor((new Date().getTime() - new Date(assignment.assignment_date).getTime()) / (1000 * 60 * 60 * 24))
              : 0
          }));
          
          setAssignments(assignmentsWithDays);
        } catch (error) {
          console.error('Error refreshing assignments:', error);
        }
      };
  
      if (!loading) {
        fetchAssignments();
      }
    }, 30000);
  
    return () => clearInterval(interval);
  }, [loading]);


  const filteredAssignments = assignments.filter(assignment => {
    const matchesSearch = search === '' || 
      assignment.item_name.toLowerCase().includes(search.toLowerCase()) ||
      assignment.assigned_to_username.toLowerCase().includes(search.toLowerCase()) ||
      assignment.item_serial_number.toLowerCase().includes(search.toLowerCase());
    
    const matchesStatus = statusFilter === '' || assignment.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const stats = React.useMemo(() => {
    const total = assignments.length;
    const active = assignments.filter(a => a.status === 'ACTIVE').length;
    const overdue = assignments.filter(a => a.status === 'OVERDUE').length;
    const returned = assignments.filter(a => a.status === 'RETURNED').length;
    
    return { total, active, overdue, returned };
  }, [assignments]);

  const headerActions = (
    <div className="flex space-x-3">
      <Button variant="outline">
        <Filter className="mr-2 h-4 w-4" />
        Export Report
      </Button>
      <Link href="/assignments/assign">
        <Button variant="primary">
          <Plus className="mr-2 h-4 w-4" />
          New Assignment
        </Button>
      </Link>
    </div>
  );

  const getStatusBadgeClass = (status: string) => {
    const classes = {
      'ACTIVE': 'badge-in-use',
      'OVERDUE': 'badge-damaged',
      'RETURNED': 'badge-available',
    };
    return classes[status as keyof typeof classes] || 'badge-retired';
  };

  return (
    <ProtectedRoute>
      <DashboardLayout 
        title="Assignments" 
        subtitle={`${stats.total} assignments • ${stats.active} active • ${stats.overdue} overdue`}
        headerActions={headerActions}
      >
        <div className="space-y-8">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <Card className="stats-card-compact animate-fade-in">
              <div className="flex items-center justify-between mb-5">
                <div className="stats-title">Total Assignments</div>
                <div className="p-2.5 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl">
                  <UserCheck className="h-6 w-6 text-blue-600" />
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="stats-value-large">{stats.total}</div>
              </div>
              <div className="stats-subtitle">All assignments</div>
            </Card>

            <Card className="stats-card-compact animate-fade-in">
              <div className="flex items-center justify-between mb-5">
                <div className="stats-title">Active</div>
                <div className="p-2.5 bg-gradient-to-br from-green-50 to-green-100 rounded-xl">
                  <Clock className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="stats-value-large">{stats.active}</div>
              </div>
              <div className="stats-subtitle">Currently assigned</div>
            </Card>

            <Card className="stats-card-compact animate-fade-in">
              <div className="flex items-center justify-between mb-5">
                <div className="stats-title">Overdue</div>
                <div className="p-2.5 bg-gradient-to-br from-red-50 to-red-100 rounded-xl">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="stats-value-large">{stats.overdue}</div>
              </div>
              <div className="stats-subtitle">Need attention</div>
            </Card>

            <Card className="stats-card-compact animate-fade-in">
              <div className="flex items-center justify-between mb-5">
                <div className="stats-title">Returned</div>
                <div className="p-2.5 bg-gradient-to-br from-green-50 to-green-100 rounded-xl">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="stats-value-large">{stats.returned}</div>
              </div>
              <div className="stats-subtitle">Completed</div>
            </Card>
          </div>

          {/* Search and Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search assignments by item, user, or serial number..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="input-enhanced pl-12 pr-4 w-full"
                    />
                  </div>
                </div>
                
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="select-enhanced"
                >
                  <option value="">All Status</option>
                  <option value="ACTIVE">Active</option>
                  <option value="OVERDUE">Overdue</option>
                  <option value="RETURNED">Returned</option>
                </select>
              </div>
            </CardContent>
          </Card>

          {/* Assignments List */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h2 className="heading-enhanced text-2xl flex items-center">
                  <UserCheck className="h-6 w-6 mr-3" />
                  Assignments ({filteredAssignments.length})
                </h2>
              </div>
            </CardHeader>
            
            <CardContent className="p-0">
              {loading ? (
                <div className="p-8 text-center">
                  <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading assignments...</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredAssignments.map((assignment) => (
                    <div key={assignment.id} className="list-item-enhanced">
                      <div className="list-item-content">
                        <div className="icon-container bg-gradient-to-br from-blue-500 to-indigo-600 w-12 h-12 mr-4">
                          <Package className="h-6 w-6 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-3">
                            <span className="font-semibold text-gray-900">{assignment.item_name}</span>
                            <span className="text-gray-400">•</span>
                            <span className="text-sm text-gray-600">{assignment.item_serial_number}</span>
                            <ArrowRight className="h-4 w-4 text-gray-400" />
                            <span className="text-sm text-gray-600">{assignment.assigned_to_username}</span>
                            <span className="text-gray-400">•</span>
                            <span className="text-sm text-gray-500">{assignment.days_assigned} days</span>
                          </div>
                        </div>
                      </div>
                      <div className="list-item-meta">
                        <span className={`badge-enhanced ${getStatusBadgeClass(assignment.status)}`}>
                          {assignment.status}
                        </span>
                        <div className="flex space-x-2">
                          <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            alert(`Assignment Details:

                          Item: ${assignment.item_name}
                          Serial: ${assignment.item_serial_number}
                          Assigned to: ${assignment.assigned_to_username}
                          Assigned by: ${assignment.assigned_by_username}
                          Date: ${assignment.assignment_date}
                          Expected Return: ${assignment.expected_return_date || 'Not set'}
                          Status: ${assignment.status}
                          Days: ${assignment.days_assigned} days`);
                          }}
                          >
                          <Eye className="h-3 w-3 mr-1" />
                          View
                          </Button>

                          {assignment.status === 'ACTIVE' && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={async () => {
                              if (confirm(`Return "${assignment.item_name}" from ${assignment.assigned_to_username}?`)) {
                                try {
                                  await assignmentsApi.returnItem(assignment.id, {
                                    condition_when_returned: 'Good',
                                    return_notes: 'Returned via web interface'
                                  });
                                  
                                  window.location.reload();
                                } catch (error) {
                                  console.error('Return error:', error);
                                  alert('Failed to return item. Please try again.');
                                }
                              }
                            }}
                          >
                            Return Item
                          </Button>
                          )}
                          </div>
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

export default AssignmentsPage;
