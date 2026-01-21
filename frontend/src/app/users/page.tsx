'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { usersApi, UserProfile, CreateUserData, UpdateUserData } from '@/lib/api';
import { 
  Users, 
  Plus, 
  Search, 
  Shield, 
  User,
  Eye,
  Edit,
  X,
  Check,
  AlertCircle,
  Trash2,
  RotateCcw,
  UserX
} from 'lucide-react';

const UsersPage = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  
  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [formData, setFormData] = useState<CreateUserData>({
    username: '',
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    role: 'VIEWER',
    department: '',
    position: '',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  
  // Delete confirmation state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserProfile | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await usersApi.getAll({ search, role: roleFilter });
      setUsers(response.users || []);
      setError(null);
    } catch (err) {
      console.error('Error fetching users:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [search, roleFilter]);

  const stats = React.useMemo(() => {
    const total = users.length;
    const active = users.filter(u => u.is_active).length;
    const inactive = users.filter(u => !u.is_active).length;
    const admins = users.filter(u => u.role === 'ADMIN' && u.is_active).length;
    const regularUsers = users.filter(u => u.role === 'USER' && u.is_active).length;
    const viewers = users.filter(u => u.role === 'VIEWER' && u.is_active).length;
    
    return { total, active, inactive, admins, regularUsers, viewers };
  }, [users]);

  const openCreateModal = () => {
    setFormData({
      username: '',
      email: '',
      password: '',
      first_name: '',
      last_name: '',
      role: 'VIEWER',
      department: '',
      position: '',
    });
    setSelectedUser(null);
    setModalMode('create');
    setFormError(null);
    setShowModal(true);
  };

  const openEditModal = (user: UserProfile) => {
    setFormData({
      username: user.username,
      email: user.email,
      password: '',
      first_name: user.first_name || '',
      last_name: user.last_name || '',
      role: user.role,
      department: user.department || '',
      position: user.position || '',
    });
    setSelectedUser(user);
    setModalMode('edit');
    setFormError(null);
    setShowModal(true);
  };

  const openViewModal = (user: UserProfile) => {
    setSelectedUser(user);
    setModalMode('view');
    setShowModal(true);
  };

  const openDeleteModal = (user: UserProfile) => {
    setUserToDelete(user);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!userToDelete) return;
    
    setDeleting(true);
    try {
      await usersApi.delete(userToDelete.id);
      setShowDeleteModal(false);
      setUserToDelete(null);
      fetchUsers();
    } catch (err: unknown) {
      console.error('Error deleting user:', err);
      const axiosError = err as { response?: { data?: { detail?: string; error?: string } } };
      setError(
        axiosError.response?.data?.detail || 
        axiosError.response?.data?.error || 
        'Failed to delete user'
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleRestore = async (user: UserProfile) => {
    try {
      await usersApi.restore(user.id);
      fetchUsers();
    } catch (err: unknown) {
      console.error('Error restoring user:', err);
      const axiosError = err as { response?: { data?: { detail?: string; error?: string } } };
      setError(
        axiosError.response?.data?.detail || 
        axiosError.response?.data?.error || 
        'Failed to restore user'
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);

    try {
      if (modalMode === 'create') {
        await usersApi.create(formData);
      } else if (modalMode === 'edit' && selectedUser) {
        const updateData: UpdateUserData = {
          first_name: formData.first_name,
          last_name: formData.last_name,
          role: formData.role,
          department: formData.department,
          position: formData.position,
        };
        await usersApi.update(selectedUser.id, updateData);
      }
      setShowModal(false);
      fetchUsers();
    } catch (err: unknown) {
      console.error('Error saving user:', err);
      const axiosError = err as { response?: { data?: { detail?: string; error?: string } } };
      setFormError(
        axiosError.response?.data?.detail || 
        axiosError.response?.data?.error || 
        'Failed to save user'
      );
    } finally {
      setSaving(false);
    }
  };

  const getRoleColor = (role: string) => {
    const colors = {
      'ADMIN': 'bg-red-100 text-red-800',
      'USER': 'bg-blue-100 text-blue-800',
      'VIEWER': 'bg-gray-100 text-gray-800',
    };
    return colors[role as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getRoleDescription = (role: string) => {
    const descriptions = {
      'ADMIN': 'Full access to all features including user management',
      'USER': 'Can add items, assign items, and view reports',
      'VIEWER': 'Read-only access to inventory and dashboard',
    };
    return descriptions[role as keyof typeof descriptions] || '';
  };

  const headerActions = (
    <div className="flex space-x-3">
      <Button variant="primary" onClick={openCreateModal}>
        <Plus className="mr-2 h-4 w-4" />
        Add User
      </Button>
    </div>
  );

  return (
    <ProtectedRoute>
      <DashboardLayout 
        title="User Management" 
        subtitle={`${stats.total} users • ${stats.admins} admins • ${stats.regularUsers} users • ${stats.viewers} viewers`}
        headerActions={headerActions}
      >
        <PermissionGate permission="is_admin" showAccessDenied>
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
                <div className="stats-value-large">{stats.total}</div>
              </Card>

              <Card className="stats-card-compact animate-fade-in">
                <div className="flex items-center justify-between mb-5">
                  <div className="stats-title">Active Users</div>
                  <div className="p-2.5 bg-gradient-to-br from-green-50 to-green-100 rounded-xl">
                    <User className="h-6 w-6 text-green-600" />
                  </div>
                </div>
                <div className="stats-value-large">{stats.active}</div>
              </Card>

              <Card className="stats-card-compact animate-fade-in">
                <div className="flex items-center justify-between mb-5">
                  <div className="stats-title">Administrators</div>
                  <div className="p-2.5 bg-gradient-to-br from-red-50 to-red-100 rounded-xl">
                    <Shield className="h-6 w-6 text-red-600" />
                  </div>
                </div>
                <div className="stats-value-large">{stats.admins}</div>
              </Card>

              <Card className="stats-card-compact animate-fade-in">
                <div className="flex items-center justify-between mb-5">
                  <div className="stats-title">Regular Users</div>
                  <div className="p-2.5 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl">
                    <Users className="h-6 w-6 text-purple-600" />
                  </div>
                </div>
                <div className="stats-value-large">{stats.regularUsers}</div>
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

            {/* Error Display */}
            {error && (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="p-4">
                  <p className="text-red-600">{error}</p>
                </CardContent>
              </Card>
            )}

            {/* Users List */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <h2 className="heading-enhanced text-2xl flex items-center">
                    <Users className="h-6 w-6 mr-3" />
                    Users ({users.length})
                  </h2>
                </div>
              </CardHeader>
              
              <CardContent className="p-0">
                {loading ? (
                  <div className="p-8 text-center">
                    <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading users...</p>
                  </div>
                ) : users.length === 0 ? (
                  <div className="p-8 text-center">
                    <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
                    <p className="text-gray-600 mb-4">Get started by adding your first user.</p>
                    <Button variant="primary" onClick={openCreateModal}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add First User
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {users.map((user) => (
                      <div 
                        key={user.id} 
                        className={`p-4 transition-colors ${
                          user.is_active 
                            ? 'hover:bg-gray-50' 
                            : 'bg-gray-100 opacity-60'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                              user.is_active 
                                ? 'bg-gradient-to-br from-blue-500 to-indigo-600' 
                                : 'bg-gray-400'
                            }`}>
                              <span className="text-white font-bold text-sm">
                                {(user.first_name?.[0] || user.username[0]).toUpperCase()}
                                {(user.last_name?.[0] || user.username[1] || '').toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <div className="flex items-center space-x-3">
                                <span className={`font-semibold ${user.is_active ? 'text-gray-900' : 'text-gray-500'}`}>
                                  {user.full_name}
                                </span>
                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleColor(user.role)}`}>
                                  {user.role}
                                </span>
                                {!user.is_active && (
                                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                    Inactive
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center space-x-2 text-sm text-gray-500 mt-1">
                                <span>{user.email}</span>
                                {user.department && (
                                  <>
                                    <span>•</span>
                                    <span>{user.department}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Button variant="outline" size="sm" onClick={() => openViewModal(user)}>
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </Button>
                            {user.is_active ? (
                              <>
                                <Button variant="outline" size="sm" onClick={() => openEditModal(user)}>
                                  <Edit className="h-3 w-3 mr-1" />
                                  Edit
                                </Button>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  onClick={() => openDeleteModal(user)}
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                >
                                  <Trash2 className="h-3 w-3 mr-1" />
                                  Delete
                                </Button>
                              </>
                            ) : (
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => handleRestore(user)}
                                className="text-green-600 hover:text-green-700 hover:bg-green-50"
                              >
                                <RotateCcw className="h-3 w-3 mr-1" />
                                Restore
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
        </PermissionGate>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-6 border-b">
                <h2 className="text-xl font-semibold text-gray-900">
                  {modalMode === 'create' ? 'Add New User' : modalMode === 'edit' ? 'Edit User' : 'User Details'}
                </h2>
                <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="h-6 w-6" />
                </button>
              </div>

              {modalMode === 'view' && selectedUser ? (
                <div className="p-6 space-y-4">
                  <div className="flex items-center space-x-4 mb-6">
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                      <span className="text-white font-bold text-xl">
                        {(selectedUser.first_name?.[0] || selectedUser.username[0]).toUpperCase()}
                        {(selectedUser.last_name?.[0] || '').toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold">{selectedUser.full_name}</h3>
                      <p className="text-gray-500">{selectedUser.email}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-gray-500">Username</label>
                      <p className="font-medium">{selectedUser.username}</p>
                    </div>
                    <div>
                      <label className="text-sm text-gray-500">Role</label>
                      <p className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleColor(selectedUser.role)}`}>
                        {selectedUser.role}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-gray-500">Department</label>
                      <p className="font-medium">{selectedUser.department || '—'}</p>
                    </div>
                    <div>
                      <label className="text-sm text-gray-500">Position</label>
                      <p className="font-medium">{selectedUser.position || '—'}</p>
                    </div>
                  </div>

                  <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-medium mb-2">Permissions</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      {Object.entries(selectedUser.permissions).map(([key, value]) => (
                        <div key={key} className="flex items-center space-x-2">
                          {value ? (
                            <Check className="h-4 w-4 text-green-600" />
                          ) : (
                            <X className="h-4 w-4 text-red-400" />
                          )}
                          <span className={value ? 'text-gray-900' : 'text-gray-400'}>
                            {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end mt-6">
                    <Button variant="outline" onClick={() => setShowModal(false)}>
                      Close
                    </Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                  {formError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-2 text-red-700">
                      <AlertCircle className="h-5 w-5" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        First Name
                      </label>
                      <input
                        type="text"
                        value={formData.first_name}
                        onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                        className="input-enhanced w-full"
                        placeholder="John"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Last Name
                      </label>
                      <input
                        type="text"
                        value={formData.last_name}
                        onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                        className="input-enhanced w-full"
                        placeholder="Doe"
                      />
                    </div>
                  </div>

                  {modalMode === 'create' && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Username <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.username}
                          onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                          className="input-enhanced w-full"
                          placeholder="johndoe"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Email <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="email"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="input-enhanced w-full"
                          placeholder="john@company.com"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Password <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="password"
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          className="input-enhanced w-full"
                          placeholder="••••••••"
                          required
                          minLength={8}
                        />
                        <p className="text-xs text-gray-500 mt-1">Minimum 8 characters</p>
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Role <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value as 'ADMIN' | 'USER' | 'VIEWER' })}
                      className="select-enhanced w-full"
                    >
                      <option value="VIEWER">Viewer</option>
                      <option value="USER">User</option>
                      <option value="ADMIN">Administrator</option>
                    </select>
                    <p className="text-xs text-gray-500 mt-1">{getRoleDescription(formData.role || 'VIEWER')}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Department
                      </label>
                      <input
                        type="text"
                        value={formData.department}
                        onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                        className="input-enhanced w-full"
                        placeholder="Engineering"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Position
                      </label>
                      <input
                        type="text"
                        value={formData.position}
                        onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                        className="input-enhanced w-full"
                        placeholder="Software Engineer"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end space-x-3 pt-4 border-t">
                    <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" variant="primary" disabled={saving}>
                      {saving ? (
                        <>
                          <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                          Saving...
                        </>
                      ) : (
                        <>
                          <Check className="h-4 w-4 mr-2" />
                          {modalMode === 'create' ? 'Create User' : 'Save Changes'}
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteModal && userToDelete && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
              <div className="p-6">
                <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full mb-4">
                  <UserX className="h-6 w-6 text-red-600" />
                </div>
                <h3 className="text-lg font-semibold text-center text-gray-900 mb-2">
                  Delete User
                </h3>
                <p className="text-center text-gray-600 mb-6">
                  Are you sure you want to deactivate <strong>{userToDelete.full_name}</strong>? 
                  They will no longer be able to log in, but their data will be preserved and can be restored later.
                </p>
                
                <div className="flex justify-center space-x-3">
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setShowDeleteModal(false);
                      setUserToDelete(null);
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
                        Delete User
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

export default UsersPage;
