import { Link } from 'react-router-dom';
import {
  BookOpenIcon,
  ShieldCheckIcon,
  CommandLineIcon,
  PuzzlePieceIcon,
  CodeBracketIcon,
  CubeIcon,
  ArrowRightIcon,
} from '@heroicons/react/24/outline';

export function Docs() {
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center mb-4">
            <div className="bg-primary-100 rounded-lg p-3">
              <BookOpenIcon className="h-8 w-8 text-primary-600" />
            </div>
            <div className="ml-4">
              <h1 className="text-3xl font-bold text-gray-900">Documentation</h1>
              <p className="text-gray-600 mt-1">Complete guides and references for NodeForge Admin</p>
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
          <DocCard
            icon={<CubeIcon className="h-6 w-6" />}
            title="Getting Started"
            description="Learn the basics and set up your first admin panel"
            links={[
              { label: 'Quick Start', href: 'https://github.com/yourusername/nodeforge-admin#quick-start' },
              { label: 'Installation', href: 'https://github.com/yourusername/nodeforge-admin#installation' },
              { label: 'Configuration', href: 'https://github.com/yourusername/nodeforge-admin#configuration' },
            ]}
            color="blue"
          />

          <DocCard
            icon={<ShieldCheckIcon className="h-6 w-6" />}
            title="Authentication"
            description="JWT-based auth, roles, and permissions"
            links={[
              { label: 'Authentication Guide', href: 'https://github.com/yourusername/nodeforge-admin/blob/main/AUTHENTICATION.md' },
              { label: 'Role-Based Permissions', href: 'https://github.com/yourusername/nodeforge-admin/blob/main/AUTHENTICATION.md#role-based-permissions-system' },
              { label: 'Security Best Practices', href: 'https://github.com/yourusername/nodeforge-admin/blob/main/AUTHENTICATION.md#security-best-practices' },
            ]}
            color="purple"
          />

          <DocCard
            icon={<CommandLineIcon className="h-6 w-6" />}
            title="CLI Commands"
            description="Manage admin users from the command line"
            links={[
              { label: 'CLI Reference', href: 'https://github.com/yourusername/nodeforge-admin/blob/main/CLI_REFERENCE.md' },
              { label: 'Create Admin', href: 'https://github.com/yourusername/nodeforge-admin/blob/main/CLI_REFERENCE.md#create-admin' },
              { label: 'List Admins', href: 'https://github.com/yourusername/nodeforge-admin/blob/main/CLI_REFERENCE.md#list-admins' },
            ]}
            color="green"
          />

          <DocCard
            icon={<PuzzlePieceIcon className="h-6 w-6" />}
            title="Plugin System"
            description="Extend functionality with custom plugins"
            links={[
              { label: 'Plugin Guide', href: 'https://github.com/yourusername/nodeforge-admin/blob/main/PLUGIN_SYSTEM.md' },
              { label: 'Creating Plugins', href: 'https://github.com/yourusername/nodeforge-admin/blob/main/PLUGIN_SYSTEM.md#creating-a-plugin' },
              { label: 'Plugin Examples', href: 'https://github.com/yourusername/nodeforge-admin/blob/main/PLUGIN_SYSTEM.md#plugin-examples' },
            ]}
            color="indigo"
          />

          <DocCard
            icon={<CodeBracketIcon className="h-6 w-6" />}
            title="API Reference"
            description="Complete REST API documentation"
            links={[
              { label: 'API Overview', href: 'https://github.com/yourusername/nodeforge-admin/blob/main/API_REFERENCE.md' },
              { label: 'CRUD Operations', href: 'https://github.com/yourusername/nodeforge-admin/blob/main/API_REFERENCE.md#crud-operations' },
              { label: 'Filtering & Search', href: 'https://github.com/yourusername/nodeforge-admin/blob/main/API_REFERENCE.md#filtering' },
            ]}
            color="orange"
          />

          <DocCard
            icon={<BookOpenIcon className="h-6 w-6" />}
            title="Advanced Topics"
            description="Hooks, transactions, and performance"
            links={[
              { label: 'Lifecycle Hooks', href: 'https://github.com/yourusername/nodeforge-admin/blob/main/HOOK_API.md' },
              { label: 'Transactions', href: 'https://github.com/yourusername/nodeforge-admin/blob/main/TRANSACTIONS.md' },
              { label: 'Performance Guards', href: 'https://github.com/yourusername/nodeforge-admin/blob/main/PERFORMANCE_GUARDS.md' },
            ]}
            color="pink"
          />
        </div>

        {/* Local Documentation Files */}
        <div className="card mb-10">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Local Documentation Files</h2>
          <p className="text-sm text-gray-600 mb-4">
            These documentation files are available in your NodeForge Admin installation:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <LocalDocLink file="README.md" description="Main documentation and overview" />
            <LocalDocLink file="AUTHENTICATION.md" description="Authentication and permissions guide" />
            <LocalDocLink file="CLI_REFERENCE.md" description="CLI commands reference" />
            <LocalDocLink file="PLUGIN_SYSTEM.md" description="Plugin development guide" />
            <LocalDocLink file="API_REFERENCE.md" description="Complete API documentation" />
            <LocalDocLink file="HOOK_API.md" description="Lifecycle hooks reference" />
            <LocalDocLink file="CONFIGURATION_GUIDE.md" description="Configuration options" />
            <LocalDocLink file="TROUBLESHOOTING.md" description="Common issues and solutions" />
          </div>
        </div>

        {/* API Endpoints */}
        <div className="card mb-10">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Live API Endpoints</h2>
          <p className="text-sm text-gray-600 mb-4">
            Test these endpoints directly from your running server:
          </p>
          <div className="space-y-2">
            <APIEndpoint
              method="GET"
              url="http://localhost:3000/api/admin/schema"
              description="View all model schemas"
            />
            <APIEndpoint
              method="GET"
              url="http://localhost:3000/api/admin/health"
              description="Check server health status"
            />
            <APIEndpoint
              method="GET"
              url="http://localhost:3000/"
              description="Server information and endpoints"
            />
          </div>
        </div>

        {/* Back to Dashboard */}
        <div className="text-center">
          <Link to="/" className="btn-primary inline-flex items-center">
            <ArrowRightIcon className="h-5 w-5 mr-2 rotate-180" />
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

interface DocCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  links: Array<{ label: string; href: string }>;
  color: 'blue' | 'purple' | 'green' | 'indigo' | 'orange' | 'pink';
}

