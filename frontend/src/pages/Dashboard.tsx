import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSchema } from '../hooks/useSchema';
import {
  CubeIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  ArrowsUpDownIcon,
  DocumentDuplicateIcon,
  BoltIcon,
  ShieldCheckIcon,
  CodeBracketIcon,
  CommandLineIcon,
  CheckCircleIcon,
  RocketLaunchIcon,
  LinkIcon,
  BeakerIcon,
  BookOpenIcon,
  UserGroupIcon,
  LockClosedIcon,
  KeyIcon,
  ClipboardDocumentListIcon,
  PuzzlePieceIcon,
} from '@heroicons/react/24/outline';

export function Dashboard() {
  const { user } = useAuth();
  const { data: schema } = useSchema();
  const modelCount = schema ? Object.keys(schema).length : 0;
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <div className="flex justify-center mb-4">
              <div className="bg-primary-100 rounded-2xl p-4">
                <RocketLaunchIcon className="h-12 w-12 text-primary-600" />
              </div>
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-3">
              NodeForge Admin
            </h1>
            <p className="text-lg text-gray-600 mb-2 max-w-2xl mx-auto">
              Django-like Admin Panel for Node.js
            </p>
            <p className="text-sm text-gray-500 mb-8">
              Logged in as <span className="font-semibold">{user?.username}</span> ({user?.role})
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <div className="bg-gray-50 rounded-lg px-6 py-3 border border-gray-200">
                <div className="text-2xl font-bold text-gray-900">{modelCount}</div>
                <div className="text-sm text-gray-600">Models</div>
              </div>
              <div className="bg-gray-50 rounded-lg px-6 py-3 border border-gray-200">
                <div className="text-2xl font-bold text-gray-900">REST API</div>
                <div className="text-sm text-gray-600">Auto-Generated</div>
              </div>
              <div className="bg-gray-50 rounded-lg px-6 py-3 border border-gray-200">
                <div className="text-2xl font-bold text-gray-900">Zero</div>
                <div className="text-sm text-gray-600">Config Required</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Quick Actions */}
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Quick Start</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              to={schema && Object.keys(schema).length > 0 ? `/models/${Object.keys(schema)[0]}` : '/models'}
              className="card-hover group"
            >
              <div className="flex items-center">
                <div className="bg-primary-100 rounded-lg p-3">
                  <CubeIcon className="h-6 w-6 text-primary-600" />
                </div>
                <div className="ml-4">
                  <h3 className="text-base font-semibold text-gray-900">
                    Browse Models
                  </h3>
                  <p className="text-sm text-gray-600">
                    {modelCount} models available
                  </p>
                </div>
              </div>
            </Link>

            <Link
              to="/schema"
              className="card-hover group"
            >
              <div className="flex items-center">
                <div className="bg-green-100 rounded-lg p-3">
                  <CodeBracketIcon className="h-6 w-6 text-green-600" />
                </div>
                <div className="ml-4">
                  <h3 className="text-base font-semibold text-gray-900">
                    API Schema
                  </h3>
                  <p className="text-sm text-gray-600">
                    View model schemas
                  </p>
                </div>
              </div>
            </Link>

            <Link
              to="/docs"
              className="card-hover group"
            >
              <div className="flex items-center">
                <div className="bg-blue-100 rounded-lg p-3">
                  <BookOpenIcon className="h-6 w-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <h3 className="text-base font-semibold text-gray-900">
                    Documentation
                  </h3>
                  <p className="text-sm text-gray-600">
                    Complete guides
                  </p>
                </div>
              </div>
            </Link>

            {isSuperAdmin && (
              <Link
                to="/admin-users"
                className="card-hover group"
              >
                <div className="flex items-center">
                  <div className="bg-purple-100 rounded-lg p-3">
                    <UserGroupIcon className="h-6 w-6 text-purple-600" />
                  </div>
                  <div className="ml-4">
                    <h3 className="text-base font-semibold text-gray-900">
                      Admin Users
                    </h3>
                    <p className="text-sm text-gray-600">
                      Manage admin users
                    </p>
                  </div>
                </div>
              </Link>
            )}
          </div>
        </div>

        {/* Authentication & Security */}
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Authentication & Security</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="card">
              <div className="flex items-center mb-3">
                <div className="bg-blue-100 rounded-lg p-2">
                  <LockClosedIcon className="h-5 w-5 text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">Automatic Authentication</h3>
              </div>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                  <span><strong>JWT-based auth</strong> - Secure token authentication</span>
                </li>
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                  <span><strong>Auto route protection</strong> - All admin routes secured</span>
                </li>
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                  <span><strong>Password hashing</strong> - Bcrypt with salt rounds</span>
                </li>
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                  <span><strong>Session management</strong> - Token expiration & refresh</span>
                </li>
              </ul>
            </div>

            <div className="card">
              <div className="flex items-center mb-3">
                <div className="bg-purple-100 rounded-lg p-2">
                  <ShieldCheckIcon className="h-5 w-5 text-purple-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">Role-Based Permissions</h3>
              </div>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                  <span><strong>SUPER_ADMIN</strong> - Full system access + user management</span>
                </li>
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                  <span><strong>ADMIN</strong> - Full data access (no user management)</span>
                </li>
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                  <span><strong>EDITOR</strong> - View, create, update (no delete)</span>
                </li>
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                  <span><strong>VIEWER</strong> - Read-only access to all data</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* CLI Commands */}
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">CLI Commands</h2>
          <div className="card">
            <div className="flex items-center mb-4">
              <div className="bg-green-100 rounded-lg p-2">
                <CommandLineIcon className="h-5 w-5 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 ml-3">Admin User Management</h3>
            </div>
            <div className="space-y-3">
              <CLICommand
                command="npx nodeforge-admin create-admin"
                description="Create a new admin user (interactive or with flags)"
                example="npx nodeforge-admin create-admin --username john --email john@example.com --role ADMIN"
              />
              <CLICommand
                command="npx nodeforge-admin list-admins"
                description="List all admin users in a formatted table"
                example="npx nodeforge-admin list-admins"
              />
              <CLICommand
                command="npx nodeforge-admin change-password [username]"
                description="Change password for an admin user"
                example="npx nodeforge-admin change-password john"
              />
            </div>
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Tip:</strong> Add these to your package.json scripts for quick access:
                <code className="block mt-2 text-xs bg-white p-2 rounded font-mono">
                  "admin:create": "nodeforge-admin create-admin"
                </code>
              </p>
            </div>
          </div>
        </div>

        {/* Core Features */}
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Core Features</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <FeatureCard
              icon={<CheckCircleIcon className="h-5 w-5" />}
              title="Automatic CRUD"
              description="Full Create, Read, Update, Delete operations auto-generated from models"
              color="green"
            />
            <FeatureCard
              icon={<MagnifyingGlassIcon className="h-5 w-5" />}
              title="Advanced Search"
              description="Full-text search across multiple fields with intelligent matching"
              color="blue"
            />
            <FeatureCard
              icon={<FunnelIcon className="h-5 w-5" />}
              title="Powerful Filtering"
              description="Filter with operators: equals, gt, lt, contains, in, between"
              color="purple"
            />
            <FeatureCard
              icon={<ArrowsUpDownIcon className="h-5 w-5" />}
              title="Smart Sorting"
              description="Sort by any field with multi-column support"
              color="indigo"
            />
            <FeatureCard
              icon={<LinkIcon className="h-5 w-5" />}
              title="Relationships"
              description="BelongsTo, HasMany, BelongsToMany with eager loading"
              color="pink"
            />
            <FeatureCard
              icon={<DocumentDuplicateIcon className="h-5 w-5" />}
              title="Bulk Operations"
              description="Update or delete multiple records with transactions"
              color="orange"
            />
          </div>
        </div>

        {/* Backend Features */}
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Backend Power</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="card">
              <div className="flex items-center mb-3">
                <div className="bg-purple-100 rounded-lg p-2">
                  <BeakerIcon className="h-5 w-5 text-purple-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">Lifecycle Hooks</h3>
              </div>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                  <span><strong>beforeCreate/afterCreate</strong> - Validate, transform, notify</span>
                </li>
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                  <span><strong>beforeUpdate/afterUpdate</strong> - Business rules, cache sync</span>
                </li>
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                  <span><strong>beforeDelete/afterDelete</strong> - Prevent deletion, cleanup</span>
                </li>
              </ul>
            </div>

            <div className="card">
              <div className="flex items-center mb-3">
                <div className="bg-orange-100 rounded-lg p-2">
                  <BoltIcon className="h-5 w-5 text-orange-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">Performance</h3>
              </div>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                  <span><strong>Smart pagination</strong> - Efficient large datasets</span>
                </li>
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                  <span><strong>Query optimization</strong> - Automatic optimization</span>
                </li>
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                  <span><strong>Performance guards</strong> - Built-in limits</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Plugin System */}
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Plugin System</h2>
          <div className="card">
            <div className="flex items-center mb-4">
              <div className="bg-indigo-100 rounded-lg p-2">
                <PuzzlePieceIcon className="h-5 w-5 text-indigo-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 ml-3">Extend with Custom Plugins</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-2">Plugin Features</h4>
                <ul className="space-y-1 text-sm text-gray-600">
                  <li className="flex items-start">
                    <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                    <span>Event-based architecture</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                    <span>API version compatibility checks</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                    <span>Security validation</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                    <span>Lifecycle management</span>
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-2">Example Plugins</h4>
                <ul className="space-y-1 text-sm text-gray-600">
                  <li className="flex items-start">
                    <CheckCircleIcon className="h-4 w-4 mr-2 text-blue-500 flex-shrink-0 mt-0.5" />
                    <span>Email notifications</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircleIcon className="h-4 w-4 mr-2 text-blue-500 flex-shrink-0 mt-0.5" />
                    <span>Audit trail logging</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircleIcon className="h-4 w-4 mr-2 text-blue-500 flex-shrink-0 mt-0.5" />
                    <span>Data validation</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircleIcon className="h-4 w-4 mr-2 text-blue-500 flex-shrink-0 mt-0.5" />
                    <span>Custom routes</span>
                  </li>
                </ul>
              </div>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-700 font-mono">
                await admin.use(new MyPlugin());<br />
                await admin.initializePlugins();
              </p>
            </div>
          </div>
        </div>

        {/* Enterprise Features */}
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Enterprise Features</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <EnterpriseCard
              icon={<ClipboardDocumentListIcon className="h-5 w-5" />}
              title="Audit Logging"
              description="Track all changes with timestamps and user info"
            />
            <EnterpriseCard
              icon={<PuzzlePieceIcon className="h-5 w-5" />}
              title="Plugin System"
              description="Extend functionality with custom plugins"
            />
            <EnterpriseCard
              icon={<BoltIcon className="h-5 w-5" />}
              title="Rate Limiting"
              description="Protect your API from abuse"
            />
            <EnterpriseCard
              icon={<KeyIcon className="h-5 w-5" />}
              title="Transactions"
              description="ACID-compliant operations"
            />
          </div>
        </div>

        {/* API Reference */}
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">REST API Endpoints</h2>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Method
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Endpoint
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Description
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  <EndpointRow method="POST" endpoint="/api/admin/auth/login" description="Login with username and password" />
                  <EndpointRow method="GET" endpoint="/api/admin/auth/me" description="Get current user info (protected)" />
                  <EndpointRow method="POST" endpoint="/api/admin/auth/change-password" description="Change password (protected)" />
                  <EndpointRow method="GET" endpoint="/api/admin/schema" description="Get all model schemas" />
                  <EndpointRow method="GET" endpoint="/api/admin/health" description="Health check endpoint" />
                  <EndpointRow method="GET" endpoint="/api/admin/:model" description="List records with pagination, search, filter" />
                  <EndpointRow method="GET" endpoint="/api/admin/:model/:id" description="Get single record with relations" />
                  <EndpointRow method="POST" endpoint="/api/admin/:model" description="Create new record" />
                  <EndpointRow method="PUT" endpoint="/api/admin/:model/:id" description="Update record" />
                  <EndpointRow method="DELETE" endpoint="/api/admin/:model/:id" description="Delete record" />
                  <EndpointRow method="POST" endpoint="/api/admin/:model/bulk-update" description="Update multiple records" />
                  <EndpointRow method="POST" endpoint="/api/admin/:model/bulk-delete" description="Delete multiple records" />
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* UI Customization Guide */}
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">🎨 UI Customization</h2>
          <div className="card bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200">
            <div className="flex items-center mb-4">
              <div className="bg-purple-100 rounded-lg p-2">
                <CodeBracketIcon className="h-6 w-6 text-purple-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 ml-3">Easily Customize Your Admin Panel</h3>
            </div>
            <p className="text-gray-700 mb-6">
              NodeForge Admin UI is built with React + TypeScript + TailwindCSS. The backend and frontend are <strong>separate packages</strong>, 
              so you can customize the UI without touching the backend!
            </p>

            {/* Safe Customization Areas */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
              <div className="bg-white rounded-lg p-4 border border-green-200">
                <div className="flex items-center mb-2">
                  <CheckCircleIcon className="h-5 w-5 text-green-600 mr-2" />
                  <h4 className="font-semibold text-gray-900">100% Safe</h4>
                </div>
                <ul className="space-y-1 text-sm text-gray-600">
                  <li>• Colors & themes</li>
                  <li>• Logo & branding</li>
                  <li>• Dashboard page</li>
                  <li>• Header & Sidebar</li>
                  <li>• Add new pages</li>
                  <li>• Custom components</li>
                </ul>
              </div>

              <div className="bg-white rounded-lg p-4 border border-yellow-200">
                <div className="flex items-center mb-2">
                  <span className="text-yellow-600 mr-2">⚠️</span>
                  <h4 className="font-semibold text-gray-900">Be Careful</h4>
                </div>
                <ul className="space-y-1 text-sm text-gray-600">
                  <li>• API client methods</li>
                  <li>• CRUD pages</li>
                  <li>• Context providers</li>
                  <li>• Type definitions</li>
                  <li>• Authentication flow</li>
                </ul>
              </div>

              <div className="bg-white rounded-lg p-4 border border-red-200">
                <div className="flex items-center mb-2">
                  <span className="text-red-600 mr-2">❌</span>
                  <h4 className="font-semibold text-gray-900">Avoid</h4>
                </div>
                <ul className="space-y-1 text-sm text-gray-600">
                  <li>• Breaking API contract</li>
                  <li>• Changing model names</li>
                  <li>• Removing required fields</li>
                  <li>• Modifying core files</li>
                </ul>
              </div>
            </div>

            {/* Quick Customization Examples */}
            <div className="bg-white rounded-lg p-4 mb-4">
              <h4 className="font-semibold text-gray-900 mb-3">Quick Customization Examples</h4>
              <div className="space-y-3">
                <div className="border-l-4 border-blue-500 pl-3">
                  <p className="text-sm font-semibold text-gray-900">Change Brand Color</p>
                  <code className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-700 block mt-1">
                    src/styles/index.css → --primary-600: #your-color
                  </code>
                </div>
                <div className="border-l-4 border-green-500 pl-3">
                  <p className="text-sm font-semibold text-gray-900">Add Company Logo</p>
                  <code className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-700 block mt-1">
                    src/components/Layout/Sidebar.tsx → &lt;img src="/logo.png" /&gt;
                  </code>
                </div>
                <div className="border-l-4 border-purple-500 pl-3">
                  <p className="text-sm font-semibold text-gray-900">Custom Dashboard</p>
                  <code className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-700 block mt-1">
                    src/pages/Dashboard.tsx → Replace with your custom widgets
                  </code>
                </div>
                <div className="border-l-4 border-orange-500 pl-3">
                  <p className="text-sm font-semibold text-gray-900">Add New Page</p>
                  <code className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-700 block mt-1">
                    src/pages/Reports.tsx → Create new page + add route
                  </code>
                </div>
              </div>
            </div>

            {/* File Structure */}
            <div className="bg-white rounded-lg p-4 mb-4">
              <h4 className="font-semibold text-gray-900 mb-3">📁 Key Files to Customize</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="font-mono text-xs text-gray-700 mb-1">src/styles/index.css</p>
                  <p className="text-xs text-gray-600">Colors, fonts, custom styles</p>
                </div>
                <div>
                  <p className="font-mono text-xs text-gray-700 mb-1">tailwind.config.js</p>
                  <p className="text-xs text-gray-600">Theme configuration</p>
                </div>
                <div>
                  <p className="font-mono text-xs text-gray-700 mb-1">src/pages/Dashboard.tsx</p>
                  <p className="text-xs text-gray-600">Main dashboard page</p>
                </div>
                <div>
                  <p className="font-mono text-xs text-gray-700 mb-1">src/components/Layout/</p>
                  <p className="text-xs text-gray-600">Header, Sidebar, Footer</p>
                </div>
              </div>
            </div>

            {/* Development Workflow */}
            <div className="bg-white rounded-lg p-4 mb-4">
              <h4 className="font-semibold text-gray-900 mb-3">🚀 Development Workflow</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-start">
                  <span className="bg-blue-100 text-blue-600 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold mr-2 flex-shrink-0">1</span>
                  <div>
                    <p className="font-semibold text-gray-900">Start Backend</p>
                    <code className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-700">cd nodeforge-test-project && node server.js</code>
                  </div>
                </div>
                <div className="flex items-start">
                  <span className="bg-blue-100 text-blue-600 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold mr-2 flex-shrink-0">2</span>
                  <div>
                    <p className="font-semibold text-gray-900">Start Frontend (Dev Mode)</p>
                    <code className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-700">cd nodeforge-admin-ui && npm run dev</code>
                  </div>
                </div>
                <div className="flex items-start">
                  <span className="bg-blue-100 text-blue-600 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold mr-2 flex-shrink-0">3</span>
                  <div>
                    <p className="font-semibold text-gray-900">Make Changes</p>
                    <p className="text-xs text-gray-600">Edit files in src/ - Vite hot-reloads automatically</p>
                  </div>
                </div>
                <div className="flex items-start">
                  <span className="bg-blue-100 text-blue-600 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold mr-2 flex-shrink-0">4</span>
                  <div>
                    <p className="font-semibold text-gray-900">Build for Production</p>
                    <code className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-700">npm run build</code>
                  </div>
                </div>
              </div>
            </div>

            {/* Golden Rules */}
            <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-300 rounded-lg p-4">
              <h4 className="font-semibold text-gray-900 mb-2 flex items-center">
                <span className="text-2xl mr-2">⭐</span>
                Golden Rules for Conflict-Free Customization
              </h4>
              <ul className="space-y-1 text-sm text-gray-700">
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 text-green-600 mr-2 flex-shrink-0 mt-0.5" />
                  <span><strong>Create NEW files</strong> instead of modifying existing ones</span>
                </li>
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 text-green-600 mr-2 flex-shrink-0 mt-0.5" />
                  <span><strong>Maintain API contract</strong> - Keep response formats consistent</span>
                </li>
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 text-green-600 mr-2 flex-shrink-0 mt-0.5" />
                  <span><strong>Test locally</strong> before deploying to production</span>
                </li>
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 text-green-600 mr-2 flex-shrink-0 mt-0.5" />
                  <span><strong>Use version control</strong> (git) to track changes</span>
                </li>
                <li className="flex items-start">
                  <CheckCircleIcon className="h-4 w-4 text-green-600 mr-2 flex-shrink-0 mt-0.5" />
                  <span><strong>Check browser console</strong> for errors after changes</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Documentation Links */}
        <div className="bg-primary-50 border border-primary-200 rounded-lg p-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Ready to Build?</h2>
          <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
            Explore the complete documentation and start managing your data
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to={schema && Object.keys(schema).length > 0 ? `/models/${Object.keys(schema)[0]}` : '/models'}
              className="btn-primary"
            >
              Browse Models
            </Link>
            <Link
              to="/docs"
              className="btn-secondary"
            >
              View Documentation
            </Link>
            <Link
              to="/schema"
              className="btn-secondary"
            >
              View Schema
            </Link>
            <a
              href="http://localhost:3000/api/admin/health"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
            >
              Health Check
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

