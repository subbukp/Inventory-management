'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { 
  LayoutDashboard, 
  Package, 
  Users, 
  BarChart3, 
  Settings,
  LogOut,
  Wrench,
  UserCheck,
  Plus,
  Shield
} from 'lucide-react';

type Permission = 
  | 'can_add_items'
  | 'can_assign_items'
  | 'can_delete_items'
  | 'can_view_reports'
  | 'can_manage_users'
  | 'is_admin';

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: Permission; // If undefined, visible to all
  adminOnly?: boolean; // If true, only visible to admins
}

const navigation: NavItem[] = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Inventory', href: '/inventory', icon: Package },
  { name: 'Add Item', href: '/inventory/create', icon: Plus, permission: 'can_add_items' },
  { name: 'Assignments', href: '/assignments', icon: UserCheck, permission: 'can_assign_items' },
  { name: 'Maintenance', href: '/maintenance', icon: Wrench, permission: 'can_add_items' },
  { name: 'Audit Logs', href: '/logs', icon: BarChart3, permission: 'can_view_reports' },
  { name: 'Users', href: '/users', icon: Users, adminOnly: true },
  { name: 'Settings', href: '/settings', icon: Settings },
];

const Sidebar: React.FC = () => {
  const pathname = usePathname();
  const { logout, user } = useAuth();

  const handleLogout = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    
    try {
      await logout();
    } catch (error) {
      console.error('Sidebar logout error:', error);
    }
  };

  return (
    <div className="bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white w-64 h-screen fixed left-0 top-0 flex flex-col shadow-2xl z-50 overflow-hidden">
      {/* Logo Section */}
      <div className="p-6 border-b border-slate-700 bg-gradient-to-r from-indigo-600/20 to-purple-600/20 flex-shrink-0">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
            <Package className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Qinventory</h1>
            <p className="text-xs text-slate-400 mt-0.5">Inventory System</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="mt-6 flex-1 px-3 overflow-y-auto">
        <div className="space-y-1.5">
          {navigation.map((item) => {
            // Check permissions
            const isAdmin = user?.permissions?.is_admin;
            
            // Admin-only items
            if (item.adminOnly && !isAdmin) {
              return null;
            }
            
            // Permission-based items
            if (item.permission && !isAdmin && !user?.permissions?.[item.permission]) {
              return null;
            }
            
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'group flex items-center px-4 py-3 text-sm font-semibold rounded-xl transition-all duration-200',
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white hover:translate-x-1'
                )}
              >
                <item.icon className={cn(
                  "mr-3 h-5 w-5 flex-shrink-0 transition-transform duration-200",
                  isActive ? "scale-110" : "group-hover:scale-110"
                )} />
                <span className="text-inherit">{item.name}</span>
              </Link>
            );
          })}
        </div>

        {/* Role Badge */}
        {user && (
          <div className="mt-4 mx-1 p-3 rounded-lg bg-slate-800/50 border border-slate-700">
            <div className="flex items-center text-xs text-slate-400">
              <Shield className="h-3.5 w-3.5 mr-2" />
              <span>Role: </span>
              <span className={cn(
                "ml-1 font-semibold",
                user.role === 'ADMIN' ? 'text-green-400' :
                user.role === 'USER' ? 'text-blue-400' : 'text-slate-300'
              )}>
                {user.role || 'VIEWER'}
              </span>
            </div>
          </div>
        )}
      </nav>

      {/* User Profile Section */}
      <div className="p-3 border-t border-slate-700 bg-slate-900/50 flex-shrink-0">
        <div className="mb-3 px-3 py-3 rounded-xl bg-gradient-to-r from-slate-800 to-slate-700 border border-slate-600/50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center shadow-lg ring-2 ring-slate-700">
              <span className="text-white text-sm font-bold">
                {user?.first_name ? user.first_name[0] : user?.username?.[0] || 'U'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-white truncate">
                {user?.full_name || user?.username || 'User'}
              </div>
              <div className="text-xs text-slate-400 truncate">
                {user?.role || 'Role'}
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="group flex items-center w-full px-4 py-3 text-sm font-semibold text-slate-300 rounded-xl hover:bg-red-500/10 hover:text-red-400 transition-all duration-200 border border-transparent hover:border-red-500/30"
        >
          <LogOut className="mr-3 h-5 w-5 flex-shrink-0 group-hover:rotate-12 transition-transform duration-200" />
          <span className="text-inherit">Logout</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
