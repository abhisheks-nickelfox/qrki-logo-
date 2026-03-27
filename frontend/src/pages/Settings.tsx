import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useToastContext } from '../contexts/ToastContext';
import {
  UserCircleIcon,
  ShieldCheckIcon,
  BellIcon,
  PaintBrushIcon,
  UsersIcon,
  ServerIcon,
  ClipboardDocumentListIcon,
} from '@heroicons/react/24/outline';

type TabType = 'account' | 'security' | 'notifications' | 'display' | 'permissions' | 'users' | 'system' | 'audit';

export function Settings() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('account');

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const isAdmin = user?.role === 'ADMIN' || isSuperAdmin;

  const tabs = [
    { id: 'account', label: 'Account', icon: UserCircleIcon, roles: ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'VIEWER'] },
    { id: 'security', label: 'Security', icon: ShieldCheckIcon, roles: ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'VIEWER'] },
    { id: 'notifications', label: 'Notifications', icon: BellIcon, roles: ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'VIEWER'] },
    { id: 'display', label: 'Display', icon: PaintBrushIcon, roles: ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'VIEWER'] },
    { id: 'permissions', label: 'Permissions', icon: ShieldCheckIcon, roles: ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'VIEWER'] },
    { id: 'users', label: 'User Management', icon: UsersIcon, roles: ['SUPER_ADMIN'] },
    { id: 'system', label: 'System', icon: ServerIcon, roles: ['SUPER_ADMIN'] },
    { id: 'audit', label: 'Audit Logs', icon: ClipboardDocumentListIcon, roles: ['SUPER_ADMIN', 'ADMIN'] },
  ];

  const visibleTabs = tabs.filter(tab => 
    user?.role && tab.roles.includes(user.role)
  );

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          <p className="mt-2 text-sm text-gray-600">
            Manage your account settings and preferences
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar Navigation */}
          <div className="lg:w-64 flex-shrink-0">
            <nav className="space-y-1">
              {visibleTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as TabType)}
                    className={`
                      w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors
                      ${isActive
                        ? 'bg-primary-50 text-primary-700'
                        : 'text-gray-700 hover:bg-gray-100'
                      }
                    `}
                  >
                    <Icon className="h-5 w-5 mr-3" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Content Area */}
          <div className="flex-1">
            {activeTab === 'account' && <AccountSettings />}
            {activeTab === 'security' && <SecuritySettings />}
            {activeTab === 'notifications' && <NotificationSettings />}
            {activeTab === 'display' && <DisplaySettings />}
            {activeTab === 'permissions' && <PermissionsSettings />}
            {activeTab === 'users' && isSuperAdmin && <UserManagementSettings />}
            {activeTab === 'system' && isSuperAdmin && <SystemSettings />}
            {activeTab === 'audit' && isAdmin && <AuditLogSettings />}
          </div>
        </div>
      </div>
    </div>
  );
}

// Account Settings Component
function AccountSettings() {
  const { user } = useAuth();
  const toast = useToastContext();
  const [email, setEmail] = useState(user?.email || '');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      toast.success('Account settings saved successfully');
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Account Information</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Username
            </label>
            <input
              type="text"
              value={user?.username || ''}
              disabled
              className="input bg-gray-50"
            />
            <p className="mt-1 text-xs text-gray-500">Username cannot be changed</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Role
            </label>
            <input
              type="text"
              value={user?.role?.replace('_', ' ') || ''}
              disabled
              className="input bg-gray-50"
            />
            <p className="mt-1 text-xs text-gray-500">Role is assigned by administrators</p>
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button onClick={handleSave} disabled={loading} className="btn-primary">
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Security Settings Component
function SecuritySettings() {
  const toast = useToastContext();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }

    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      toast.success('Password changed successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Change Password</h2>
        
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="input"
              required
              minLength={8}
            />
            <p className="mt-1 text-xs text-gray-500">Must be at least 8 characters</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input"
              required
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Changing...' : 'Change Password'}
          </button>
        </form>
      </div>

      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Login History</h2>
        <div className="space-y-3">
          <LoginHistoryItem
            date="2024-03-19 10:30 AM"
            location="New York, USA"
            device="Chrome on Windows"
            status="success"
          />
          <LoginHistoryItem
            date="2024-03-18 02:15 PM"
            location="New York, USA"
            device="Chrome on Windows"
            status="success"
          />
          <LoginHistoryItem
            date="2024-03-17 09:45 AM"
            location="Unknown"
            device="Firefox on Linux"
            status="failed"
          />
        </div>
      </div>
    </div>
  );
}

