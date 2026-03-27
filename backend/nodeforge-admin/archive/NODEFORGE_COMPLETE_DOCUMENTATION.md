# NodeForge Admin - Complete Documentation

## 🚀 What is NodeForge Admin?

NodeForge Admin is a **production-ready**, **Django-like** automatic admin panel generator for Node.js applications. It provides a complete admin interface with **zero configuration** while offering extensive customization options for advanced use cases.

### ✨ Key Features

- **🔥 Zero Configuration**: Works out of the box with any Sequelize project
- **⚡ Production Ready**: Built-in validation, error handling, and monitoring
- **🎯 TypeScript First**: Full TypeScript support with intelligent type inference
- **🔧 Highly Customizable**: Hooks, plugins, custom fields, and actions
- **📊 Enterprise Features**: Audit logging, rate limiting, bulk operations
- **🛡️ Secure by Default**: Built-in authentication and permission system
- **📱 Modern UI**: React-based responsive admin interface
- **🔍 Advanced Querying**: Filtering, sorting, pagination, and search
- **📈 Performance Optimized**: Efficient queries and caching

---

## 🆕 Latest Updates (v1.1.0) - Robustness Improvements

### What's New in v1.1.0

We've made NodeForge Admin **production-ready** with comprehensive robustness improvements:

#### ✅ Configuration Validation
- **Early Error Detection**: Catches configuration errors at startup
- **Detailed Error Messages**: Clear, actionable error messages with suggestions
- **Schema Validation**: Validates all configurations against JSON schemas

#### ✅ Data Normalization Layer
- **Sequelize Compatibility**: Perfect compatibility with sequelize-typescript
- **Consistent Data Structures**: Always returns objects (never arrays)
- **Automatic Serialization**: Handles Sequelize instances automatically

#### ✅ Enhanced Error Handling
- **Contextual Errors**: Detailed error context with model, operation, and query info
- **Helpful Suggestions**: Each error includes suggestions for resolution
- **Debug Information**: Optional debug info for development

#### ✅ Health Check Endpoint
- **System Monitoring**: `/api/admin/health` endpoint for system status
- **Database Status**: Real-time database connection monitoring
- **Model Registry**: Shows registered models and configuration status

#### ✅ Debug Logging Support
- **Namespaced Logging**: Use `DEBUG=nodeforge:* npm start` for detailed logs
- **Granular Control**: Enable specific modules (adapter, query, api, etc.)
- **Production Safe**: Disabled by default, no performance impact

#### ✅ Comprehensive Documentation
- **Step-by-Step Guides**: Complete integration guides for every scenario
- **Troubleshooting**: Comprehensive troubleshooting documentation
- **Best Practices**: Performance optimization and security guidelines

### Migration from v1.0.x

**Good News**: All improvements are **100% backward compatible**!

```bash
# Update to latest version
npm update nodeforge-admin nodeforge-admin-ui

# That's it! No code changes needed
```

---

## 🚀 Quick Start (15 Minutes)

### Prerequisites

- Node.js 14+ 
- Existing Sequelize or sequelize-typescript project
- PostgreSQL, MySQL, or SQLite database

### Step 1: Install NodeForge Admin

```bash
npm install nodeforge-admin
```

### Step 2: Basic Setup

```javascript
// src/admin/config.js
const { AdminCore, SequelizeAdapter } = require('nodeforge-admin');
const { sequelize } = require('../models'); // Your Sequelize instance

const admin = new AdminCore({
  basePath: '/admin',
  auth: { enabled: false },      // Disable auth for quick start
  permissions: { enabled: false } // Disable permissions for quick start
});

admin.init(new SequelizeAdapter(sequelize));

module.exports = admin;
```

### Step 3: Mount Router

```javascript
// src/index.js
const express = require('express');
const admin = require('./admin/config');

const app = express();

// Mount admin routes
const adminRouter = admin.createExpressRouter(express);
app.use('/api/admin', adminRouter);

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
  console.log('Admin API: http://localhost:3000/api/admin/schema');
});
```

### Step 4: Verify Setup

