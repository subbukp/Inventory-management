'use client';

import React from 'react';
import { Search, Bell } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  headerActions?: React.ReactNode;
}

const Header: React.FC<HeaderProps> = ({ title, subtitle, headerActions }) => {
  const { isAuthenticated, user } = useAuth();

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

          {isAuthenticated && (
            <button className="relative p-3 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all duration-200 group">
              <Bell className="h-5 w-5 group-hover:scale-110 transition-transform duration-200" />
              <span className="absolute top-2 right-2 h-2 w-2 bg-red-500 rounded-full animate-pulse ring-2 ring-white"></span>
            </button>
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