function LoginHistoryItem({ date, location, device, status }: any) {
  return (
    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
      <div>
        <p className="text-sm font-medium text-gray-900">{date}</p>
        <p className="text-xs text-gray-600">{location} • {device}</p>
      </div>
      <span className={`px-2 py-1 text-xs font-medium rounded ${
        status === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
      }`}>
        {status === 'success' ? 'Success' : 'Failed'}
      </span>
    </div>
  );
}

// Notification Settings Component
function NotificationSettings() {
  const toast = useToastContext();
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [browserNotifications, setBrowserNotifications] = useState(false);
  const [recordChanges, setRecordChanges] = useState(true);
  const [systemUpdates, setSystemUpdates] = useState(true);
  const [securityAlerts, setSecurityAlerts] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    setTimeout(() => {
      toast.success('Notification preferences saved');
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Notification Preferences</h2>
        
        <div className="space-y-6">
          <div>
            <h3 className="text-sm font-medium text-gray-900 mb-3">Notification Channels</h3>
            <div className="space-y-3">
              <ToggleSetting
                label="Email Notifications"
                description="Receive notifications via email"
                checked={emailNotifications}
                onChange={setEmailNotifications}
              />
              <ToggleSetting
                label="Browser Notifications"
                description="Show desktop notifications in your browser"
                checked={browserNotifications}
                onChange={setBrowserNotifications}
              />
            </div>
          </div>

          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-sm font-medium text-gray-900 mb-3">Notification Types</h3>
            <div className="space-y-3">
              <ToggleSetting
                label="Record Changes"
                description="Notify when records are created, updated, or deleted"
                checked={recordChanges}
                onChange={setRecordChanges}
              />
              <ToggleSetting
                label="System Updates"
                description="Notify about system maintenance and updates"
                checked={systemUpdates}
                onChange={setSystemUpdates}
              />
              <ToggleSetting
                label="Security Alerts"
                description="Notify about security-related events"
                checked={securityAlerts}
                onChange={setSecurityAlerts}
              />
            </div>
          </div>
        </div>

        <div className="mt-6">
          <button onClick={handleSave} disabled={loading} className="btn-primary">
            {loading ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Display Settings Component
function DisplaySettings() {
  const toast = useToastContext();
  const [theme, setTheme] = useState('light');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [tableDensity, setTableDensity] = useState('comfortable');
  const [recordsPerPage, setRecordsPerPage] = useState('25');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    setTimeout(() => {
      toast.success('Display preferences saved');
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Display Preferences</h2>
        
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Theme
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setTheme('light')}
                className={`p-4 border-2 rounded-lg transition-colors ${
                  theme === 'light'
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="text-sm font-medium">Light</div>
                <div className="text-xs text-gray-500 mt-1">Default theme</div>
              </button>
              <button
                onClick={() => setTheme('dark')}
                className={`p-4 border-2 rounded-lg transition-colors ${
                  theme === 'dark'
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="text-sm font-medium">Dark</div>
                <div className="text-xs text-gray-500 mt-1">Coming soon</div>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Table Density
            </label>
            <select
              value={tableDensity}
              onChange={(e) => setTableDensity(e.target.value)}
              className="input"
            >
              <option value="compact">Compact</option>
              <option value="comfortable">Comfortable</option>
              <option value="spacious">Spacious</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Records Per Page
            </label>
            <select
              value={recordsPerPage}
              onChange={(e) => setRecordsPerPage(e.target.value)}
              className="input"
            >
              <option value="10">10 records</option>
              <option value="25">25 records</option>
              <option value="50">50 records</option>
              <option value="100">100 records</option>
            </select>
          </div>

          <ToggleSetting
            label="Collapse Sidebar by Default"
            description="Start with sidebar collapsed on page load"
            checked={sidebarCollapsed}
            onChange={setSidebarCollapsed}
          />
        </div>

        <div className="mt-6">
          <button onClick={handleSave} disabled={loading} className="btn-primary">
            {loading ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Permissions Settings Component
function PermissionsSettings() {
  const { user } = useAuth();

  const permissions = {
    SUPER_ADMIN: [
      { name: 'Full System Access', granted: true },
      { name: 'User Management', granted: true },
      { name: 'System Configuration', granted: true },
      { name: 'All CRUD Operations', granted: true },
      { name: 'Bulk Operations', granted: true },
      { name: 'Audit Log Access', granted: true },
    ],
    ADMIN: [
      { name: 'All CRUD Operations', granted: true },
      { name: 'Bulk Operations', granted: true },
      { name: 'Audit Log Access', granted: true },
      { name: 'User Management', granted: false },
      { name: 'System Configuration', granted: false },
    ],
    EDITOR: [
      { name: 'Create Records', granted: true },
      { name: 'Read Records', granted: true },
      { name: 'Update Records', granted: true },
      { name: 'Delete Records', granted: false },
      { name: 'Bulk Operations', granted: false },
      { name: 'User Management', granted: false },
    ],
    VIEWER: [
      { name: 'Read Records', granted: true },
      { name: 'Search & Filter', granted: true },
      { name: 'Create Records', granted: false },
      { name: 'Update Records', granted: false },
      { name: 'Delete Records', granted: false },
      { name: 'Bulk Operations', granted: false },
    ],
  };

  const userPermissions = permissions[user?.role as keyof typeof permissions] || [];

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Your Permissions</h2>
        
        <div className="mb-6">
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600">Current Role:</span>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              user?.role === 'SUPER_ADMIN' ? 'bg-purple-100 text-purple-800' :
              user?.role === 'ADMIN' ? 'bg-blue-100 text-blue-800' :
              user?.role === 'EDITOR' ? 'bg-green-100 text-green-800' :
              'bg-gray-100 text-gray-800'
            }`}>
              {user?.role?.replace('_', ' ')}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {userPermissions.map((permission, index) => (
            <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-sm font-medium text-gray-900">{permission.name}</span>
              <span className={`px-2 py-1 text-xs font-medium rounded ${
                permission.granted ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'
              }`}>
                {permission.granted ? 'Granted' : 'Not Granted'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// User Management Settings Component (SUPER_ADMIN only)
function UserManagementSettings() {
  const toast = useToastContext();
  const [minPasswordLength, setMinPasswordLength] = useState('8');
  const [requireSpecialChars, setRequireSpecialChars] = useState(true);
  const [passwordExpiry, setPasswordExpiry] = useState('90');
  const [maxLoginAttempts, setMaxLoginAttempts] = useState('5');
  const [lockoutDuration, setLockoutDuration] = useState('30');
  const [sessionTimeout, setSessionTimeout] = useState('60');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    setTimeout(() => {
      toast.success('User management settings saved');
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Password Policy</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Minimum Password Length
            </label>
            <input
              type="number"
              value={minPasswordLength}
              onChange={(e) => setMinPasswordLength(e.target.value)}
              className="input"
              min="6"
              max="32"
            />
          </div>

          <ToggleSetting
            label="Require Special Characters"
            description="Passwords must contain at least one special character"
            checked={requireSpecialChars}
            onChange={setRequireSpecialChars}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Password Expiry (days)
            </label>
            <input
              type="number"
              value={passwordExpiry}
              onChange={(e) => setPasswordExpiry(e.target.value)}
              className="input"
              min="0"
            />
            <p className="mt-1 text-xs text-gray-500">Set to 0 to disable password expiry</p>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Account Lockout Policy</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Max Failed Login Attempts
            </label>
            <input
              type="number"
              value={maxLoginAttempts}
              onChange={(e) => setMaxLoginAttempts(e.target.value)}
              className="input"
              min="3"
              max="10"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Lockout Duration (minutes)
            </label>
            <input
              type="number"
              value={lockoutDuration}
              onChange={(e) => setLockoutDuration(e.target.value)}
              className="input"
              min="5"
            />
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Session Settings</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Session Timeout (minutes)
            </label>
            <input
              type="number"
              value={sessionTimeout}
              onChange={(e) => setSessionTimeout(e.target.value)}
              className="input"
              min="15"
            />
            <p className="mt-1 text-xs text-gray-500">Users will be logged out after this period of inactivity</p>
          </div>
        </div>
      </div>

      <button onClick={handleSave} disabled={loading} className="btn-primary">
        {loading ? 'Saving...' : 'Save Settings'}
      </button>
    </div>
  );
}

// System Settings Component (SUPER_ADMIN only)
function SystemSettings() {
  const toast = useToastContext();
  const [appTitle, setAppTitle] = useState('NodeForge Admin');
  const [primaryColor, setPrimaryColor] = useState('#3B82F6');
  const [auditLogging, setAuditLogging] = useState(true);
  const [queryTimeout, setQueryTimeout] = useState('30');
  const [maxRecords, setMaxRecords] = useState('1000');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    setTimeout(() => {
      toast.success('System settings saved');
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Application Branding</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Application Title
            </label>
            <input
              type="text"
              value={appTitle}
              onChange={(e) => setAppTitle(e.target.value)}
              className="input"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Primary Color
            </label>
            <div className="flex gap-3">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-10 w-20 rounded border border-gray-300"
              />
              <input
                type="text"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="input flex-1"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Performance Settings</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Query Timeout (seconds)
            </label>
            <input
              type="number"
              value={queryTimeout}
              onChange={(e) => setQueryTimeout(e.target.value)}
              className="input"
              min="5"
              max="120"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Max Records Per Request
            </label>
            <input
              type="number"
              value={maxRecords}
              onChange={(e) => setMaxRecords(e.target.value)}
              className="input"
              min="100"
              max="10000"
            />
          </div>

          <ToggleSetting
            label="Enable Audit Logging"
            description="Log all user actions and system events"
            checked={auditLogging}
            onChange={setAuditLogging}
          />
        </div>
      </div>

      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">System Health</h2>
        
        <div className="space-y-3">
          <HealthItem label="Database Connection" status="healthy" />
          <HealthItem label="API Server" status="healthy" />
          <HealthItem label="Authentication Service" status="healthy" />
          <HealthItem label="Cache Service" status="warning" message="High memory usage" />
        </div>
      </div>

      <button onClick={handleSave} disabled={loading} className="btn-primary">
        {loading ? 'Saving...' : 'Save Settings'}
      </button>
    </div>
  );
}

function HealthItem({ label, status, message }: any) {
  return (
    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
      <span className="text-sm font-medium text-gray-900">{label}</span>
      <div className="flex items-center gap-2">
        {message && <span className="text-xs text-gray-600">{message}</span>}
        <span className={`px-2 py-1 text-xs font-medium rounded ${
          status === 'healthy' ? 'bg-green-100 text-green-800' :
          status === 'warning' ? 'bg-yellow-100 text-yellow-800' :
          'bg-red-100 text-red-800'
        }`}>
          {status === 'healthy' ? 'Healthy' : status === 'warning' ? 'Warning' : 'Error'}
        </span>
      </div>
    </div>
  );
}

// Audit Log Settings Component (SUPER_ADMIN, ADMIN)
function AuditLogSettings() {
  const [filterUser, setFilterUser] = useState('');
  const [filterAction, setFilterAction] = useState('all');
  const [filterDate, setFilterDate] = useState('');

  const auditLogs = [
    { id: 1, user: 'admin', action: 'CREATE', model: 'User', timestamp: '2024-03-19 10:30:00', details: 'Created user #123' },
    { id: 2, user: 'editor1', action: 'UPDATE', model: 'Product', timestamp: '2024-03-19 10:25:00', details: 'Updated product #456' },
    { id: 3, user: 'admin', action: 'DELETE', model: 'Order', timestamp: '2024-03-19 10:20:00', details: 'Deleted order #789' },
    { id: 4, user: 'viewer', action: 'READ', model: 'Customer', timestamp: '2024-03-19 10:15:00', details: 'Viewed customer list' },
  ];

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Audit Logs</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by User
            </label>
            <input
              type="text"
              value={filterUser}
              onChange={(e) => setFilterUser(e.target.value)}
              placeholder="Username"
              className="input"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by Action
            </label>
            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="input"
            >
              <option value="all">All Actions</option>
              <option value="CREATE">Create</option>
              <option value="READ">Read</option>
              <option value="UPDATE">Update</option>
              <option value="DELETE">Delete</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by Date
            </label>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="input"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Model</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Timestamp</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Details</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 text-sm text-gray-900">{log.user}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 text-xs font-medium rounded ${
                      log.action === 'CREATE' ? 'bg-green-100 text-green-800' :
                      log.action === 'UPDATE' ? 'bg-blue-100 text-blue-800' :
                      log.action === 'DELETE' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">{log.model}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{log.timestamp}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex justify-between items-center">
          <p className="text-sm text-gray-600">Showing 4 of 1,234 logs</p>
          <div className="flex gap-2">
            <button className="btn-secondary">Previous</button>
            <button className="btn-secondary">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Reusable Toggle Setting Component
function ToggleSetting({ label, description, checked, onChange }: any) {
  return (
    <div className="flex items-start justify-between">
      <div className="flex-1">
        <p className="text-sm font-medium text-gray-900">{label}</p>
        <p className="text-xs text-gray-600 mt-1">{description}</p>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${
          checked ? 'bg-primary-600' : 'bg-gray-200'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}
