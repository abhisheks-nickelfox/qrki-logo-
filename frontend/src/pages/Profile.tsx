import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useAdmin } from '../contexts/AdminContext';
import { useToastContext } from '../contexts/ToastContext';
import { LoadingSpinner } from '../components/Common/LoadingSpinner';
import {
  UserCircleIcon,
  EnvelopeIcon,
  ShieldCheckIcon,
  KeyIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';

export function Profile() {
  const { user, isAuthenticated } = useAuth();
  const { apiClient } = useAdmin();
  const toast = useToastContext();
  
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Mock user for when auth is disabled
  const displayUser = user || {
    id: 1,
    username: 'Admin User',
    email: 'admin@example.com',
    role: 'SUPER_ADMIN'
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Check if auth is enabled
    if (!isAuthenticated) {
      toast.error('Authentication is not enabled');
      return;
    }

    // Validation
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    setLoading(true);

    try {
      await apiClient.changePassword(currentPassword, newPassword);
      
      toast.success('Password changed successfully');
      setIsChangingPassword(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to change password');
      toast.error('Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  const formatRole = (role: string) => {
    return role
      .split('_')
      .map(word => word.charAt(0) + word.slice(1).toLowerCase())
      .join(' ');
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN':
        return 'bg-purple-100 text-purple-800';
      case 'ADMIN':
        return 'bg-blue-100 text-blue-800';
      case 'EDITOR':
        return 'bg-green-100 text-green-800';
      case 'VIEWER':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (!user && isAuthenticated) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <LoadingSpinner />
            <p className="mt-4 text-gray-600">Loading user profile...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Profile</h1>
          <p className="mt-2 text-sm text-gray-600">
            Manage your account settings and preferences
          </p>
          {!isAuthenticated && (
            <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-sm text-yellow-800">
                <strong>Note:</strong> Authentication is not enabled. Showing demo profile data.
              </p>
            </div>
          )}
        </div>

      <div className="space-y-6">
        {/* Profile Information Card */}
        <div className="card">
          <div className="flex items-center mb-6">
            <div className="bg-primary-100 rounded-full p-4">
              <UserCircleIcon className="h-12 w-12 text-primary-600" />
            </div>
            <div className="ml-4">
              <h2 className="text-2xl font-bold text-gray-900">{displayUser.username}</h2>
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getRoleBadgeColor(displayUser.role)}`}>
                {formatRole(displayUser.role)}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-start">
              <UserCircleIcon className="h-5 w-5 text-gray-400 mt-0.5 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-500">Username</p>
                <p className="text-base text-gray-900">{displayUser.username}</p>
              </div>
            </div>

            <div className="flex items-start">
              <EnvelopeIcon className="h-5 w-5 text-gray-400 mt-0.5 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-500">Email</p>
                <p className="text-base text-gray-900">{displayUser.email}</p>
              </div>
            </div>

            <div className="flex items-start">
              <ShieldCheckIcon className="h-5 w-5 text-gray-400 mt-0.5 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-500">Role</p>
                <p className="text-base text-gray-900">{formatRole(displayUser.role)}</p>
              </div>
            </div>

            <div className="flex items-start">
              <CheckCircleIcon className="h-5 w-5 text-gray-400 mt-0.5 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-500">User ID</p>
                <p className="text-base text-gray-900 font-mono">#{displayUser.id}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Change Password Card */}
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <KeyIcon className="h-6 w-6 text-gray-400 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">Change Password</h3>
            </div>
            {!isChangingPassword && isAuthenticated && (
              <button
                onClick={() => setIsChangingPassword(true)}
                className="btn-primary"
              >
                Change Password
              </button>
            )}
          </div>

          {!isAuthenticated ? (
            <p className="text-sm text-gray-600">
              Password management is only available when authentication is enabled.
            </p>
          ) : isChangingPassword ? (
            <form onSubmit={handleChangePassword} className="space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}

              <div>
                <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  id="currentPassword"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="input"
                  required
                  disabled={loading}
                />
              </div>

              <div>
                <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  id="newPassword"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input"
                  required
                  minLength={8}
                  disabled={loading}
                />
                <p className="mt-1 text-xs text-gray-500">
                  Must be at least 8 characters
                </p>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  id="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input"
                  required
                  disabled={loading}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary"
                >
                  {loading ? (
                    <>
                      <LoadingSpinner size="sm" />
                      <span className="ml-2">Changing...</span>
                    </>
                  ) : (
                    'Change Password'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsChangingPassword(false);
                    setCurrentPassword('');
                    setNewPassword('');
                    setConfirmPassword('');
                    setError('');
                  }}
                  disabled={loading}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <p className="text-sm text-gray-600">
              Keep your account secure by using a strong password and changing it regularly.
            </p>
          )}
        </div>

        {/* Permissions Card */}
        <div className="card">
          <div className="flex items-center mb-6">
            <ShieldCheckIcon className="h-6 w-6 text-gray-400 mr-3" />
            <h3 className="text-lg font-semibold text-gray-900">Permissions</h3>
          </div>

          <div className="space-y-3">
            {displayUser.role === 'SUPER_ADMIN' && (
              <>
                <PermissionItem
                  label="Full System Access"
                  description="Complete control over all models and settings"
                  granted
                />
                <PermissionItem
                  label="User Management"
                  description="Create, edit, and delete admin users"
                  granted
                />
                <PermissionItem
                  label="All CRUD Operations"
                  description="Create, read, update, and delete all records"
                  granted
                />
              </>
            )}

            {displayUser.role === 'ADMIN' && (
              <>
                <PermissionItem
                  label="All CRUD Operations"
                  description="Create, read, update, and delete all records"
                  granted
                />
                <PermissionItem
                  label="Bulk Operations"
                  description="Perform bulk updates and deletes"
                  granted
                />
                <PermissionItem
                  label="User Management"
                  description="Create, edit, and delete admin users"
                  granted={false}
                />
              </>
            )}

            {displayUser.role === 'EDITOR' && (
              <>
                <PermissionItem
                  label="Create Records"
                  description="Add new records to the system"
                  granted
                />
                <PermissionItem
                  label="Edit Records"
                  description="Update existing records"
                  granted
                />
                <PermissionItem
                  label="View Records"
                  description="Read and search all records"
                  granted
                />
                <PermissionItem
                  label="Delete Records"
                  description="Remove records from the system"
                  granted={false}
                />
              </>
            )}

            {displayUser.role === 'VIEWER' && (
              <>
                <PermissionItem
                  label="View Records"
                  description="Read and search all records"
                  granted
                />
                <PermissionItem
                  label="Create Records"
                  description="Add new records to the system"
                  granted={false}
                />
                <PermissionItem
                  label="Edit Records"
                  description="Update existing records"
                  granted={false}
                />
                <PermissionItem
                  label="Delete Records"
                  description="Remove records from the system"
                  granted={false}
                />
              </>
            )}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

interface PermissionItemProps {
  label: string;
  description: string;
  granted: boolean;
}

function PermissionItem({ label, description, granted }: PermissionItemProps) {
  return (
    <div className="flex items-start">
      <div className={`flex-shrink-0 mt-0.5 ${granted ? 'text-green-500' : 'text-gray-300'}`}>
        <CheckCircleIcon className="h-5 w-5" />
      </div>
      <div className="ml-3">
        <p className={`text-sm font-medium ${granted ? 'text-gray-900' : 'text-gray-400'}`}>
          {label}
        </p>
        <p className={`text-xs ${granted ? 'text-gray-600' : 'text-gray-400'}`}>
          {description}
        </p>
      </div>
    </div>
  );
}