```bash
# Check system health
curl http://localhost:3000/api/admin/health

# View available models
curl http://localhost:3000/api/admin/schema

# List records from a model
curl http://localhost:3000/api/admin/users
```

### Step 5: Add Admin UI (Optional)

```bash
npm install nodeforge-admin-ui
```

```javascript
// Serve admin UI
app.use('/admin', express.static('node_modules/nodeforge-admin-ui/dist'));
```

Visit `http://localhost:3000/admin` to access the admin interface.

---

## 🏗️ Architecture Overview

NodeForge Admin follows a **modular, plugin-based architecture** designed for scalability and maintainability.

### Core Components

```
┌─────────────────────────────────────────────────────────────┐
│                        AdminCore                            │
│  ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐│
│  │  Configuration  │ │   Validation    │ │   Model Registry││
│  │    Manager      │ │     Layer       │ │                 ││
│  └─────────────────┘ └─────────────────┘ └─────────────────┘│
└─────────────────────────────────────────────────────────────┘
                                │
                ┌───────────────┼───────────────┐
                │               │               │
        ┌───────▼──────┐ ┌──────▼──────┐ ┌─────▼──────┐
        │   ORM        │ │    API      │ │   Plugin   │
        │   Adapter    │ │   Layer     │ │   System   │
        │              │ │             │ │            │
        │ ┌──────────┐ │ │ ┌─────────┐ │ │ ┌────────┐ │
        │ │Sequelize │ │ │ │Express  │ │ │ │ Hooks  │ │
        │ │TypeORM   │ │ │ │FastAPI  │ │ │ │ Auth   │ │
        │ │Prisma    │ │ │ │GraphQL  │ │ │ │ Audit  │ │
        │ └──────────┘ │ │ └─────────┘ │ │ └────────┘ │
        └──────────────┘ └─────────────┘ └────────────┘
```

### Request Flow

```
HTTP Request → Express Router → Request Parser → Permission Check
     ↓
Operation Pipeline → ORM Adapter → Database Query
     ↓
Data Normalizer → Response Formatter → HTTP Response
```

---

## 🔧 Configuration Guide

### Basic Configuration

```javascript
const admin = new AdminCore({
  // Basic settings
  basePath: '/admin',
  title: 'My Admin Panel',
  
  // Authentication
  auth: {
    enabled: true,
    secret: process.env.JWT_SECRET,
    expiresIn: '24h'
  },
  
  // Permissions
  permissions: {
    enabled: true,
    defaultRole: 'viewer'
  },
  
  // Performance
  pagination: {
    defaultLimit: 25,
    maxLimit: 100
  },
  
  // Rate limiting
  rateLimit: {
    enabled: true,
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // requests per window
  }
});
```

### Model Configuration

```javascript
// Configure specific models
admin.configureModel('User', {
  // Display options
  listDisplay: ['id', 'name', 'email', 'createdAt'],
  searchFields: ['name', 'email'],
  filterFields: ['isActive', 'role'],
  
  // Field customization
  fields: {
    password: { widget: 'password', exclude: ['list'] },
    email: { widget: 'email', required: true },
    avatar: { widget: 'image' }
  },
  
  // Permissions
  permissions: {
    create: ['admin'],
    update: ['admin', 'manager'],
    delete: ['admin'],
    view: ['admin', 'manager', 'viewer']
  },
  
  // Custom actions
  actions: {
    sendWelcomeEmail: {
      label: 'Send Welcome Email',
      handler: async (records) => {
        // Custom action logic
      }
    }
  }
});
```

### Advanced Configuration

```javascript
const admin = new AdminCore({
  // Database connection pooling
  database: {
    pool: {
      max: 20,
      min: 5,
      acquire: 30000,
      idle: 10000
    }
  },
  
  // Caching
  cache: {
    enabled: true,
    ttl: 300, // 5 minutes
    store: 'redis',
    redis: {
      host: 'localhost',
      port: 6379
    }
  },
  
  // File uploads
  uploads: {
    enabled: true,
    destination: './uploads',
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: ['image/jpeg', 'image/png', 'application/pdf']
  },
  
  // Audit logging
  audit: {
    enabled: true,
    events: ['create', 'update', 'delete'],
    storage: 'database' // or 'file'
  }
});
```

