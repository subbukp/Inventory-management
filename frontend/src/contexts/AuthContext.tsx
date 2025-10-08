'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApiClient } from '@/lib/api';
import { User } from '@/types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      setIsLoading(true);
      
      // First check if user is authenticated
      const authStatus = await authApiClient.getStatus();
      
      if (authStatus.authenticated && authStatus.user) {
        // If authenticated and user data is available, use it
        setUser(authStatus.user);
      } else if (authStatus.authenticated) {
        // If authenticated but no user data, try to get user info
        try {
          const userInfo = await authApiClient.getUserInfo();
          setUser(userInfo);
        } catch (userError) {
          console.log('User info not available, user needs to login');
          setUser(null);
        }
      } else {
        // If not authenticated, clear user
        setUser(null);
      }
    } catch (error) {
      console.log('Auth check failed, user needs to login');
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const login = () => {
    const authProvider = process.env.NEXT_PUBLIC_AUTH_PROVIDER || 'keycloak';
    const loginUrl = authProvider === 'azuread'
      ? 'http://localhost:8000/auth/login/azuread-tenant-oauth2/'
      : 'http://localhost:8000/auth/login/keycloak/';
    window.location.href = loginUrl;
  };

  const logout = async () => {
    try {
      await authApiClient.logout();
      setUser(null);
      window.location.href = 'http://localhost:8000/auth/logout/';
    } catch (error) {
      console.error('Logout failed:', error);
      setUser(null);
      window.location.href = '/';
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
