import React, { createContext, useContext, ReactNode } from 'react';
import { createApiClient, ApiClient } from '../lib/api';
import type { AdminConfig } from '../types';

interface AdminContextValue extends AdminConfig {
  apiClient: ApiClient;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({
  children,
  apiUrl,
  title,
  theme,
  models,
}: AdminConfig & { children: ReactNode }) {
  const apiClient = React.useMemo(() => createApiClient(apiUrl), [apiUrl]);

  const value: AdminContextValue = {
    apiUrl,
    title,
    theme,
    models,
    apiClient,
  };

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error('useAdmin must be used within AdminProvider');
  }
  return context;
}
