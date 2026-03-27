import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminProvider } from './contexts/AdminContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { Layout } from './components/Layout/Layout';
import { Dashboard } from './pages/Dashboard';
import { CollegeDashboard } from './pages/CollegeDashboard';
import { NotFoundLogos } from './pages/NotFoundLogos';
import { ModelList } from './pages/ModelList';
import { ModelShow } from './pages/ModelShow';
import { ModelCreate } from './pages/ModelCreate';
import { ModelEdit } from './pages/ModelEdit';
import { Login } from './pages/Login';
import { Profile } from './pages/Profile';
import { Settings } from './pages/Settings';
import { AdminUsers } from './pages/AdminUsers';
import { Docs } from './pages/Docs';
import { Schema } from './pages/Schema';
import { LogoApprovals } from './pages/LogoApprovals';
import { LoadingSpinner } from './components/Common/LoadingSpinner';
import type { AdminConfig } from './types';
import { useState, useEffect } from 'react';
import { createApiClient } from './lib/api';
import './styles/index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

export interface AdminUIProps extends AdminConfig {
  enableAuth?: boolean;
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <LoadingSpinner />
      </div>
    );
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
}

function AppRoutes({ showDashboard, defaultRoute }: { showDashboard: boolean; defaultRoute: string }) {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Navigate to={defaultRoute} replace />} />
        {showDashboard && <Route path="dashboard" element={<Dashboard />} />}
        <Route path="college-dashboard" element={<CollegeDashboard />} />
        <Route path="not-found-logos" element={<NotFoundLogos />} />
        <Route path="schema" element={<Schema />} />
        <Route path="docs" element={<Docs />} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={<Settings />} />
        <Route path="admin-users" element={<AdminUsers />} />
        <Route path="logo-approvals" element={<LogoApprovals />} />
        <Route path="models" element={<div className="p-6">Select a model from the sidebar</div>} />
        <Route path="models/:modelName" element={<ModelList />} />
        <Route path="models/:modelName/:id" element={<ModelShow />} />
        <Route path="models/:modelName/create" element={<ModelCreate />} />
        <Route path="models/:modelName/:id/edit" element={<ModelEdit />} />
      </Route>
    </Routes>
  );
}

export function AdminUI({ apiUrl, title = 'Admin Panel', theme, models }: AdminUIProps) {
  const [config, setConfig] = useState<{ showDashboard: boolean; defaultRoute: string } | null>(null);
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const api = createApiClient(apiUrl);
        const configData = await api.getConfig();
        setConfig({
          showDashboard: configData.ui.showDashboard,
          defaultRoute: configData.ui.defaultRoute
        });
      } catch (error) {
        console.error('Failed to fetch config, using defaults:', error);
        // Fallback to defaults
        setConfig({
          showDashboard: true,
          defaultRoute: '/'
        });
      } finally {
        setIsLoadingConfig(false);
      }
    };

    fetchConfig();
  }, [apiUrl]);

  if (isLoadingConfig) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <AdminProvider apiUrl={apiUrl} title={title} theme={theme} models={models}>
            <ToastProvider>
              <AppRoutes 
                showDashboard={config?.showDashboard ?? true} 
                defaultRoute={config?.defaultRoute ?? '/'} 
              />
            </ToastProvider>
          </AdminProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