---

## 🔌 ORM Adapters

NodeForge Admin supports multiple ORMs through a unified adapter interface.

### Sequelize Adapter

```javascript
const { SequelizeAdapter } = require('nodeforge-admin');

// Basic usage
const adapter = new SequelizeAdapter(sequelize);

// With options
const adapter = new SequelizeAdapter(sequelize, {
  // Include soft-deleted records
  paranoid: false,
  
  // Default includes
  defaultIncludes: ['profile', 'roles'],
  
  // Custom field mappings
  fieldMappings: {
    'User.fullName': {
      get: (instance) => `${instance.firstName} ${instance.lastName}`
    }
  }
});

admin.init(adapter);
```

### TypeORM Adapter (Coming Soon)

```javascript
const { TypeORMAdapter } = require('nodeforge-admin');

const adapter = new TypeORMAdapter(dataSource);
admin.init(adapter);
```

### Prisma Adapter (Coming Soon)

```javascript
const { PrismaAdapter } = require('nodeforge-admin');

const adapter = new PrismaAdapter(prisma);
admin.init(adapter);
```

---

## 🎣 Hooks & Lifecycle

NodeForge Admin provides a comprehensive hook system for customizing behavior at every stage of the request lifecycle.

### Available Hooks

```javascript
admin.hooks.register('beforeCreate', 'User', async (data, context) => {
  // Hash password before creating user
  if (data.password) {
    data.password = await bcrypt.hash(data.password, 10);
  }
  return data;
});

admin.hooks.register('afterUpdate', 'User', async (instance, context) => {
  // Send notification after user update
  await notificationService.send(instance.email, 'Profile Updated');
});

admin.hooks.register('beforeDelete', '*', async (instance, context) => {
  // Log all deletions
  console.log(`Deleting ${context.model}: ${instance.id}`);
});
```

### Hook Types

- **beforeCreate**: Before creating a record
- **afterCreate**: After creating a record
- **beforeUpdate**: Before updating a record
- **afterUpdate**: After updating a record
- **beforeDelete**: Before deleting a record
- **afterDelete**: After deleting a record
- **beforeQuery**: Before executing a query
- **afterQuery**: After executing a query

### Context Object

```javascript
{
  model: 'User',           // Model name
  operation: 'create',     // Operation type
  user: { id: 1, ... },   // Current user (if authenticated)
  request: req,            // Express request object
  admin: adminInstance     // Admin instance
}
```

---

## 🔐 Authentication & Permissions

### Built-in Authentication

```javascript
const admin = new AdminCore({
  auth: {
    enabled: true,
    secret: process.env.JWT_SECRET,
    expiresIn: '24h',
    
    // Custom user model
    userModel: 'AdminUser',
    usernameField: 'email',
    passwordField: 'password',
    
    // Password hashing
    hashPassword: async (password) => {
      return await bcrypt.hash(password, 10);
    },
    
    // Password verification
    verifyPassword: async (password, hash) => {
      return await bcrypt.compare(password, hash);
    }
  }
});
```

### Permission System

```javascript
const admin = new AdminCore({
  permissions: {
    enabled: true,
    
    // Role-based permissions
    roles: {
      admin: ['*'],
      manager: ['User:read', 'User:update', 'Product:*'],
      viewer: ['*:read']
    },
    
    // Custom permission checker
    checkPermission: async (user, action, model) => {
      // Custom permission logic
      return user.role === 'admin' || user.permissions.includes(`${model}:${action}`);
    }
  }
});
```

### Custom Authentication

```javascript
admin.auth.setProvider({
  authenticate: async (username, password) => {
    // Custom authentication logic
    const user = await User.findOne({ where: { email: username } });
    if (user && await bcrypt.compare(password, user.password)) {
      return user;
    }
    return null;
  },
  
  getUser: async (token) => {
    // Get user from token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return await User.findByPk(decoded.id);
  }
});
```