interface CLICommandProps {
  command: string;
  description: string;
  example: string;
}

function CLICommand({ command, description, example }: CLICommandProps) {
  return (
    <div className="border-l-4 border-green-500 pl-4 py-2">
      <div className="font-mono text-sm font-semibold text-gray-900 mb-1">
        {command}
      </div>
      <p className="text-sm text-gray-600 mb-2">{description}</p>
      <code className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-700 block">
        {example}
      </code>
    </div>
  );
}

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: 'green' | 'blue' | 'purple' | 'indigo' | 'pink' | 'orange';
}

function FeatureCard({ icon, title, description, color }: FeatureCardProps) {
  const colorClasses = {
    green: 'bg-green-100 text-green-600',
    blue: 'bg-blue-100 text-blue-600',
    purple: 'bg-purple-100 text-purple-600',
    indigo: 'bg-indigo-100 text-indigo-600',
    pink: 'bg-pink-100 text-pink-600',
    orange: 'bg-orange-100 text-orange-600',
  };

  return (
    <div className="card">
      <div className={`${colorClasses[color]} rounded-lg p-2 inline-block mb-3`}>
        {icon}
      </div>
      <h3 className="text-base font-semibold text-gray-900 mb-1">
        {title}
      </h3>
      <p className="text-sm text-gray-600">
        {description}
      </p>
    </div>
  );
}

interface EnterpriseCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
}

function EnterpriseCard({ icon, title, description }: EnterpriseCardProps) {
  return (
    <div className="card text-center">
      <div className="bg-gray-100 rounded-lg p-2 inline-block mb-2">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-gray-900 mb-1">
        {title}
      </h3>
      <p className="text-xs text-gray-600">
        {description}
      </p>
    </div>
  );
}

interface EndpointRowProps {
  method: string;
  endpoint: string;
  description: string;
}

function EndpointRow({ method, endpoint, description }: EndpointRowProps) {
  const methodColors: Record<string, string> = {
    GET: 'text-green-600 bg-green-50',
    POST: 'text-blue-600 bg-blue-50',
    PUT: 'text-yellow-600 bg-yellow-50',
    DELETE: 'text-red-600 bg-red-50',
  };

  return (
    <tr className="hover:bg-gray-50">
      <td className="px-4 py-3 whitespace-nowrap">
        <span className={`text-xs font-semibold px-2 py-1 rounded ${methodColors[method]}`}>
          {method}
        </span>
      </td>
      <td className="px-4 py-3 text-sm font-mono text-gray-900">{endpoint}</td>
      <td className="px-4 py-3 text-sm text-gray-600">{description}</td>
    </tr>
  );
}
