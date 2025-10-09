'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { itemsApi, assignmentsApi, employeesApi } from '@/lib/api';
import { Item } from '@/types';
import { 
  UserCheck, 
  ArrowLeft, 
  Package, 
  AlertCircle,
  Info,
  Search
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import Link from 'next/link';

interface Employee {
  id: number;
  slack_user_id: string;
  username: string;
  display_name: string;
  real_name: string;
  full_name: string;
  email: string;
  title?: string;
  department?: string;
  avatar_url?: string;
  is_active: boolean;
}

interface AssignmentFormData {
  item_id: string;
  selected_employee: Employee | null;
  assignment_date: string;
  expected_return_date: string;
  notes: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
}

const AssignItemPage = () => {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
  
  const [formData, setFormData] = useState<AssignmentFormData>({
    item_id: '',
    selected_employee: null,
    assignment_date: new Date().toISOString().split('T')[0],
    expected_return_date: '',
    notes: '',
    priority: 'MEDIUM',
  });

  const [selectedItem, setSelectedItem] = useState<Item | null>(null);

  useEffect(() => {
    const fetchItems = async () => {
      try {
        setLoading(true);
        const response = await itemsApi.getAll();
        // Only show available items for assignment
        const availableItems = response.items.filter(item => item.status === 'AVAILABLE');
        setItems(availableItems);
      } catch (err) {
        console.error('Error fetching items:', err);
        setErrors({ fetch: 'Failed to fetch available items' });
      } finally {
        setLoading(false);
      }
    };

    fetchItems();
  }, []);

  // Fetch employees when search changes
  const fetchEmployees = async (search: string = '') => {
    try {
      setEmployeesLoading(true);
      const response = await employeesApi.getAll({
        search,
        active_only: true,
        limit: 20
      });
      setEmployees(response.employees || []);
    } catch (error) {
      console.error('Error fetching employees:', error);
      setEmployees([]);
    } finally {
      setEmployeesLoading(false);
    }
  };

  // Debounced employee search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (showEmployeeDropdown) {
        fetchEmployees(employeeSearch);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [employeeSearch, showEmployeeDropdown]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest('.employee-dropdown-container')) {
        setShowEmployeeDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (formData.item_id) {
      const item = items.find(i => i.id.toString() === formData.item_id);
      setSelectedItem(item || null);
    } else {
      setSelectedItem(null);
    }
  }, [formData.item_id, items]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    const newErrors: Record<string, string> = {};
    
    if (!formData.item_id) {
      newErrors.item_id = 'Please select an item to assign';
    }
    
    if (!formData.selected_employee) {
      newErrors.selected_employee = 'Please select an employee to assign the item to';
    }
    
    if (!formData.assignment_date) {
      newErrors.assignment_date = 'Please select an assignment date';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    
    setIsSubmitting(true);
    setErrors({});
    
    try {
      // Real assignment creation
      const assignmentData = {
        item_id: parseInt(formData.item_id),
        assigned_to_id: formData.selected_employee!.id,
        expected_return_date: formData.expected_return_date || undefined,
        assignment_notes: formData.notes || undefined,
      };

  console.log('Creating assignment:', assignmentData);
  const result = await assignmentsApi.create(assignmentData);
  console.log('Assignment created successfully:', result);
      // Redirect to assignments page
      router.push('/assignments');
    } catch (error) {
      console.error('Error creating assignment:', error);
      setErrors({ submit: 'Failed to create assignment. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const headerActions = (
    <div className="flex space-x-3">
      <Link href="/assignments">
        <Button variant="outline">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Assignments
        </Button>
      </Link>
    </div>
  );

  return (
    <ProtectedRoute>
      <DashboardLayout 
        title="Assign Item" 
        subtitle="Assign an inventory item to a user"
        headerActions={headerActions}
      >
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Assignment Form */}
          <Card>
            <CardHeader>
              <div className="flex items-center">
                <div className="p-3 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl mr-4 shadow-lg">
                  <UserCheck className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h2 className="text-gradient text-3xl font-bold">Assignment Details</h2>
                  <p className="text-enhanced text-lg mt-2">Fill in the information below to assign an item</p>
                </div>
              </div>
            </CardHeader>
            
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Item Selection */}
                <div className="form-section-enhanced">
                  <h3>Item Selection</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Select Item to Assign *
                      </label>
                      <select
                        value={formData.item_id}
                        onChange={(e) => setFormData(prev => ({ ...prev, item_id: e.target.value }))}
                        className="select-enhanced w-full"
                        required
                      >
                        <option value="">Choose an available item...</option>
                        {items.map((item) => (
                          <option key={item.id} value={item.id.toString()}>
                            {item.name} - {item.serial_number} ({item.category})
                          </option>
                        ))}
                      </select>
                      {errors.item_id && (
                        <div className="mt-1 flex items-center text-sm text-red-600">
                          <AlertCircle className="h-4 w-4 mr-1" />
                          {errors.item_id}
                        </div>
                      )}
                    </div>

                    {/* Selected Item Preview */}
                    {selectedItem && (
                      <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
                        <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                            <Package className="h-6 w-6 text-white" />
                          </div>
                          <div className="flex-1">
                            <div className="font-semibold text-gray-900">{selectedItem.name}</div>
                            <div className="text-sm text-gray-600">
                              {selectedItem.serial_number} • {selectedItem.category}
                            </div>
                            {selectedItem.brand && (
                              <div className="text-sm text-gray-500">
                                {selectedItem.brand} {selectedItem.model}
                              </div>
                            )}
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-lg text-gray-900">{formatCurrency(selectedItem.price)}</div>
                            <div className="text-sm text-gray-600">Value</div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Assignee Information */}
                <div className="form-section-enhanced">
                  <h3>Assignee Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Assign to Employee *
                      </label>
                      <div className="relative employee-dropdown-container">
                        <input
                          type="text"
                          value={formData.selected_employee ? formData.selected_employee.full_name : employeeSearch}
                          onChange={(e) => {
                            setEmployeeSearch(e.target.value);
                            if (!formData.selected_employee) {
                              setShowEmployeeDropdown(true);
                            }
                          }}
                          onFocus={() => {
                            setShowEmployeeDropdown(true);
                            if (!employeeSearch && employees.length === 0) {
                              fetchEmployees();
                            }
                          }}
                          className="input-enhanced w-full pr-10"
                          placeholder="Search employees by name, username, or email..."
                          required
                        />
                        <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        
                        {formData.selected_employee && (
                          <button
                            type="button"
                            onClick={() => {
                              setFormData(prev => ({ ...prev, selected_employee: null }));
                              setEmployeeSearch('');
                              setShowEmployeeDropdown(true);
                            }}
                            className="absolute right-8 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            ×
                          </button>
                        )}

                        {/* Employee Dropdown */}
                        {showEmployeeDropdown && (
                          <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                            {employeesLoading ? (
                              <div className="p-3 text-center text-gray-500">
                                <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-2"></div>
                                Searching employees...
                              </div>
                            ) : employees.length > 0 ? (
                              employees.map((employee) => (
                                <button
                                  key={employee.id}
                                  type="button"
                                  onClick={() => {
                                    setFormData(prev => ({ ...prev, selected_employee: employee }));
                                    setEmployeeSearch('');
                                    setShowEmployeeDropdown(false);
                                  }}
                                  className="w-full px-3 py-2 text-left hover:bg-gray-50 flex items-center space-x-3"
                                >
                                  {employee.avatar_url ? (
                                    <img 
                                      src={employee.avatar_url} 
                                      alt={employee.full_name}
                                      className="w-8 h-8 rounded-full"
                                    />
                                  ) : (
                                    <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                                      {employee.full_name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                    </div>
                                  )}
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-gray-900 truncate">{employee.full_name}</div>
                                    <div className="text-sm text-gray-500 truncate">
                                      @{employee.username}
                                      {employee.title && ` • ${employee.title}`}
                                      {employee.department && ` • ${employee.department}`}
                                    </div>
                                  </div>
                                </button>
                              ))
                            ) : (
                              <div className="p-3 text-center text-gray-500">
                                {employeeSearch ? 'No employees found matching your search.' : 'Start typing to search employees...'}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      {errors.selected_employee && (
                        <div className="mt-1 flex items-center text-sm text-red-600">
                          <AlertCircle className="h-4 w-4 mr-1" />
                          {errors.selected_employee}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Assignment Details */}
                <div className="form-section-enhanced">
                  <h3>Assignment Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Assignment Date *
                      </label>
                      <input
                        type="date"
                        value={formData.assignment_date}
                        onChange={(e) => setFormData(prev => ({ ...prev, assignment_date: e.target.value }))}
                        className="input-enhanced w-full"
                        required
                      />
                      {errors.assignment_date && (
                        <div className="mt-1 flex items-center text-sm text-red-600">
                          <AlertCircle className="h-4 w-4 mr-1" />
                          {errors.assignment_date}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Expected Return Date
                      </label>
                      <input
                        type="date"
                        value={formData.expected_return_date}
                        onChange={(e) => setFormData(prev => ({ ...prev, expected_return_date: e.target.value }))}
                        className="input-enhanced w-full"
                        min={formData.assignment_date}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Priority
                      </label>
                      <select
                        value={formData.priority}
                        onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value as 'LOW' | 'MEDIUM' | 'HIGH' }))}
                        className="select-enhanced w-full"
                      >
                        <option value="LOW">Low Priority</option>
                        <option value="MEDIUM">Medium Priority</option>
                        <option value="HIGH">High Priority</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Assignment Notes
                  </label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    rows={4}
                    className="input-enhanced w-full"
                    placeholder="Enter any additional notes about this assignment..."
                  />
                </div>

                {/* Error Display */}
                {errors.submit && (
                  <div className="flex items-center text-sm text-red-600">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    {errors.submit}
                  </div>
                )}

                {errors.fetch && (
                  <div className="flex items-center text-sm text-red-600">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    {errors.fetch}
                  </div>
                )}

                {/* Assignment Summary */}
                {selectedItem && formData.selected_employee && (
                  <div className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
                    <div className="flex items-center mb-4">
                      <Info className="h-5 w-5 text-blue-600 mr-2" />
                      <h4 className="font-semibold text-blue-900">Assignment Summary</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <div className="text-blue-700 font-medium">Item:</div>
                        <div className="text-blue-900">{selectedItem.name} ({selectedItem.serial_number})</div>
                      </div>
                      <div>
                        <div className="text-blue-700 font-medium">Assignee:</div>
                        <div className="text-blue-900 flex items-center space-x-2">
                          {formData.selected_employee.avatar_url ? (
                            <img 
                              src={formData.selected_employee.avatar_url} 
                              alt={formData.selected_employee.full_name}
                              className="w-6 h-6 rounded-full"
                            />
                          ) : (
                            <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-medium">
                              {formData.selected_employee.full_name.split(' ').map(n => n[0]).join('').toUpperCase()}
                            </div>
                          )}
                          <span>
                            {formData.selected_employee.full_name} (@{formData.selected_employee.username})
                            {formData.selected_employee.title && ` • ${formData.selected_employee.title}`}
                          </span>
                        </div>
                      </div>
                      <div>
                        <div className="text-blue-700 font-medium">Assignment Date:</div>
                        <div className="text-blue-900">{formData.assignment_date}</div>
                      </div>
                      <div>
                        <div className="text-blue-700 font-medium">Expected Return:</div>
                        <div className="text-blue-900">{formData.expected_return_date || 'Not specified'}</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Form Actions */}
                <div className="flex justify-end space-x-3">
                  <Link href="/assignments">
                    <Button type="button" variant="outline">
                      Cancel
                    </Button>
                  </Link>
                  <Button type="submit" loading={isSubmitting}>
                    {isSubmitting ? 'Creating Assignment...' : 'Create Assignment'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Available Items */}
          {!formData.item_id && (
            <Card>
              <CardHeader>
                <div className="flex items-center">
                  <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl mr-4">
                    <Package className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h3 className="heading-enhanced text-xl">Available Items</h3>
                    <p className="text-enhanced">Items ready for assignment</p>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="p-0">
                {loading ? (
                  <div className="p-8 text-center">
                    <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading available items...</p>
                  </div>
                ) : items.length === 0 ? (
                  <div className="p-8 text-center">
                    <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Available Items</h3>
                    <p className="text-gray-600 mb-4">All items are currently assigned or unavailable.</p>
                    <Link href="/inventory">
                      <Button variant="primary">
                        View All Items
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {items.slice(0, 5).map((item) => (
                      <div 
                        key={item.id} 
                        className="list-item-enhanced cursor-pointer"
                        onClick={() => setFormData(prev => ({ ...prev, item_id: item.id.toString() }))}
                      >
                        <div className="list-item-content">
                          <div className="icon-container bg-gradient-to-br from-blue-500 to-indigo-600 w-12 h-12 mr-4">
                            <Package className="h-6 w-6 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-3">
                              <span className="font-semibold text-gray-900">{item.name}</span>
                              <span className="text-gray-400">•</span>
                              <span className="text-sm text-gray-600">{item.serial_number}</span>
                              <span className="text-gray-400">•</span>
                              <span className="text-sm text-gray-500">{item.category}</span>
                              {item.brand && (
                                <>
                                  <span className="text-gray-400">•</span>
                                  <span className="text-sm text-gray-400">{item.brand}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="list-item-meta">
                          <span className="font-bold text-lg text-gray-900">{formatCurrency(item.price)}</span>
                          <span className="badge-enhanced badge-available">
                            {item.status}
                          </span>
                        </div>
                      </div>
                    ))}
                    
                    {items.length > 5 && (
                      <div className="p-4 text-center">
                        <p className="text-sm text-gray-600">
                          Showing 5 of {items.length} available items. Use the dropdown above to see all items.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
};

export default AssignItemPage;
