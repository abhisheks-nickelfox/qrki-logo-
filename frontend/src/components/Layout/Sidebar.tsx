import { Link, useParams, useLocation } from 'react-router-dom';
import { useSchema } from '../../hooks/useSchema';
import { useAdmin } from '../../contexts/AdminContext';
import { useAuth } from '../../contexts/AuthContext';
import { CubeIcon, HomeIcon, Bars3Icon, XMarkIcon, UserGroupIcon } from '@heroicons/react/24/outline';
import { useState, useEffect } from 'react';
import { createApiClient } from '../../lib/api';

export function Sidebar() {
  const { title, apiUrl } = useAdmin();
  const { user } = useAuth();
  const { data: schema, isLoading } = useSchema();
  const { modelName } = useParams();
  const location = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [showDashboard, setShowDashboard] = useState(true);

  // Check if current user is SUPER_ADMIN
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  // Fetch dashboard visibility config
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const api = createApiClient(apiUrl);
        const config = await api.getConfig();
        setShowDashboard(config.ui.showDashboard);
      } catch (error) {
        console.error('Failed to fetch config:', error);
        setShowDashboard(true); // Default to showing dashboard
      }
    };

    fetchConfig();
  }, [apiUrl]);

  const sidebarContent = (
    <>
      {/* Logo/Title */}
      <div className="h-16 flex items-center px-4 border-b border-pink-100">
        <div className="flex items-center min-w-0 flex-1">
          <div className="bg-gradient-to-br from-pink-100 to-blue-100 rounded-xl p-2 flex-shrink-0 shadow-sm">
            <CubeIcon className="h-5 w-5 text-pink-600" />
          </div>
          <div className="ml-2 min-w-0 flex-1">
            <h1 className="text-base font-semibold text-gradient truncate">{title}</h1>
            <p className="text-xs text-gray-500 truncate">Admin Panel</p>
          </div>
        </div>
        {/* Mobile close button */}
        <button
          onClick={() => setIsMobileOpen(false)}
          className="lg:hidden p-2 text-gray-500 hover:text-pink-600 flex-shrink-0 ml-2 transition-colors"
        >
          <XMarkIcon className="h-6 w-6" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3">
        <div className="space-y-1">
          {/* College Dashboard Link - At the top */}
          <Link
            to="/college-dashboard"
            onClick={() => setIsMobileOpen(false)}
            className={`
              flex items-center px-3 py-2 text-sm font-medium rounded-xl transition-all
              ${
                location.pathname === '/college-dashboard'
                  ? 'bg-gradient-to-r from-pink-100 to-blue-100 text-pink-700 shadow-sm'
                  : 'text-gray-700 hover:bg-pink-50'
              }
            `}
          >
            <svg className="mr-3 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25" />
            </svg>
            College Dashboard
          </Link>

          {/* Dashboard Link - Conditionally shown */}
          {showDashboard && (
            <Link
              to="/dashboard"
              onClick={() => setIsMobileOpen(false)}
              className={`
                flex items-center px-3 py-2 text-sm font-medium rounded-xl transition-all
                ${
                  location.pathname === '/dashboard'
                    ? 'bg-gradient-to-r from-pink-100 to-blue-100 text-pink-700 shadow-sm'
                    : 'text-gray-700 hover:bg-pink-50'
                }
              `}
            >
              <HomeIcon className="mr-3 h-5 w-5" />
              Dashboard
            </Link>
          )}

          {/* Admin Users Link - Only for SUPER_ADMIN */}
          {isSuperAdmin && (
            <Link
              to="/admin-users"
              onClick={() => setIsMobileOpen(false)}
              className={`
                flex items-center px-3 py-2 text-sm font-medium rounded-xl transition-all
                ${
                  location.pathname === '/admin-users'
                    ? 'bg-gradient-to-r from-pink-100 to-blue-100 text-pink-700 shadow-sm'
                    : 'text-gray-700 hover:bg-pink-50'
                }
              `}
            >
              <UserGroupIcon className="mr-3 h-5 w-5" />
              Admin Users
            </Link>
          )}

          {/* Logo Approvals Link */}
          <Link
            to="/logo-approvals"
            onClick={() => setIsMobileOpen(false)}
            className={`
              flex items-center px-3 py-2 text-sm font-medium rounded-xl transition-all
              ${
                location.pathname === '/logo-approvals'
                  ? 'bg-gradient-to-r from-pink-100 to-blue-100 text-pink-700 shadow-sm'
                  : 'text-gray-700 hover:bg-pink-50'
              }
            `}
          >
            <svg className="mr-3 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Logo Approvals
          </Link>

          {/* Not Found Logos Link */}
          <Link
            to="/not-found-logos"
            onClick={() => setIsMobileOpen(false)}
            className={`
              flex items-center px-3 py-2 text-sm font-medium rounded-xl transition-all
              ${
                location.pathname === '/not-found-logos'
                  ? 'bg-gradient-to-r from-pink-100 to-blue-100 text-pink-700 shadow-sm'
                  : 'text-gray-700 hover:bg-pink-50'
              }
            `}
          >
            <svg className="mr-3 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
            Not Found Logos
          </Link>

          {/* College Dashboard Link - Removed from here, now at top */}

          {/* Divider */}
          <div className="border-t border-pink-100 my-3"></div>
          
          <div className="px-3 mb-2">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Models</p>
          </div>

          {/* Models */}
          {isLoading ? (
            <div className="px-3 py-2 text-sm text-gray-500">Loading...</div>
          ) : schema ? (
            <>
              {Object.keys(schema)
                .filter((model) => {
                  // Hide AdminUser model from non-SUPER_ADMIN users
                  if (model === 'AdminUser' && !isSuperAdmin) {
                    return false;
                  }
                  return true;
                })
                .map((model) => (
                  <Link
                    key={model}
                    to={`/models/${model}`}
                    onClick={() => setIsMobileOpen(false)}
                    className={`
                      flex items-center px-3 py-2 text-sm font-medium rounded-xl transition-all
                      ${
                        modelName === model
                          ? 'bg-gradient-to-r from-pink-100 to-blue-100 text-pink-700 shadow-sm'
                          : 'text-gray-700 hover:bg-pink-50'
                      }
                    `}
                  >
                    <CubeIcon className="mr-3 h-5 w-5" />
                    <span className="flex-1">{model}</span>
                  </Link>
                ))}
            </>
          ) : (
            <div className="px-3 py-2 text-sm text-red-600">Failed to load</div>
          )}
        </div>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-pink-100">
        <div className="flex items-center justify-center text-xs text-gray-500">
          <span>Powered by</span>
          <span className="ml-1 font-semibold text-gradient">NodeForge</span>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setIsMobileOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 glass rounded-xl shadow-lg text-pink-600 hover:text-pink-700 transition-all"
      >
        <Bars3Icon className="h-6 w-6" />
      </button>

      {/* Mobile overlay */}
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar - Desktop */}
      <div className="hidden lg:flex w-64 glass border-r border-pink-100/50 flex-col">
        {sidebarContent}
      </div>

      {/* Sidebar - Mobile */}
      <div
        className={`
          lg:hidden fixed inset-y-0 left-0 z-50 w-64 glass border-r border-pink-100/50 flex flex-col
          transform transition-transform duration-300 ease-in-out
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {sidebarContent}
      </div>
    </>
  );
}