---

## 📊 Advanced Features

### Bulk Operations

```javascript
// Built-in bulk actions
admin.configureModel('User', {
  bulkActions: {
    activate: {
      label: 'Activate Users',
      handler: async (records) => {
        await User.update({ isActive: true }, {
          where: { id: records.map(r => r.id) }
        });
      }
    },
    
    export: {
      label: 'Export to CSV',
      handler: async (records) => {
        const csv = records.map(r => `${r.id},${r.name},${r.email}`).join('\n');
        return { type: 'download', filename: 'users.csv', content: csv };
      }
    }
  }
});
```

### Custom Fields & Widgets

```javascript
// Register custom widget
admin.widgets.register('color', {
  render: (value, field) => `<input type="color" value="${value}" />`,
  parse: (value) => value
});

// Use custom widget
admin.configureModel('Product', {
  fields: {
    color: { widget: 'color' },
    description: { widget: 'richtext' },
    tags: { widget: 'multiselect', options: ['new', 'featured', 'sale'] }
  }
});
```

### Audit Logging

```javascript
const admin = new AdminCore({
  audit: {
    enabled: true,
    events: ['create', 'update', 'delete'],
    
    // Custom audit handler
    handler: async (event, model, data, user) => {
      await AuditLog.create({
        event,
        model,
        data: JSON.stringify(data),
        userId: user?.id,
        timestamp: new Date()
      });
    }
  }
});
```

### Rate Limiting

```javascript
const admin = new AdminCore({
  rateLimit: {
    enabled: true,
    
    // Global rate limit
    global: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100 // requests per window
    },
    
    // Per-endpoint rate limits
    endpoints: {
      'POST /api/admin/*': {
        windowMs: 60 * 1000, // 1 minute
        max: 10 // requests per minute
      }
    }
  }
});
```

---

## 🔍 Monitoring & Debugging

### Health Check Endpoint

```bash
# Check system health
curl http://localhost:3000/api/admin/health
```

Response:
```json
{
  "status": "ok",
  "version": "1.1.0",
  "adapter": "SequelizeAdapter",
  "models": 15,
  "database": {
    "connected": true,
    "type": "postgres"
  },
  "config": {
    "basePath": "/api/admin",
    "authEnabled": true,
    "permissionsEnabled": true
  },
  "issues": []
}
```

### Debug Logging

```bash
# Enable all debug logs
DEBUG=nodeforge:* npm start

# Enable specific modules
DEBUG=nodeforge:adapter,nodeforge:query npm start

# Available namespaces
DEBUG=nodeforge:adapter     # ORM adapter operations
DEBUG=nodeforge:query       # Database queries
DEBUG=nodeforge:api         # API requests/responses
DEBUG=nodeforge:core        # Core operations
DEBUG=nodeforge:validation  # Validation operations
DEBUG=nodeforge:hooks       # Hook execution
DEBUG=nodeforge:permissions # Permission checks
DEBUG=nodeforge:bulk        # Bulk operations
```

### Performance Monitoring

```javascript
const admin = new AdminCore({
  performance: {
    enabled: true,
    
    // Log slow queries
    slowQueryThreshold: 1000, // ms
    
    // Memory monitoring
    memoryWarningThreshold: 100 * 1024 * 1024, // 100MB
    
    // Custom performance handler
    handler: (metrics) => {
      console.log('Performance metrics:', metrics);
    }
  }
});
```

---

## 🛠️ CLI Commands

NodeForge Admin includes a powerful CLI for code generation and project management.

### Installation

```bash
npm install -g nodeforge-admin
# or use npx
npx nodeforge --help
```

### Generate Model

```bash
# Generate a new model with admin configuration
nodeforge generate model User name:string email:string:unique isActive:boolean

# Generated files:
# - models/User.js (Sequelize model)
# - admin/configs/user.config.js (Admin configuration)
# - seeds/user.seed.js (Sample data)
```

### Generate Resource

