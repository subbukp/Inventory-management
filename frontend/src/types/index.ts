export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: string;
  department?: string;
  position?: string;
  permissions: {
    can_add_items: boolean;
    can_edit_items: boolean;
    can_assign_items: boolean;
    can_delete_items: boolean;
    can_view_reports: boolean;
    can_manage_users: boolean;
    is_admin: boolean;
  };
  provider: string;
  last_sso_login?: string;
}

export interface Item {
  id: number;
  name: string;
  description?: string;
  price: number;
  quantity: number;
  serial_number: string;
  category: 'DESKTOP' | 'LAPTOP' | 'RPI' | 'PENDRIVE' | 'MONITOR' | 'OTHER';
  brand?: string;
  supplier?: string;
  model?: string;
  location?: string;
  assigned_to_project?: string;
  status: 'AVAILABLE' | 'IN_USE' | 'MAINTENANCE' | 'RETIRED' | 'DAMAGED';
  warranty?: number;
  warranty_status: 'ACTIVE' | 'EXPIRED' | 'VOID' | 'UNKNOWN';
  purchase_date: string;
  // User tracking fields
  added_by_id: number;
  added_by_username?: string;
  added_by_name?: string;
  created_by_id?: number;
  created_by_username?: string;
  updated_by_id?: number;
  updated_by_username?: string;
  updated_by_name?: string;
  // Timestamps
  created_at: string;
  updated_at: string;
  is_active: boolean;
  is_deleted: boolean;
}

export interface ItemListResponse {
  count: number;
  items: Item[];
}

export interface CreateItemData {
  name: string;
  description?: string;
  price?: number | string;
  quantity: number | string;
  serial_number: string;
  serial_numbers?: string[];
  category: Item['category'];
  brand?: string;
  supplier?: string;
  model?: string;
  location?: string;
  assigned_to_project?: string;
  status?: Item['status'];
  warranty?: number;
  warranty_status?: Item['warranty_status'];
  purchase_date: string;
}

export interface UpdateItemData extends Partial<CreateItemData> {}

export interface ApiError {
  error: string;
  detail?: string | string[];
}
