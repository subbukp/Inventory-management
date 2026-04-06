'use client';

import React, { useState, useEffect } from 'react';
import { CreateItemData, Item } from '@/types';
import Button from '@/components/ui/Button';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { itemsApi } from '@/lib/api';
import { Package, AlertCircle, Info, ChevronDown } from 'lucide-react';

// Combobox: dropdown of existing options + free text input
const ComboBox: React.FC<{
  value: string;
  onChange: (val: string) => void;
  options: string[];
  placeholder: string;
}> = ({ value, onChange, options, placeholder }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = React.useRef<HTMLDivElement>(null);

  // Close on outside click
  React.useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = options.filter(o =>
    o.toLowerCase().includes((query || value).toLowerCase())
  );

  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <input
          type="text"
          value={value}
          onChange={(e) => { onChange(e.target.value); setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          className="input-enhanced w-full pr-9"
          placeholder={placeholder}
        />
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
        >
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {open && filtered.length > 0 && (
        <ul className="absolute z-20 mt-1 w-full max-h-48 overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-lg py-1">
          {filtered.map(opt => (
            <li
              key={opt}
              onClick={() => { onChange(opt); setQuery(''); setOpen(false); }}
              className={`px-4 py-2 text-sm cursor-pointer hover:bg-indigo-50 hover:text-indigo-700 ${
                opt === value ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-gray-700'
              }`}
            >
              {opt}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

interface ItemFormProps {
  item?: Item;
  onSuccess?: (item: Item) => void;
  onCancel?: () => void;
}

const ItemForm: React.FC<ItemFormProps> = ({ item, onSuccess, onCancel }) => {
  const [formData, setFormData] = useState<CreateItemData>({
    name: '',
    description: '',
    price: '',
    quantity: '1',
    serial_number: '',
    category: 'LAPTOP',
    brand: '',
    supplier: '',
    model: '',
    location: '',
    assigned_to_project: '',
    status: 'AVAILABLE',
    warranty: undefined,
    warranty_status: 'UNKNOWN',
    purchase_date: new Date().toISOString().split('T')[0],
  });

  const [serialNumbers, setSerialNumbers] = useState<string[]>(['']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failedItems, setFailedItems] = useState<Array<{ index: number; serial_number: string; error: string }>>([]);
  const [existingBrands, setExistingBrands] = useState<string[]>([]);
  const [existingModels, setExistingModels] = useState<string[]>([]);

  // Fetch existing brands and models for dropdown suggestions
  useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        const response = await itemsApi.getAll();
        const allItems = response.items || [];
        const brands = [...new Set(
          allItems.map(i => i.brand).filter((b): b is string => !!b && b.trim() !== '')
        )].sort();
        const models = [...new Set(
          allItems.map(i => i.model).filter((m): m is string => !!m && m.trim() !== '')
        )].sort();
        setExistingBrands(brands);
        setExistingModels(models);
      } catch {
        // Silently fail — suggestions are optional
      }
    };
    fetchSuggestions();
  }, []);

  // Initialize form with existing item data when editing
  useEffect(() => {
    if (item) {
      setFormData({
        name: item.name,
        description: item.description || '',
        price: item.price.toString(),
        quantity: item.quantity.toString(),
        serial_number: item.serial_number,
        category: item.category,
        brand: item.brand || '',
        supplier: item.supplier || '',
        model: item.model || '',
        location: item.location || '',
        assigned_to_project: item.assigned_to_project || '',
        status: item.status,
        warranty: item.warranty,
        warranty_status: item.warranty_status,
        purchase_date: item.purchase_date,
      });
      setSerialNumbers([item.serial_number]);
    }
  }, [item]);

  // Update serial numbers when quantity changes
  useEffect(() => {
    const quantity = parseInt(formData.quantity as string) || 1;
    const validQuantity = Math.max(1, Math.min(100, quantity));
    
    if (validQuantity > 1) {
      setSerialNumbers(prev => {
        const newSerials = Array(validQuantity).fill('').map((_, index) => {
          return prev[index] || `${formData.serial_number || 'SN'}-${(index + 1).toString().padStart(2, '0')}`;
        });
        return newSerials;
      });
    } else {
      setSerialNumbers([formData.serial_number || '']);
    }
  }, [formData.quantity, formData.serial_number]);

  // Handle individual serial number changes
  const handleSerialNumberChange = (index: number, value: string) => {
    const newSerials = [...serialNumbers];
    newSerials[index] = value;
    setSerialNumbers(newSerials);
    
    // Always sync the first serial number to formData.serial_number
    if (index === 0) {
      setFormData(prev => ({ ...prev, serial_number: value }));
    }
  };

  // Validate serial numbers
  const validateSerialNumbers = () => {
    const quantity = parseInt(formData.quantity as string) || 1;
    
    if (quantity === 1) {
      return formData.serial_number.trim() !== '';
    }
    
    const filledSerials = serialNumbers.slice(0, quantity).filter(s => s.trim() !== '');
    const uniqueSerials = new Set(filledSerials);
    
    return filledSerials.length === quantity && uniqueSerials.size === quantity;
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateSerialNumbers()) {
      setErrors({ serial_numbers: 'Please fill all serial numbers with unique values' });
      return;
    }
    
    setIsSubmitting(true);
    setErrors({});
    setFailedItems([]);

    try {
      const quantity = parseInt(formData.quantity as string) || 1;

      const submitData = {
        ...formData,
        price: parseFloat(formData.price as string) || 0,
        quantity: quantity,
        serial_numbers: quantity > 1 ? serialNumbers.slice(0, quantity).map(s => s.trim()) : undefined,
      };

      console.log('Submitting data:', submitData);
      console.log('Current formData.serial_number:', formData.serial_number);
      console.log('Current serialNumbers:', serialNumbers);

      const result = item 
        ? await itemsApi.update(item.id, submitData)
        : await itemsApi.create(submitData);
      
      console.log('Update result:', result);

      if (item) {
        // Editing mode - result is a single Item
        if (onSuccess && result) {
          onSuccess(result as Item);
        }
      } else {
        // Creating mode - handle batch results
        if (result && typeof result === 'object' && 'failed_items' in result) {
          const batchResult = result as unknown as {
            success: boolean;
            items: Item[];
            failed_items?: Array<{ index: number; serial_number: string; error: string }>;
            items_created: number;
            items_failed: number;
          };

          if (batchResult.failed_items && batchResult.failed_items.length > 0) {
            setFailedItems(batchResult.failed_items);
            // Show a warning message but still consider it a partial success
            if (batchResult.items_created > 0) {
              setErrors({
                submit: `Created ${batchResult.items_created} items successfully, but ${batchResult.items_failed} failed. See details below.`
              });
            } else {
              setErrors({
                submit: `Failed to create all ${batchResult.items_failed} items. See details below.`
              });
            }
          }
        }

        if (onSuccess) {
          // Handle different response formats for creation
          if (Array.isArray(result)) {
            onSuccess(result[0]);
          } else if (result && typeof result === 'object' && 'items' in result) {
            // Handle batch creation response
            const batchResult = result as unknown as { success: boolean; items: Item[] };
            if (batchResult.items && batchResult.items.length > 0) {
              onSuccess(batchResult.items[0]);
            }
          } else if (result) {
            onSuccess(result as Item);
          }
        }
      }
    } catch (error: unknown) {
      console.error('Error creating item:', error);
      
      // Extract error message from backend response
      let errorMessage = 'Failed to create item. Please try again.';
      
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as { 
          response?: { 
            data?: { 
              error?: string; 
              detail?: string | Array<{ loc?: (string | number)[]; msg?: string; message?: string; type?: string }>;
              message?: string;
            };
            status?: number;
          } 
        };
        const responseData = axiosError.response?.data;
        const statusCode = axiosError.response?.status;
        
        console.log('🔴 Backend error response:', JSON.stringify(responseData, null, 2));
        console.log('🔴 Status code:', statusCode);
        
        // Handle different error formats from backend
        if (statusCode === 403) {
          errorMessage = 'Permission denied. You may not have access to create items.';
        } else if (statusCode === 401) {
          errorMessage = 'Session expired. Please login again.';
        } else if (responseData?.detail) {
          // Backend returns detail as string (our new format)
          if (typeof responseData.detail === 'string') {
            errorMessage = responseData.detail;
          } else if (Array.isArray(responseData.detail)) {
            // Pydantic v2 validation errors (fallback)
            const messages = responseData.detail.map(err => {
              const fieldName = err.loc ? err.loc.filter(l => typeof l === 'string').join(' → ') : 'Field';
              let message = err.msg || err.message || 'Invalid value';
              // Remove "Value error, " prefix
              if (message.startsWith('Value error, ')) {
                message = message.substring(13);
              }
              return `${fieldName}: ${message}`;
            });
            errorMessage = messages.join('; ');
          }
        } else if (responseData?.error) {
          errorMessage = responseData.error;
        } else if (responseData?.message) {
          errorMessage = responseData.message;
        }
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      console.log('🔴 Final error message:', errorMessage);
      setErrors({ submit: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle quantity change with validation
  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFormData(prev => ({ ...prev, quantity: value }));
  };

  const handleQuantityBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const numValue = parseInt(value) || 1;
    const validValue = Math.max(1, Math.min(100, numValue));
    setFormData(prev => ({ ...prev, quantity: validValue.toString() }));
  };

  // Handle price change with validation
  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFormData(prev => ({ ...prev, price: value }));
  };

  const handlePriceBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const numValue = parseFloat(value) || 0;
    const validValue = Math.max(0, numValue);
    setFormData(prev => ({ ...prev, price: validValue.toString() }));
  };

  // Render serial number inputs
  const renderSerialNumberInputs = () => {
    const quantity = Math.max(1, Math.min(100, parseInt(formData.quantity as string) || 1));
    
    if (quantity === 1) {
      return (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Serial Number *
          </label>
          <input
            type="text"
            value={formData.serial_number}
            onChange={(e) => {
              const value = e.target.value;
              console.log('Serial number changed to:', value);
              setFormData(prev => ({ ...prev, serial_number: value }));
              setSerialNumbers([value]); // Keep serialNumbers array in sync
            }}
            className="input-enhanced w-full"
            placeholder="Enter serial number"
            required
          />
        </div>
      );
    }

    return (
      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="block text-sm font-medium text-gray-700">
            Serial Numbers * ({quantity} items)
          </label>
          <div className="flex items-center text-xs text-blue-600">
            <Info className="h-3 w-3 mr-1" />
            Each item will be created separately
          </div>
        </div>
        
        <div className="space-y-3 max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-4">
          {Array(quantity).fill(0).map((_, index) => (
            <div key={index} className="flex items-center space-x-3">
              <div className="w-12 text-center">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-800 text-sm font-medium">
                  {index + 1}
                </span>
              </div>
              
              <div className="flex-1">
                <input
                  type="text"
                  value={serialNumbers[index] || ''}
                  onChange={(e) => handleSerialNumberChange(index, e.target.value)}
                  placeholder={`Serial number for item ${index + 1}`}
                  className="input-enhanced w-full"
                  required
                />
              </div>
              
              <div className="w-20 text-xs text-gray-500 text-center">
                Item {index + 1}
              </div>
            </div>
          ))}
        </div>
        
        {errors.serial_numbers && (
          <div className="mt-2 flex items-center text-sm text-red-600">
            <AlertCircle className="h-4 w-4 mr-1" />
            {errors.serial_numbers}
          </div>
        )}
      </div>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl mr-4 shadow-lg">
            <Package className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-gradient text-3xl font-bold">
              {item ? 'Edit Item' : 'Item Details'}
            </h2>
            <p className="text-enhanced text-lg mt-2">
              {item 
                ? 'Update the information below to modify this inventory item'
                : 'Fill in the information below to create your inventory items'
              }
            </p>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="form-section-enhanced">
            <h3>Basic Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Item Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="input-enhanced w-full"
                  placeholder="Enter item name"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category *
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value as Item['category'] }))}
                  className="select-enhanced w-full"
                  required
                >
                  <option value="LAPTOP">Laptop</option>
                  <option value="DESKTOP">Desktop</option>
                  <option value="MONITOR">Monitor</option>
                  <option value="RPI">Raspberry Pi</option>
                  <option value="PENDRIVE">Pendrive</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>
          </div>

          {/* Quantity and Pricing */}
          <div className="form-section-enhanced">
            <h3>Quantity & Pricing</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quantity *
                </label>
                <input
                  type="text"
                  value={formData.quantity}
                  onChange={handleQuantityChange}
                  onBlur={handleQuantityBlur}
                  className="input-enhanced w-full"
                  placeholder="Enter quantity"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Price 
                </label>
                <input
                  type="text"
                  value={formData.price}
                  onChange={handlePriceChange}
                  onBlur={handlePriceBlur}
                  className="input-enhanced w-full"
                  placeholder="Enter price"
                />
              </div>
            </div>
          </div>

          {/* Serial Numbers */}
          <div className="form-section-enhanced">
            <h3>Serial Numbers</h3>
            {renderSerialNumberInputs()}
          </div>

          {/* Additional Information */}
          <div className="form-section-enhanced">
            <h3>Additional Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Brand
                </label>
                <ComboBox
                  value={formData.brand || ''}
                  onChange={(val) => setFormData(prev => ({ ...prev, brand: val }))}
                  options={existingBrands}
                  placeholder="Select or enter brand"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Model
                </label>
                <ComboBox
                  value={formData.model || ''}
                  onChange={(val) => setFormData(prev => ({ ...prev, model: val }))}
                  options={existingModels}
                  placeholder="Select or enter model"
                />
              </div>

              

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Assigned to Project
                </label>
                <input
                  type="text"
                  value={formData.assigned_to_project || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, assigned_to_project: e.target.value }))}
                  className="input-enhanced w-full"
                  placeholder="Enter project name (optional)"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Purchase Date
                </label>
                <input
                  type="date"
                  value={formData.purchase_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, purchase_date: e.target.value }))}
                  className="input-enhanced w-full"
                />
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
              className="input-enhanced w-full"
              placeholder="Enter item description"
            />
          </div>

          {/* Error Display */}
          {errors.submit && (
            <div className="space-y-3">
              <div className="flex items-center text-sm text-red-600">
                <AlertCircle className="h-4 w-4 mr-1" />
                {errors.submit}
              </div>

              {/* Display failed items details */}
              {failedItems.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-red-800 mb-3">Failed Items:</h4>
                  <div className="space-y-2">
                    {failedItems.map((item, idx) => (
                      <div key={idx} className="flex items-start text-sm">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-200 text-red-800 text-xs font-medium mr-3 flex-shrink-0">
                          {item.index}
                        </span>
                        <div className="flex-1">
                          <div className="font-medium text-red-900">Serial: {item.serial_number}</div>
                          <div className="text-red-700 mt-1">{item.error}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Form Actions */}
          <div className="flex justify-end space-x-3">
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button type="submit" loading={isSubmitting}>
              {isSubmitting 
                ? (item ? 'Updating...' : 'Creating...') 
                : (item ? 'Update Item' : 'Create Item')
              }
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default ItemForm;
