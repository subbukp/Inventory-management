'use client';

import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Shield, Lock } from 'lucide-react';

type Permission = 
  | 'can_add_items'
  | 'can_edit_items'
  | 'can_assign_items'
  | 'can_delete_items'
  | 'can_view_reports'
  | 'can_manage_users'
  | 'is_admin';

interface PermissionGateProps {
  children: React.ReactNode;
  permission?: Permission;
  permissions?: Permission[];
  requireAll?: boolean; // If true, all permissions required. If false, any permission is enough.
  fallback?: React.ReactNode;
  showAccessDenied?: boolean; // Show access denied message instead of hiding
}

/**
 * PermissionGate - Conditional rendering based on user permissions
 * 
 * Usage:
 * <PermissionGate permission="can_add_items">
 *   <AddItemButton />
 * </PermissionGate>
 * 
 * <PermissionGate permissions={['can_add_items', 'can_delete_items']} requireAll={false}>
 *   <AdminPanel />
 * </PermissionGate>
 */
export const PermissionGate: React.FC<PermissionGateProps> = ({
  children,
  permission,
  permissions = [],
  requireAll = false,
  fallback = null,
  showAccessDenied = false,
}) => {
  const { user, isLoading } = useAuth();

  // Still loading - show nothing
  if (isLoading) {
    return null;
  }

  // No user - no access
  if (!user) {
    return showAccessDenied ? <AccessDeniedMessage /> : <>{fallback}</>;
  }

  // Build list of permissions to check
  const permissionsToCheck = permission ? [permission] : permissions;

  // No permissions specified - allow access
  if (permissionsToCheck.length === 0) {
    return <>{children}</>;
  }

  // Check permissions
  const hasPermission = requireAll
    ? permissionsToCheck.every(p => user.permissions?.[p])
    : permissionsToCheck.some(p => user.permissions?.[p]);

  // Admin always has access
  const isAdmin = user.permissions?.is_admin;

  if (hasPermission || isAdmin) {
    return <>{children}</>;
  }

  return showAccessDenied ? <AccessDeniedMessage /> : <>{fallback}</>;
};

/**
 * Access Denied Message Component
 */
const AccessDeniedMessage: React.FC = () => (
  <div className="flex flex-col items-center justify-center p-8 bg-red-50 rounded-xl border border-red-200">
    <div className="p-4 bg-red-100 rounded-full mb-4">
      <Lock className="h-8 w-8 text-red-600" />
    </div>
    <h3 className="text-lg font-semibold text-red-800 mb-2">Access Denied</h3>
    <p className="text-red-600 text-center max-w-md">
      You don't have permission to access this feature. 
      Please contact your administrator if you believe this is an error.
    </p>
  </div>
);

/**
 * Hook to check permissions programmatically
 */
export const usePermission = (permission: Permission): boolean => {
  const { user } = useAuth();
  
  if (!user) return false;
  if (user.permissions?.is_admin) return true;
  
  return !!user.permissions?.[permission];
};

/**
 * Hook to check multiple permissions
 */
export const usePermissions = (
  permissions: Permission[], 
  requireAll = false
): boolean => {
  const { user } = useAuth();
  
  if (!user) return false;
  if (user.permissions?.is_admin) return true;
  
  return requireAll
    ? permissions.every(p => user.permissions?.[p])
    : permissions.some(p => user.permissions?.[p]);
};

/**
 * Role-based gate - for page-level access control
 */
interface RoleGateProps {
  children: React.ReactNode;
  allowedRoles: ('ADMIN' | 'USER' | 'VIEWER')[];
  fallback?: React.ReactNode;
  showAccessDenied?: boolean;
}

export const RoleGate: React.FC<RoleGateProps> = ({
  children,
  allowedRoles,
  fallback = null,
  showAccessDenied = false,
}) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  if (!user) {
    return showAccessDenied ? <AccessDeniedMessage /> : <>{fallback}</>;
  }

  const hasRole = allowedRoles.includes(user.role as 'ADMIN' | 'USER' | 'VIEWER');

  if (hasRole) {
    return <>{children}</>;
  }

  return showAccessDenied ? <AccessDeniedMessage /> : <>{fallback}</>;
};

export default PermissionGate;

