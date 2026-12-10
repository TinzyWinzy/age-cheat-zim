import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

import apiFetch from '../apiClient';

// Role definitions matching backend
export const ROLES = {
  ATHLETE: 'athlete',
  GUARDIAN: 'guardian',
  FIELD_OPERATOR: 'field_operator',
  REGISTRAR: 'registrar',
  ADJUDICATOR: 'adjudicator',
  SPECTATOR: 'spectator',
  ADMIN: 'admin',
  DHA_OFFICER: 'dha_officer',
};

// Route permission matrix (role -> allowed paths)
const ROUTE_PERMISSIONS = {
  '/': Object.values(ROLES),
  '/dashboard': Object.values(ROLES),
  '/register': [ROLES.REGISTRAR, ROLES.ADMIN],
  '/verify': [ROLES.FIELD_OPERATOR, ROLES.ADMIN, ROLES.REGISTRAR],
  '/logs': [ROLES.ADMIN],
  '/fraud-alerts': [ROLES.ADMIN],
  '/team-card/:did': Object.values(ROLES),
  '/privacy': Object.values(ROLES),
  '/cases': [ROLES.ADJUDICATOR, ROLES.ADMIN],
  '/schools': [ROLES.ADMIN],
  '/registrars': [ROLES.ADMIN],
  '/athlete/:did': [ROLES.ADMIN, ROLES.REGISTRAR],
  '/camera-check': [ROLES.FIELD_OPERATOR, ROLES.ADMIN],
  '/roster': [ROLES.FIELD_OPERATOR, ROLES.ADMIN],
  '/offline-queue': [ROLES.FIELD_OPERATOR, ROLES.ADMIN],
  '/eligibility/:did': Object.values(ROLES),
  '/appeal': [ROLES.ATHLETE, ROLES.GUARDIAN],
  '/notifications': [ROLES.ATHLETE, ROLES.GUARDIAN, ROLES.ADJUDICATOR],
  '/freeze/:did': [ROLES.REGISTRAR, ROLES.ADMIN],
  '/decide/:caseId': [ROLES.ADJUDICATOR, ROLES.ADMIN],
  '/panel-notifications': [ROLES.ADJUDICATOR, ROLES.ADMIN],
  '/registry-docs': [ROLES.DHA_OFFICER, ROLES.ADMIN],
  '/anchor-audit': [ROLES.DHA_OFFICER, ROLES.ADMIN],
  '/register-team': [ROLES.REGISTRAR, ROLES.ADMIN],
  '/team/:id': [ROLES.FIELD_OPERATOR, ROLES.REGISTRAR, ROLES.ADMIN],
};

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check for existing session on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('agetrust_user');
    const storedToken = localStorage.getItem('agetrust_token');
    if (storedUser && storedToken) {
      try {
        setUser(JSON.parse(storedUser));
        // Verify token with backend
        apiFetch('/auth/me').then(res => {
          if (!res.ok) {
            localStorage.removeItem('agetrust_user');
            localStorage.removeItem('agetrust_token');
            setUser(null);
          }
        }).catch(() => {
          // Network error, keep local session
        });
      } catch {
        localStorage.removeItem('agetrust_user');
        localStorage.removeItem('agetrust_token');
      }
    }
    setLoading(false);
  }, []);

  const login = useCallback((userData, token) => {
    setUser(userData);
    localStorage.setItem('agetrust_user', JSON.stringify(userData));
    localStorage.setItem('agetrust_token', token);
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('agetrust_user');
    localStorage.removeItem('agetrust_token');
  }, []);

  const canAccess = useCallback((path) => {
    if (!user) return false;
    const pattern = path.replace(/:[^/]+/g, '[^/]+');
    for (const [route, roles] of Object.entries(ROUTE_PERMISSIONS)) {
      const routePattern = route.replace(/:[^/]+/g, '[^/]+');
      if (new RegExp(`^${routePattern}$`).test(path)) {
        return roles.includes(user.role);
      }
    }
    return false;
  }, [user]);

  const hasRole = useCallback((...roles) => {
    if (!user) return false;
    return roles.includes(user.role);
  }, [user]);

  const value = {
    user,
    loading,
    login,
    logout,
    canAccess,
    hasRole,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;