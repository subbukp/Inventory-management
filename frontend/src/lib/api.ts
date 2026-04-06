import axios from 'axios';
import Cookies from 'js-cookie';
import { Item, ItemListResponse, CreateItemData, UpdateItemData, User } from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor to add CSRF token
api.interceptors.request.use((config) => {
  const csrfToken = Cookies.get('csrftoken');
  if (csrfToken) {
    config.headers['X-CSRFToken'] = csrfToken;
  }
  return config;
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      // Redirect to login page on authentication errors
      if (!error.config.url?.includes('/auth/')) {
        console.log('🔒 Authentication required, redirecting to login...');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Items API
export const itemsApi = {
  getAll: async (): Promise<ItemListResponse> => {
    const response = await api.get('/items/');
    return response.data;
  },

  getById: async (id: number): Promise<Item> => {
    const response = await api.get(`/items/${id}/`);
    return response.data;
  },

  create: async (data: CreateItemData): Promise<Item | Item[]> => {
    const response = await api.post('/items/create/', data);
    return response.data;
  },

  update: async (id: number, data: UpdateItemData): Promise<Item> => {
    const response = await api.put(`/items/${id}/update/`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/items/${id}/delete/`);
  },
};

// Assignments API
export const assignmentsApi = {
  getAll: async () => {
    const response = await api.get('/assignments/');
    return response.data;
  },

  create: async (data: {
    item_id: number;
    assigned_to_id: number;
    expected_return_date?: string;
    assignment_notes?: string;
  }) => {
    const response = await api.post('/assignments/assign/', data);
    return response.data;
  },
  returnItem: async (assignmentId: number, data: {
    condition_when_returned: string;
    return_notes?: string;
  }) => {
    const response = await api.post(`/assignments/${assignmentId}/return/`, data);
    return response.data;
  },
};

// Logs API
export const logsApi = {
  getAll: async (filters?: {
    action?: string;
    object_type?: string;
    page?: number;
    page_size?: number;
  }) => {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString());
        }
      });
    }
    
    const response = await api.get(`/logs/?${params.toString()}`);
    return response.data;
  },
};


// Auth API - using separate axios instance for auth endpoints
const authApi = axios.create({
  baseURL: `${API_BASE_URL}/auth`,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Add CSRF token to auth API requests
authApi.interceptors.request.use((config) => {
  const csrfToken = Cookies.get('csrftoken');
  if (csrfToken) {
    config.headers['X-CSRFToken'] = csrfToken;
  }
  return config;
});

export const authApiClient = {
  getStatus: async () => {
    const response = await authApi.get('/api/status/');
    return response.data;
  },

  getUserInfo: async (): Promise<User> => {
    const response = await authApi.get('/api/me/');
    return response.data;
  },

  logout: async () => {
    const response = await authApi.post('/api/logout/');
    return response.data;
  },
};

// Users API (User Management - Admin only)
export interface UserProfile {
  id: number;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  full_name: string;
  role: 'ADMIN' | 'USER' | 'VIEWER';
  department?: string;
  position?: string;
  is_active: boolean;
  last_login?: string;
  permissions: {
    can_add_items: boolean;
    can_assign_items: boolean;
    can_delete_items: boolean;
    can_view_reports: boolean;
    can_manage_users: boolean;
    is_admin: boolean;
  };
}

export interface CreateUserData {
  username: string;
  email: string;
  password: string;
  first_name?: string;
  last_name?: string;
  role?: 'ADMIN' | 'USER' | 'VIEWER';
  department?: string;
  position?: string;
}

export interface UpdateUserData {
  first_name?: string;
  last_name?: string;
  role?: 'ADMIN' | 'USER' | 'VIEWER';
  department?: string;
  position?: string;
}

export const usersApi = {
  getAll: async (filters?: { search?: string; role?: string; include_inactive?: boolean }) => {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString());
        }
      });
    }
    const response = await authApi.get(`/api/users/?${params.toString()}`);
    return response.data;
  },

  getById: async (id: number): Promise<UserProfile> => {
    const response = await authApi.get(`/api/users/${id}/`);
    return response.data;
  },

  create: async (data: CreateUserData): Promise<UserProfile> => {
    const response = await authApi.post('/api/users/create/', data);
    return response.data;
  },

  update: async (id: number, data: UpdateUserData): Promise<UserProfile> => {
    const response = await authApi.patch(`/api/users/${id}/update/`, data);
    return response.data;
  },

  delete: async (id: number): Promise<{ message: string; user_id: number }> => {
    const response = await authApi.delete(`/api/users/${id}/delete/`);
    return response.data;
  },

  restore: async (id: number): Promise<{ message: string; user_id: number }> => {
    const response = await authApi.post(`/api/users/${id}/restore/`);
    return response.data;
  },

  changePassword: async (data: { 
    current_password: string; 
    new_password: string; 
    confirm_password: string 
  }): Promise<{ message: string }> => {
    const response = await authApi.post('/api/change-password/', data);
    return response.data;
  },

  adminResetPassword: async (id: number, new_password: string): Promise<{ message: string }> => {
    const response = await authApi.post(`/api/users/${id}/reset-password/`, { new_password });
    return response.data;
  },
};

// Employees API (Slack integration)
export const employeesApi = {
  getAll: async (filters?: {
    search?: string;
    active_only?: boolean;
    department?: string;
    limit?: number;
  }) => {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString());
        }
      });
    }
    
    const response = await api.get(`/employees/?${params.toString()}`);
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get(`/employees/${id}/`);
    return response.data;
  },

  sync: async (data?: {
    force_update?: boolean;
    user_id?: string;
  }) => {
    const response = await api.post('/employees/sync/', data || {});
    return response.data;
  },

  getDepartments: async () => {
    const response = await api.get('/employees/departments/');
    return response.data;
  },
};

export default api;
