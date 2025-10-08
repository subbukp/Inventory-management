'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { 
  Users, 
  Plus, 
  Search, 
  Filter, 
  Shield, 
  Mail, 
  User,
  Settings,
  Eye,
  Edit
} from 'lucide-react';
import Link from 'next/link';

// Mock user data
interface UserProfile {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: 'ADMIN' | 'USER' | 'VIEWER';
  department?: string;
  last_login?: string;
  is_active: boolean;
}

const UsersPage = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  useEffect(() => {
    // Mock data for now
    setTimeout(() => {
      setUsers([
        {
          id: 1,
          username: 'admin_user',
          email: 'admin@company.com',
          first_name: 'Admin',
          last_name: 'User',
          full_name: 'Admin User',
          role: 'ADMIN',
          department: 'IT',
          last_login: '2024-01-20T10:30:00Z',
          is_active: true,
        },
        {
          id: 2,
          username: 'john_doe',
          email: 'john@company.com',
          first_name: 'John',
          last_name: 'Doe',
          full_name: 'John Doe',
          role: 'USER',
          department: 'Operations',
          last_login: '2024-01-19T15:45:00Z',
          is_active: true,
        },
        {
          id: 3,
          username: 'jane_smith',
          email: 'jane@company.com',
          first_name: 'Jane',
          last_name: 'Smith',
          full_name: 'Jane Smith',
          role: 'VIEWER',
          department: 'Finance',
          last_login: '2024-01-18T09:15:00Z',
          is_active: true,
        },
      ]);
      setLoading(false);
    }, 1000);
  }, []);

  const filteredUsers = users.filter(user => {
    const matchesSearch = search === '' || 
      user.full_name.toLowerCase().includes(search.toLowerCase()) ||
      user.email.toLowerCase().includes(search.toLowerCase()) ||
      user.username.toLowerCase().includes(search.toLowerCase());
    
    const matchesRole = roleFilter === '' || user.role === roleFilter;
    
    return matchesSearch && matchesRole;
  });

  const stats = React.useMemo(() => {
    const total = users.length;
    const active = users.filter(u => u.is_active).length;
    const admins = users.filter(u => u.role === 'ADMIN').length;
    const regularUsers = users.filter(u => u.role === 'USER').length;
    
    return { total, active, admins, regularUsers };
  }, [users]);

  const headerActions = (
    <div className="flex space-x-3">
      <Button variant="outline">
        <Filter className="mr-2 h-4 w-4" />
        Export Users
      </Button>
      <Button variant="primary">
        <Plus className="mr-2 h-4 w-4" />
        Add User
      </Button>
    </div>
  );

  const getRoleColor = (role: string) => {
    const colors = {
      'ADMIN': 'badge-damaged',
      'USER': 'badge-in-use',
      'VIEWER': 'badge-retired',
    };
    return colors[role as keyof typeof colors] || 'badge-retired';
  };

  return (
    <ProtectedRoute>
      <DashboardLayout 
        title="Users" 
        subtitle={`${stats.total} users • ${stats.active} active • ${stats.admins} admins`}
        headerActions={headerActions}
      >
        <div className="space-y-8">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <Card className="stats-card-compact animate-fade-in">
              <div className="flex items-center justify-between mb-5">
                <div className="stats-title">Total Users</div>
                <div className="p-2.5 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="stats-value-large">{stats.total}</div>
              </div>
            </Card>

            <Card className="stats-card-compact animate-fade-in">
              <div className="flex items-center justify-between mb-5">
                <div className="stats-title">Active Users</div>
                <div className="p-2.5 bg-gradient-to-br from-green-50 to-green-100 rounded-xl">
                  <User className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="stats-value-large">{stats.active}</div>
              </div>
            </Card>

            <Card className="stats-card-compact animate-fade-in">
              <div className="flex items-center justify-between mb-5">
                <div className="stats-title">Administrators</div>
                <div className="p-2.5 bg-gradient-to-br from-red-50 to-red-100 rounded-xl">
                  <Shield className="h-6 w-6 text-red-600" />
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="stats-value-large">{stats.admins}</div>
              </div>
            </Card>

            <Card className="stats-card-compact animate-fade-in">
              <div className="flex items-center justify-between mb-5">
                <div className="stats-title">Regular Users</div>
                <div className="p-2.5 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl">
                  <Users className="h-6 w-6 text-purple-600" />
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="stats-value-large">{stats.regularUsers}</div>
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
                      placeholder="Search users by name, email, or username..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="input-enhanced pl-12 pr-4 w-full"
                    />
                  </div>
                </div>
                
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="select-enhanced"
                >
                  <option value="">All Roles</option>
                  <option value="ADMIN">Administrators</option>
                  <option value="USER">Users</option>
                  <option value="VIEWER">Viewers</option>
                </select>
              </div>
            </CardContent>
          </Card>

          {/* Users List */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h2 className="heading-enhanced text-2xl flex items-center">
                  <Users className="h-6 w-6 mr-3" />
                  Users ({filteredUsers.length})
                </h2>
              </div>
            </CardHeader>
            
            <CardContent className="p-0">
              {loading ? (
                <div className="p-8 text-center">
                  <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading users...</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredUsers.map((user) => (
                    <div key={user.id} className="list-item-enhanced">
                      <div className="list-item-content">
                        <div className="icon-container bg-gradient-to-br from-blue-500 to-indigo-600 w-12 h-12 mr-4">
                          <span className="text-white font-bold">
                            {user.first_name[0]}{user.last_name[0]}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-3">
                            <span className="font-semibold text-gray-900">{user.full_name}</span>
                            <span className="text-gray-400">•</span>
                            <span className="text-sm text-gray-600">{user.email}</span>
                            <span className="text-gray-400">•</span>
                            <span className="text-sm text-gray-500">{user.department}</span>
                          </div>
                        </div>
                      </div>
                      <div className="list-item-meta">
                        <span className={`badge-enhanced ${getRoleColor(user.role)}`}>
                          {user.role}
                        </span>
                        <div className="flex space-x-2">
                          <Button variant="outline" size="sm">
                            <Eye className="h-3 w-3 mr-1" />
                            View
                          </Button>
                          <Button variant="outline" size="sm">
                            <Edit className="h-3 w-3 mr-1" />
                            Edit
                          </Button>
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

export default UsersPage;