```bash
# Generate complete CRUD resource
nodeforge generate resource Product name:string price:decimal category:belongsTo

# Generated files:
# - models/Product.js
# - admin/configs/product.config.js
# - controllers/ProductController.js
# - routes/productRoutes.js
# - seeds/product.seed.js
```

### Generate Hook

```bash
# Generate custom hook
nodeforge generate hook auditLog --events=create,update,delete

# Generated file:
# - hooks/auditLog.js
```

### Project Commands

```bash
# Initialize new NodeForge project
nodeforge init my-admin-project

# Add NodeForge to existing project
nodeforge setup

# Generate admin configuration for existing models
nodeforge scan-models

# Run health check
nodeforge health-check

# Generate API documentation
nodeforge docs
```

---

## 🧪 Testing

### Unit Testing

```javascript
const { AdminCore, SequelizeAdapter } = require('nodeforge-admin');
const { sequelize, User } = require('../models');

describe('NodeForge Admin', () => {
  let admin;
  
  beforeEach(async () => {
    admin = new AdminCore({ basePath: '/admin' });
    admin.init(new SequelizeAdapter(sequelize));
    await sequelize.sync({ force: true });
  });
  
  test('should create user', async () => {
    const userData = { name: 'John Doe', email: 'john@example.com' };
    const user = await admin.create('User', userData);
    
    expect(user.name).toBe('John Doe');
    expect(user.email).toBe('john@example.com');
  });
  
  test('should validate required fields', async () => {
    await expect(admin.create('User', {})).rejects.toThrow('Validation error');
  });
});
```

### Integration Testing

```javascript
const request = require('supertest');
const app = require('../app');

describe('Admin API', () => {
  test('GET /api/admin/health', async () => {
    const response = await request(app)
      .get('/api/admin/health')
      .expect(200);
      
    expect(response.body.status).toBe('ok');
    expect(response.body.models).toBeGreaterThan(0);
  });
  
  test('GET /api/admin/users', async () => {
    const response = await request(app)
      .get('/api/admin/users')
      .expect(200);
      
    expect(response.body.data).toBeInstanceOf(Array);
    expect(response.body.meta).toHaveProperty('total');
  });
});
```

---

## 🚀 Deployment

### Production Configuration

```javascript
const admin = new AdminCore({
  // Security
  auth: { enabled: true },
  permissions: { enabled: true },
  rateLimit: { enabled: true },
  
  // Performance
  cache: { enabled: true },
  pagination: { defaultLimit: 25, maxLimit: 100 },
  
  // Monitoring
  audit: { enabled: true },
  performance: { enabled: true },
  
  // Error handling
  errorReporting: {
    enabled: true,
    service: 'sentry',
    dsn: process.env.SENTRY_DSN
  }
});
```

### Docker Deployment

```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000
CMD ["npm", "start"]
```

### Environment Variables

```bash
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/mydb

# Authentication
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=24h

# Redis (for caching)
REDIS_URL=redis://localhost:6379

# File uploads
UPLOAD_PATH=/app/uploads
MAX_FILE_SIZE=10485760

# Monitoring
SENTRY_DSN=https://your-sentry-dsn
DEBUG=nodeforge:*
```

---

## 🔧 Troubleshooting

### Common Issues

#### "Model not found" Error
```javascript
// Ensure model is properly registered
console.log('Registered models:', admin.getModels());

// Check model name case sensitivity
admin.configureModel('User', { /* config */ }); // Correct
admin.configureModel('user', { /* config */ }); // Wrong
```

#### "fields is not iterable" Error
```javascript
// Update to NodeForge Admin v1.1.0+
npm update nodeforge-admin

// Or manually normalize fields
const { DataNormalizer } = require('nodeforge-admin');
const fields = DataNormalizer.normalizeFields(rawFields);
```

#### Database Connection Issues
```javascript
// Test database connection
try {
  await sequelize.authenticate();
  console.log('Database connected successfully');
} catch (error) {
  console.error('Database connection failed:', error);
}

// Check health endpoint
curl http://localhost:3000/api/admin/health
```

