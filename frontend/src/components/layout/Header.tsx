'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Search, Bell, AlertTriangle, Wrench, Package, CheckCircle, X, Clock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { itemsApi } from '@/lib/api';
import Link from 'next/link';

interface Notification {
  id: string;
  type: 'warning' | 'info' | 'success' | 'alert';
  title: string;
  message: string;
  link?: string;
  time: string;
  read: boolean;
}

interface HeaderProps {
  title?: string;
  subtitle?: string;
  headerActions?: React.ReactNode;
}

const Header: React.FC<HeaderProps> = ({ title, subtitle, headerActions }) => {
  const { isAuthenticated, user } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch notifications based on inventory data
  useEffect(() => {
    const fetchNotifications = async () => {
      if (!isAuthenticated) return;
      
      setLoading(true);
      try {
        const response = await itemsApi.getAll();
        const items = response.items || [];
        const newNotifications: Notification[] = [];

        // Check for items in maintenance
        const maintenanceItems = items.filter(item => item.status === 'MAINTENANCE');
        if (maintenanceItems.length > 0) {
          newNotifications.push({
            id: 'maintenance',
            type: 'warning',
            title: 'Items in Maintenance',
            message: `${maintenanceItems.length} item${maintenanceItems.length > 1 ? 's are' : ' is'} currently in maintenance`,
            link: '/inventory?status=MAINTENANCE',
            time: 'Now',
            read: false,
          });
        }

        // Check for damaged items
        const damagedItems = items.filter(item => item.status === 'DAMAGED');
        if (damagedItems.length > 0) {
          newNotifications.push({
            id: 'damaged',
            type: 'alert',
            title: 'Damaged Items',
            message: `${damagedItems.length} item${damagedItems.length > 1 ? 's are' : ' is'} marked as damaged`,
            link: '/inventory?status=DAMAGED',
            time: 'Now',
            read: false,
          });
        }

        // Check for low quantity items (less than 2)
        const lowStockItems = items.filter(item => item.quantity < 2 && item.status !== 'RETIRED');
        if (lowStockItems.length > 0) {
          newNotifications.push({
            id: 'low-stock',
            type: 'warning',
            title: 'Low Stock Alert',
            message: `${lowStockItems.length} item${lowStockItems.length > 1 ? 's have' : ' has'} low quantity`,
            link: '/inventory',
            time: 'Now',
            read: false,
          });
        }

        // Items available for assignment
        const availableItems = items.filter(item => item.status === 'AVAILABLE');
        if (availableItems.length > 0) {
          newNotifications.push({
            id: 'available',
            type: 'success',
            title: 'Available Items',
            message: `${availableItems.length} item${availableItems.length > 1 ? 's are' : ' is'} available for assignment`,
            link: '/assignments/assign',
            time: 'Now',
            read: true,
          });
        }

        // Total inventory info
        newNotifications.push({
          id: 'total',
          type: 'info',
          title: 'Inventory Summary',
          message: `Total of ${items.length} items in inventory`,
          link: '/inventory',
          time: 'Updated now',
          read: true,
        });

        setNotifications(newNotifications);
      } catch (error) {
        console.error('Failed to fetch notifications:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchNotifications();
    // Refresh notifications every 5 minutes
    const interval = setInterval(fetchNotifications, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-amber-500" />;
      case 'alert':
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'info':
      default:
        return <Package className="h-5 w-5 text-blue-500" />;
    }
  };

  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    );
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  return (
    <header className="bg-white/80 backdrop-blur-xl border-b border-slate-200/60 px-10 py-6 shadow-sm sticky top-0 z-40">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          {title && (
            <div className="animate-fade-in">
              <h1 className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 text-4xl font-bold tracking-tight">{title}</h1>
              {subtitle && (
                <p className="text-slate-600 text-base mt-2 font-medium">{subtitle}</p>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center space-x-4">
          {isAuthenticated && (
            <div className="relative hidden md:block">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search inventory..."
                className="pl-12 pr-4 py-2.5 w-80 bg-slate-50/50 border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-200"
              />
            </div>
          )}

          {/* Notification Bell with Dropdown */}
          {isAuthenticated && (
            <div className="relative" ref={dropdownRef}>
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-3 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all duration-200 group"
              >
                <Bell className="h-5 w-5 group-hover:scale-110 transition-transform duration-200" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 h-5 w-5 bg-red-500 rounded-full flex items-center justify-center ring-2 ring-white">
                    <span className="text-white text-xs font-bold">{unreadCount > 9 ? '9+' : unreadCount}</span>
                  </span>
                )}
              </button>

              {/* Notifications Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-96 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden z-50 animate-fade-in">
                  {/* Header */}
                  <div className="px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Bell className="h-5 w-5 text-white" />
                      <span className="text-white font-semibold">Notifications</span>
                      {unreadCount > 0 && (
                        <span className="bg-white/20 text-white text-xs px-2 py-0.5 rounded-full">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    <button 
                      onClick={() => setShowNotifications(false)}
                      className="text-white/80 hover:text-white transition-colors"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Notifications List */}
                  <div className="max-h-96 overflow-y-auto">
                    {loading ? (
                      <div className="p-8 text-center">
                        <div className="animate-spin h-6 w-6 border-2 border-indigo-500 border-t-transparent rounded-full mx-auto mb-2"></div>
                        <p className="text-sm text-slate-500">Loading notifications...</p>
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="p-8 text-center">
                        <Bell className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                        <p className="text-sm text-slate-500">No notifications</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {notifications.map((notification) => (
                          <Link
                            key={notification.id}
                            href={notification.link || '#'}
                            onClick={() => {
                              markAsRead(notification.id);
                              setShowNotifications(false);
                            }}
                            className={`block px-4 py-3 hover:bg-slate-50 transition-colors ${
                              !notification.read ? 'bg-indigo-50/50' : ''
                            }`}
                          >
                            <div className="flex items-start space-x-3">
                              <div className="flex-shrink-0 mt-0.5">
                                {getNotificationIcon(notification.type)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                  <p className={`text-sm font-medium ${
                                    !notification.read ? 'text-slate-900' : 'text-slate-700'
                                  }`}>
                                    {notification.title}
                                  </p>
                                  {!notification.read && (
                                    <span className="h-2 w-2 bg-indigo-500 rounded-full flex-shrink-0"></span>
                                  )}
                                </div>
                                <p className="text-sm text-slate-500 mt-0.5">{notification.message}</p>
                                <div className="flex items-center mt-1 text-xs text-slate-400">
                                  <Clock className="h-3 w-3 mr-1" />
                                  {notification.time}
                                </div>
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Footer */}
                  {notifications.length > 0 && unreadCount > 0 && (
                    <div className="px-4 py-3 bg-slate-50 border-t border-slate-100">
                      <button
                        onClick={markAllAsRead}
                        className="w-full text-center text-sm text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
                      >
                        Mark all as read
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {headerActions}

          {isAuthenticated && user && (
            <div className="flex items-center space-x-3 bg-gradient-to-r from-slate-50 to-slate-100/50 hover:from-slate-100 hover:to-slate-200/50 border border-slate-200 rounded-xl px-4 py-2.5 transition-all duration-200 shadow-sm hover:shadow-md cursor-pointer">
              <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-md ring-2 ring-white">
                <span className="text-white text-sm font-bold">
                  {user.first_name ? user.first_name[0] : user.username[0]}
                </span>
              </div>
              <div className="text-left hidden md:block">
                <div className="text-sm font-semibold text-slate-800">
                  {user.full_name || user.username}
                </div>
                <div className="text-xs text-slate-500 font-medium">
                  {user.role}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
