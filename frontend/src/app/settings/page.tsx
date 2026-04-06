'use client';

import React, { useState } from 'react';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { usersApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { 
  Settings, 
  Save, 
  RefreshCw,
  Bell,
  Shield,
  Key,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

const SettingsPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.permissions?.is_admin || false;
  const [settings, setSettings] = useState({
    // System Settings
    system_name: 'Qinventory',
    system_description: 'Modern Inventory Management System',
    timezone: 'Asia/Kolkata',
    date_format: 'DD/MM/YYYY',
    currency: 'INR',
    
    // Notification Settings
    email_notifications: true,
    browser_notifications: true,
    maintenance_alerts: true,
    low_stock_alerts: true,
    assignment_reminders: true,
    
    // Security Settings
    session_timeout: '30',
    password_policy: 'MEDIUM',
    two_factor_auth: false,
    audit_logging: true,
    
    // Display Settings
    items_per_page: '25',
    default_view: 'list',
    theme: 'light',
    compact_mode: false,
  });

  const [saving, setSaving] = useState(false);

  // Password change state
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });
  const [passwordChanging, setPasswordChanging] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handlePasswordChange = async () => {
    setPasswordMessage(null);
    
    // Client-side validation
    if (!passwordData.current_password) {
      setPasswordMessage({ type: 'error', text: 'Current password is required' });
      return;
    }
    if (!passwordData.new_password) {
      setPasswordMessage({ type: 'error', text: 'New password is required' });
      return;
    }
    if (passwordData.new_password.length < 8) {
      setPasswordMessage({ type: 'error', text: 'New password must be at least 8 characters long' });
      return;
    }
    if (passwordData.new_password !== passwordData.confirm_password) {
      setPasswordMessage({ type: 'error', text: 'New passwords do not match' });
      return;
    }
    if (passwordData.current_password === passwordData.new_password) {
      setPasswordMessage({ type: 'error', text: 'New password must be different from current password' });
      return;
    }

    setPasswordChanging(true);
    try {
      await usersApi.changePassword(passwordData);
      setPasswordMessage({ type: 'success', text: 'Password changed successfully!' });
      setPasswordData({ current_password: '', new_password: '', confirm_password: '' });
    } catch (error: unknown) {
      const axiosError = error as { response?: { data?: { detail?: string } } };
      const errorMessage = axiosError.response?.data?.detail || 'Failed to change password. Please try again.';
      setPasswordMessage({ type: 'error', text: errorMessage });
    } finally {
      setPasswordChanging(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    // Mock save operation
    setTimeout(() => {
      setSaving(false);
      alert('Settings saved successfully!');
    }, 1000);
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to reset all settings to default values?')) {
      // Reset to defaults
      setSettings({
        system_name: 'Qinventory',
        system_description: 'Modern Inventory Management System',
        timezone: 'Asia/Kolkata',
        date_format: 'DD/MM/YYYY',
        currency: 'INR',
        email_notifications: true,
        browser_notifications: true,
        maintenance_alerts: true,
        low_stock_alerts: true,
        assignment_reminders: true,
        session_timeout: '30',
        password_policy: 'MEDIUM',
        two_factor_auth: false,
        audit_logging: true,
        items_per_page: '25',
        default_view: 'list',
        theme: 'light',
        compact_mode: false,
      });
    }
  };

  const headerActions = isAdmin ? (
    <div className="flex space-x-3">
      <Button variant="outline" onClick={handleReset}>
        <RefreshCw className="mr-2 h-4 w-4" />
        Reset to Defaults
      </Button>
      <Button variant="primary" onClick={handleSave} loading={saving}>
        <Save className="mr-2 h-4 w-4" />
        Save Settings
      </Button>
    </div>
  ) : null;

  return (
    <ProtectedRoute>
      <DashboardLayout 
        title="Settings" 
        subtitle={isAdmin ? "System configuration and preferences" : "Update your account settings"}
        headerActions={headerActions}
      >
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Change Password - Available for all users */}
          <Card>
            <CardHeader>
              <div className="flex items-center">
                <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl mr-4">
                  <Key className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h2 className="heading-enhanced text-2xl">Change Password</h2>
                  <p className="text-enhanced">Update your account password</p>
                </div>
              </div>
            </CardHeader>
            
            <CardContent>
              {passwordMessage && (
                <div className={`mb-6 p-4 rounded-xl flex items-center ${
                  passwordMessage.type === 'success' 
                    ? 'bg-green-50 border border-green-200' 
                    : 'bg-red-50 border border-red-200'
                }`}>
                  {passwordMessage.type === 'success' ? (
                    <CheckCircle className="h-5 w-5 text-green-600 mr-3 flex-shrink-0" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-red-600 mr-3 flex-shrink-0" />
                  )}
                  <span className={passwordMessage.type === 'success' ? 'text-green-800' : 'text-red-800'}>
                    {passwordMessage.text}
                  </span>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Current Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showPasswords.current ? 'text' : 'password'}
                      value={passwordData.current_password}
                      onChange={(e) => setPasswordData(prev => ({ ...prev, current_password: e.target.value }))}
                      className="input-enhanced w-full pr-12"
                      placeholder="Enter your current password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords(prev => ({ ...prev, current: !prev.current }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPasswords.current ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    New Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showPasswords.new ? 'text' : 'password'}
                      value={passwordData.new_password}
                      onChange={(e) => setPasswordData(prev => ({ ...prev, new_password: e.target.value }))}
                      className="input-enhanced w-full pr-12"
                      placeholder="Enter new password (min. 8 characters)"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords(prev => ({ ...prev, new: !prev.new }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPasswords.new ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-gray-500">Must be at least 8 characters long</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Confirm New Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showPasswords.confirm ? 'text' : 'password'}
                      value={passwordData.confirm_password}
                      onChange={(e) => setPasswordData(prev => ({ ...prev, confirm_password: e.target.value }))}
                      className="input-enhanced w-full pr-12"
                      placeholder="Confirm your new password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords(prev => ({ ...prev, confirm: !prev.confirm }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPasswords.confirm ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                <div className="pt-4">
                  <Button 
                    variant="primary" 
                    onClick={handlePasswordChange} 
                    loading={passwordChanging}
                    disabled={!passwordData.current_password || !passwordData.new_password || !passwordData.confirm_password}
                  >
                    <Key className="mr-2 h-4 w-4" />
                    Change Password
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Admin-only settings below */}
          {isAdmin && (
            <>
          {/* System Settings */}
          <Card>
            <CardHeader>
              <div className="flex items-center">
                <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl mr-4">
                  <Settings className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h2 className="heading-enhanced text-2xl">System Settings</h2>
                  <p className="text-enhanced">Basic system configuration</p>
                </div>
              </div>
            </CardHeader>
            
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    System Name
                  </label>
                  <input
                    type="text"
                    value={settings.system_name}
                    onChange={(e) => setSettings(prev => ({ ...prev, system_name: e.target.value }))}
                    className="input-enhanced w-full"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Timezone
                  </label>
                  <select
                    value={settings.timezone}
                    onChange={(e) => setSettings(prev => ({ ...prev, timezone: e.target.value }))}
                    className="select-enhanced w-full"
                  >
                    <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">America/New_York (EST)</option>
                    <option value="Europe/London">Europe/London (GMT)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date Format
                  </label>
                  <select
                    value={settings.date_format}
                    onChange={(e) => setSettings(prev => ({ ...prev, date_format: e.target.value }))}
                    className="select-enhanced w-full"
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Currency
                  </label>
                  <select
                    value={settings.currency}
                    onChange={(e) => setSettings(prev => ({ ...prev, currency: e.target.value }))}
                    className="select-enhanced w-full"
                  >
                    <option value="INR">Indian Rupee (₹)</option>
                    <option value="USD">US Dollar ($)</option>
                    <option value="EUR">Euro (€)</option>
                    <option value="GBP">British Pound (£)</option>
                  </select>
                </div>
              </div>

              <div className="mt-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  System Description
                </label>
                <textarea
                  value={settings.system_description}
                  onChange={(e) => setSettings(prev => ({ ...prev, system_description: e.target.value }))}
                  rows={3}
                  className="input-enhanced w-full"
                />
              </div>
            </CardContent>
          </Card>

          {/* Notification Settings */}
          <Card>
            <CardHeader>
              <div className="flex items-center">
                <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl mr-4">
                  <Bell className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h2 className="heading-enhanced text-2xl">Notifications</h2>
                  <p className="text-enhanced">Configure notification preferences</p>
                </div>
              </div>
            </CardHeader>
            
            <CardContent>
              <div className="space-y-4">
                {[
                  { key: 'email_notifications', label: 'Email Notifications', description: 'Receive notifications via email' },
                  { key: 'browser_notifications', label: 'Browser Notifications', description: 'Show browser push notifications' },
                  { key: 'maintenance_alerts', label: 'Maintenance Alerts', description: 'Alerts for maintenance schedules' },
                  { key: 'low_stock_alerts', label: 'Low Stock Alerts', description: 'Notifications when items are low' },
                  { key: 'assignment_reminders', label: 'Assignment Reminders', description: 'Reminders for overdue assignments' },
                ].map((setting) => (
                  <div key={setting.key} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                    <div>
                      <div className="font-medium text-gray-900">{setting.label}</div>
                      <div className="text-sm text-gray-600">{setting.description}</div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings[setting.key as keyof typeof settings] as boolean}
                        onChange={(e) => setSettings(prev => ({ ...prev, [setting.key]: e.target.checked }))}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Security Settings */}
          <Card>
            <CardHeader>
              <div className="flex items-center">
                <div className="p-3 bg-gradient-to-br from-red-500 to-red-600 rounded-xl mr-4">
                  <Shield className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h2 className="heading-enhanced text-2xl">Security</h2>
                  <p className="text-enhanced">Security and access control settings</p>
                </div>
              </div>
            </CardHeader>
            
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Session Timeout (minutes)
                  </label>
                  <input
                    type="number"
                    value={settings.session_timeout}
                    onChange={(e) => setSettings(prev => ({ ...prev, session_timeout: e.target.value }))}
                    className="input-enhanced w-full"
                    min="5"
                    max="480"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Password Policy
                  </label>
                  <select
                    value={settings.password_policy}
                    onChange={(e) => setSettings(prev => ({ ...prev, password_policy: e.target.value }))}
                    className="select-enhanced w-full"
                  >
                    <option value="LOW">Low Security</option>
                    <option value="MEDIUM">Medium Security</option>
                    <option value="HIGH">High Security</option>
                  </select>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {[
                  { key: 'two_factor_auth', label: 'Two-Factor Authentication', description: 'Require 2FA for all users' },
                  { key: 'audit_logging', label: 'Audit Logging', description: 'Log all user actions' },
                ].map((setting) => (
                  <div key={setting.key} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                    <div>
                      <div className="font-medium text-gray-900">{setting.label}</div>
                      <div className="text-sm text-gray-600">{setting.description}</div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings[setting.key as keyof typeof settings] as boolean}
                        onChange={(e) => setSettings(prev => ({ ...prev, [setting.key]: e.target.checked }))}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
            </>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
};

export default SettingsPage;