#### Permission Denied Errors
```javascript
// Disable permissions for testing
const admin = new AdminCore({
  permissions: { enabled: false }
});

// Or check user permissions
console.log('User permissions:', user.permissions);
```

### Debug Mode

```bash
# Enable debug logging
DEBUG=nodeforge:* npm start

# Check specific modules
DEBUG=nodeforge:adapter npm start  # ORM operations
DEBUG=nodeforge:query npm start    # Database queries
DEBUG=nodeforge:api npm start      # API requests
```

### Performance Issues

```javascript
// Enable performance monitoring
const admin = new AdminCore({
  performance: {
    enabled: true,
    slowQueryThreshold: 1000,
    handler: (metrics) => console.log(metrics)
  }
});

// Check query performance
DEBUG=nodeforge:query npm start
```

---

## 📚 API Reference

### AdminCore Class

```javascript
class AdminCore {
  constructor(config)
  init(adapter)
  configureModel(modelName, config)
  
  // CRUD operations
  async create(model, data, options)
  async findAll(model, options)
  async findById(model, id, options)
  async update(model, id, data, options)
  async delete(model, id, options)
  
  // Utility methods
  getModels()
  getModelConfig(modelName)
  createExpressRouter(express)
}
```

### Configuration Options

```typescript
interface AdminConfig {
  basePath?: string;
  title?: string;
  auth?: AuthConfig;
  permissions?: PermissionConfig;
  pagination?: PaginationConfig;
  rateLimit?: RateLimitConfig;
  cache?: CacheConfig;
  audit?: AuditConfig;
  uploads?: UploadConfig;
  performance?: PerformanceConfig;
}
```

### Model Configuration

```typescript
interface ModelConfig {
  listDisplay?: string[];
  searchFields?: string[];
  filterFields?: string[];
  orderBy?: string;
  fields?: Record<string, FieldConfig>;
  permissions?: PermissionConfig;
  actions?: Record<string, ActionConfig>;
  bulkActions?: Record<string, BulkActionConfig>;
  hooks?: HookConfig;
}
```

---

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](./CONTRIBUTING.md) for details.

### Development Setup

```bash
# Clone repository
git clone https://github.com/yourusername/nodeforge-admin.git
cd nodeforge-admin

# Install dependencies
npm install

# Run tests
npm test

# Start development server
npm run dev
```

### Submitting Changes

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes
4. Add tests for your changes
5. Run tests: `npm test`
6. Commit your changes: `git commit -m 'Add amazing feature'`
7. Push to the branch: `git push origin feature/amazing-feature`
8. Open a Pull Request

---

## 📄 License

NodeForge Admin is [MIT licensed](./LICENSE).

---

## 🆘 Support

- **Documentation**: [Complete Documentation](./COMPLETE_DOCUMENTATION.md)
- **Troubleshooting**: [Troubleshooting Guide](./TROUBLESHOOTING.md)
- **Integration**: [Integration Guide](./INTEGRATION_SEQUELIZE_TYPESCRIPT.md)
- **API Reference**: [API Reference](./API_REFERENCE.md)
- **Examples**: [Examples Directory](./examples/)

### Community

- **GitHub Issues**: [Report bugs and request features](https://github.com/yourusername/nodeforge-admin/issues)
- **Discussions**: [Community discussions](https://github.com/yourusername/nodeforge-admin/discussions)
- **Discord**: [Join our Discord server](https://discord.gg/nodeforge)

---

## 🗺️ Roadmap

### v1.2.0 (Next Release)
- [ ] TypeORM adapter
- [ ] GraphQL API support
- [ ] Advanced filtering UI
- [ ] Real-time updates with WebSockets

### v1.3.0
- [ ] Prisma adapter
- [ ] Multi-tenancy support
- [ ] Advanced analytics dashboard
- [ ] Plugin marketplace

### v2.0.0
- [ ] Microservices support
- [ ] Advanced workflow engine
- [ ] AI-powered insights
- [ ] Cloud-native features

---

**Made with ❤️ by the NodeForge Team**

*NodeForge Admin - The Django Admin for Node.js*