function DocCard({ icon, title, description, links, color }: DocCardProps) {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600',
    purple: 'bg-purple-100 text-purple-600',
    green: 'bg-green-100 text-green-600',
    indigo: 'bg-indigo-100 text-indigo-600',
    orange: 'bg-orange-100 text-orange-600',
    pink: 'bg-pink-100 text-pink-600',
  };

  return (
    <div className="card">
      <div className={`${colorClasses[color]} rounded-lg p-2 inline-block mb-3`}>
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-sm text-gray-600 mb-4">{description}</p>
      <ul className="space-y-2">
        {links.map((link, index) => (
          <li key={index}>
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-primary-600 hover:text-primary-800 flex items-center"
            >
              <ArrowRightIcon className="h-4 w-4 mr-1" />
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface LocalDocLinkProps {
  file: string;
  description: string;
}

function LocalDocLink({ file, description }: LocalDocLinkProps) {
  return (
    <div className="flex items-start p-3 bg-gray-50 rounded-lg">
      <BookOpenIcon className="h-5 w-5 text-gray-400 mr-3 flex-shrink-0 mt-0.5" />
      <div>
        <div className="text-sm font-semibold text-gray-900 font-mono">{file}</div>
        <div className="text-xs text-gray-600">{description}</div>
      </div>
    </div>
  );
}

interface APIEndpointProps {
  method: string;
  url: string;
  description: string;
}

function APIEndpoint({ method, url, description }: APIEndpointProps) {
  return (
    <div className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
      <span className="text-xs font-semibold px-2 py-1 rounded bg-green-100 text-green-600 mr-3">
        {method}
      </span>
      <div className="flex-1">
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-mono text-primary-600 hover:text-primary-800"
        >
          {url}
        </a>
        <div className="text-xs text-gray-600">{description}</div>
      </div>
    </div>
  );
}
