# NodeForge Admin - Architecture Document

## 🎯 Project Vision
Build a Django-like automatic admin framework for Node.js that provides:
- Auto model detection and CRUD generation
- Framework-agnostic design (Express initially)
- ORM-agnostic design (Sequelize initially)
- Role-based access control (RBAC)
- Audit logging
- Production-ready security

## 🏗️ System Architecture

```
┌─────────────────────────────────────┐
│     User Application (Express)      │
│     with Sequelize Models           │
└──────────────┬──────────────────────┘
               │
               │ Admin.init()
               │ Admin.register(Model)
               ▼
┌─────────────────────────────────────┐
│      NodeForge Admin Core           │
│  ┌───────────────────────────────┐  │
│  │   Model Registry              │  │
│  │   Metadata Normalizer         │  │
│  │   CRUD Factory                │  │
│  │   Route Generator             │  │
│  │   Permission Engine           │  │
│  └───────────────────────────────┘  │
└──────────────┬──────────────────────┘
               │
        ┌──────┴──────┐
        ▼             ▼
┌──────────────┐ ┌──────────────┐
│ ORM Adapter  │ │   Framework  │
│   Layer      │ │   Adapter    │
│              │ │   Layer      │
│ - Sequelize  │ │ - Express    │
│ - Prisma*    │ │ - Fastify*   │
│ - TypeORM*   │ │ - NestJS*    │
└──────────────┘ └──────────────┘
     │                  │
     ▼                  ▼
┌──────────┐      ┌──────────┐
│ Database │      │  Server  │
└──────────┘      └──────────┘

* Future support
```

## 📁 Enhanced Folder Structure

```
nodeforge-admin/
├── src/
│   ├── core/
│   │   ├── AdminCore.js              # Main entry point
│   │   ├── ModelRegistry.js          # Stores registered models
│   │   ├── ModelConfigManager.js     # ⭐ NEW: Per-model config management
│   │   ├── MetadataExtractor.js      # Extracts model metadata
│   │   ├── MetadataNormalizer.js     # Normalizes to unified format
│   │   ├── CRUDFactory.js            # Generates CRUD controllers
│   │   ├── RouteGenerator.js         # Generates routes dynamically
│   │   ├── HookManager.js            # ⭐ NEW: Lifecycle hooks system
│   │   ├── PluginManager.js          # ⭐ NEW: Plugin system
│   │   └── types.js                  # Core type definitions
│   │
│   ├── adapters/
│   │   ├── orm/
│   │   │   ├── BaseORMAdapter.js     # Base adapter interface
│   │   │   ├── SequelizeAdapter.js   # Sequelize implementation
│   │   │   └── SoftDeleteDetector.js # ⭐ NEW: Soft delete detection
│   │   │
│   │   └── framework/
│   │       ├── BaseFrameworkAdapter.js
│   │       └── ExpressAdapter.js     # Express implementation
│   │
│   ├── auth/
│   │   ├── AuthController.js         # Login/logout handlers
│   │   ├── AuthMiddleware.js         # Session verification
│   │   ├── PasswordHasher.js         # bcrypt wrapper
│   │   └── SessionManager.js         # Session handling
│   │
│   ├── permissions/
│   │   ├── PermissionEngine.js       # RBAC logic (enhanced)
│   │   ├── PermissionMiddleware.js   # Route protection
│   │   ├── RoleManager.js            # Role definitions
│   │   ├── PermissionChecker.js      # Permission verification
│   │   ├── PolicyEngine.js           # ⭐ NEW: Object-level permissions
│   │   └── RecordAccessControl.js    # ⭐ NEW: Record-level access
│   │
│   ├── audit/
│   │   ├── AuditLogger.js            # Audit log creation
│   │   ├── AuditModel.js             # Audit log schema
│   │   └── AuditMiddleware.js        # Auto-logging middleware
│   │
│   ├── actions/
│   │   ├── ActionEngine.js           # ⭐ NEW: Bulk actions engine
│   │   ├── BulkActionHandler.js      # ⭐ NEW: Bulk operation handler
│   │   └── ActionRegistry.js         # ⭐ NEW: Custom action registry
│   │
│   ├── ui/
│   │   ├── views/
│   │   │   ├── layout.ejs            # Base layout
│   │   │   ├── login.ejs             # Login page
│   │   │   ├── dashboard.ejs         # Dashboard
│   │   │   ├── list.ejs              # List view (with bulk actions)
│   │   │   ├── form.ejs              # Create/Edit form
│   │   │   └── detail.ejs            # Detail view
│   │   │
│   │   ├── FormRenderer.js           # Dynamic form generation
│   │   ├── TableRenderer.js          # Dynamic table generation
│   │   ├── WidgetRegistry.js         # ⭐ NEW: Custom widget system
│   │   ├── FieldCustomizer.js        # ⭐ NEW: Field-level customization
│   │   └── UIHelpers.js              # UI utility functions
│   │
│   ├── dashboard/
│   │   ├── DashboardController.js    # Dashboard logic
│   │   └── StatsCollector.js         # Collect model statistics
│   │
│   ├── plugins/
│   │   ├── exportCSV.js              # ⭐ NEW: CSV export plugin
│   │   ├── importCSV.js              # ⭐ NEW: CSV import plugin
│   │   └── advancedFilters.js        # ⭐ NEW: Advanced filters plugin
│   │
│   ├── cli/
│   │   ├── commands/
│   │   │   ├── init.js               # ⭐ NEW: Initialize project
│   │   │   ├── generate.js           # ⭐ NEW: Generate resources
│   │   │   └── migrate.js            # ⭐ NEW: Run migrations
│   │   ├── templates/                # ⭐ NEW: Project templates
│   │   └── index.js                  # ⭐ NEW: CLI entry point
│   │
│   └── utils/
│       ├── QueryBuilder.js           # Build queries with filters (enhanced)
│       ├── RelationQueryBuilder.js   # ⭐ NEW: Complex relation queries
│       ├── Paginator.js              # Pagination logic
│       ├── Validator.js              # Input validation
│       ├── EdgeCaseHandler.js        # ⭐ NEW: Handle metadata edge cases
│       └── ErrorHandler.js           # Error handling
│
├── examples/
│   ├── basic-example/                # Basic implementation
│   ├── advanced-example/             # ⭐ NEW: With hooks & plugins
│   └── enterprise-example/           # ⭐ NEW: Full enterprise setup
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/                          # ⭐ NEW: End-to-end tests
│
├── docs/
│   ├── API.md                        # ⭐ NEW: API documentation
│   ├── HOOKS.md                      # ⭐ NEW: Hook system guide
│   ├── PLUGINS.md                    # ⭐ NEW: Plugin development
│   └── DEPLOYMENT.md                 # ⭐ NEW: Deployment guide
│
├── package.json
├── README.md
├── ARCHITECTURE.md                   # This file
└── index.js                          # Main export
```

## 🔌 Core Interfaces

### 1. ORM Adapter Interface
```javascript
class BaseORMAdapter {
  getModels()           // Returns all models
  getModelName(model)   // Returns model name
  getFields(model)      // Returns field metadata
  getRelations(model)   // Returns relationships
  create(model, data)   // Create record
  findAll(model, opts)  // Find records with options
  findById(model, id)   // Find by ID
  update(model, id, data) // Update record
  delete(model, id)     // Delete record
  hasSoftDelete(model)  // ⭐ NEW: Check if model has soft delete
  restore(model, id)    // ⭐ NEW: Restore soft-deleted record
}
```

### 2. Framework Adapter Interface
```javascript
class BaseFrameworkAdapter {
  registerRoute(method, path, middleware, handler)
  useMiddleware(path, middleware)
  serveStatic(path, directory)
  setViewEngine(engine, directory)
}
```

### 3. Hook System Interface
```javascript
class HookManager {
  // Register hooks for a model
  registerHooks(modelName, hooks)
  
  // Execute hook with context
  async executeHook(hookName, modelName, context)
  
  // Hook types:
  // - beforeCreate(data, context)
  // - afterCreate(record, context)
  // - beforeUpdate(id, data, context)
  // - afterUpdate(record, context)
  // - beforeDelete(id, context)
  // - afterDelete(id, context)
  // - beforeValidate(data, context)
  // - afterValidate(data, context)
}
```

### 4. Model Configuration Interface
```javascript
Admin.register(User, {
  // Display configuration
  listDisplay: ["id", "email", "role", "createdAt"],
  searchFields: ["email", "name"],
  readonlyFields: ["createdAt", "updatedAt"],
  hiddenFields: ["password", "passwordHash"],
  excludeFields: ["deletedAt"],
  
  // Sorting
  defaultSort: { field: "createdAt", order: "desc" },
  
  // Field customization
  fields: {
    role: {
      widget: "radio",
      options: ["admin", "editor", "viewer"],
      label: "User Role",
      helpText: "Select user access level"
    },
    bio: {
      widget: "textarea",
      rows: 5
    },
    avatar: {
      widget: "image",
      uploadPath: "/uploads/avatars"
    }
  },
  
  // Lifecycle hooks
  hooks: {
    beforeCreate: async (data, context) => {
      // Hash password before saving
      data.password = await hashPassword(data.password);
      return data;
    },
    afterCreate: async (record, context) => {
      // Send welcome email
      await sendWelcomeEmail(record.email);
    },
    beforeUpdate: async (id, data, context) => {
      // Validate business rules
      if (data.role === 'admin' && !context.user.isSuperAdmin) {
        throw new Error('Only super admins can create admin users');
      }
      return data;
    },
    beforeDelete: async (id, context) => {
      // Prevent deletion of last admin
      const adminCount = await User.count({ where: { role: 'admin' } });
      if (adminCount === 1) {
        throw new Error('Cannot delete the last admin user');
      }
    }
  },
  
  // Permissions (object-level)
  permissions: {
    canView: (user, record) => true,
    canCreate: (user) => user.role === 'admin',
    canUpdate: (user, record) => {
      // Users can edit their own profile, admins can edit anyone
      return user.id === record.id || user.role === 'admin';
    },
    canDelete: (user, record) => {
      // Only admins can delete, but not themselves
      return user.role === 'admin' && user.id !== record.id;
    }
  },
  
  // Bulk actions
  bulkActions: [
    {
      name: 'activate',
      label: 'Activate Selected',
      icon: 'check',
      handler: async (ids, context) => {
        await User.update({ active: true }, { where: { id: ids } });
      },
      permission: (user) => user.role === 'admin'
    },
    {
      name: 'deactivate',
      label: 'Deactivate Selected',
      icon: 'ban',
      handler: async (ids, context) => {
        await User.update({ active: false }, { where: { id: ids } });
      }
    }
  ]
});
```

### 5. Plugin Interface
```javascript
class BasePlugin {
  constructor(options) {
    this.name = 'plugin-name';
    this.version = '1.0.0';
    this.options = options;
  }
  
  // Called when plugin is registered
  install(admin) {
    // Register routes
    admin.registerRoute('GET', '/export', this.exportHandler);
    
    // Register hooks
    admin.registerGlobalHook('afterCreate', this.logCreation);
    
    // Register widgets
    admin.registerWidget('custom-widget', CustomWidget);
    
    // Register bulk actions
    admin.registerBulkAction('export-selected', this.exportSelected);
  }
  
  // Called when admin is initialized
  async initialize(admin) {
    // Setup plugin resources
  }
  
  // Called on admin shutdown
  async destroy() {
    // Cleanup
  }
}

// Usage
const exportPlugin = new ExportCSVPlugin({ delimiter: ',' });
Admin.use(exportPlugin);
```

### 3. Normalized Metadata Format
```javascript
{
  modelName: "User",
  tableName: "users",
  fields: [
    {
      name: "id",
      type: "INTEGER",
      primaryKey: true,
      autoIncrement: true,
      allowNull: false
    },
    {
      name: "email",
      type: "STRING",
      unique: true,
      allowNull: false,
      validate: { isEmail: true }
    },
    {
      name: "role",
      type: "ENUM",
      values: ["admin", "user"],
      defaultValue: "user"
    }
  ],
  relations: [
    {
      type: "hasMany",
      target: "Post",
      foreignKey: "userId"
    }
  ]
}
```

## 🔄 Initialization Flow

```javascript
// 1. User initializes admin
const Admin = require('nodeforge-admin');

Admin.init({
  app: expressApp,
  orm: sequelize,
  basePath: '/admin',
  auth: {
    secret: 'your-secret-key',
    sessionName: 'admin-session'
  }
});

// 2. User registers models
Admin.register(User);
Admin.register(Product);
Admin.register(Order);

// 3. Internal flow:
// - AdminCore receives init config
// - Creates ORM adapter (SequelizeAdapter)
// - Creates Framework adapter (ExpressAdapter)
// - Sets up auth routes
// - Sets up session middleware

// 4. When model is registered:
// - ModelRegistry stores model
// - MetadataExtractor reads model structure
// - MetadataNormalizer converts to unified format
// - CRUDFactory creates controllers
// - RouteGenerator creates routes
// - PermissionMiddleware protects routes
```

## 🔐 Security Architecture

### Authentication Flow
```
1. User visits /admin
2. AuthMiddleware checks session
3. If no session → redirect to /admin/login
4. User submits credentials
5. AuthController verifies password
6. Creates session
7. Redirects to /admin/dashboard
```

### Permission Check Flow
```
1. User requests /admin/users/create
2. AuthMiddleware verifies session
3. PermissionMiddleware checks:
   - User role
   - Model permissions
   - Action permissions
4. If allowed → proceed
5. If denied → 403 Forbidden
```

## 📊 Data Flow

### List View
```
Request: GET /admin/users?page=1&sort=email&search=john

1. RouteGenerator → ListController
2. QueryBuilder builds query:
   - Pagination (page 1, limit 20)
   - Sorting (ORDER BY email)
   - Search (WHERE email LIKE '%john%')
3. ORMAdapter.findAll(User, options)
4. TableRenderer generates HTML
5. Response with rendered page
```

### Create/Update
```
Request: POST /admin/users
Body: { email: "test@example.com", role: "admin" }

1. RouteGenerator → CreateController
2. Validator validates input
3. PermissionChecker verifies create permission
4. ORMAdapter.create(User, data)
5. AuditLogger logs action
6. Redirect to list view
```

## 🎨 UI Generation Strategy

### Dynamic Form Generation
```javascript
// Field type → Input type mapping
const fieldTypeMap = {
  STRING: 'text',
  INTEGER: 'number',
  BOOLEAN: 'checkbox',
  DATE: 'date',
  ENUM: 'select',
  TEXT: 'textarea'
};

// For each field in model:
// 1. Get field metadata
// 2. Map to input type
// 3. Generate HTML input
// 4. Add validation attributes
// 5. Render in form
```

## 🔍 Query Features

### Pagination
- Default: 20 items per page
- Query param: `?page=2`
- Shows: Previous/Next buttons

### Sorting
- Query param: `?sort=email&order=asc`
- Click column header to sort
- Toggle asc/desc

### Search
- Query param: `?search=john`
- Searches across searchable fields
- Uses LIKE operator

### Filtering
- Query param: `?filter[role]=admin`
- Multiple filters supported
- Exact match by default

## 📝 Audit Log Schema

```javascript
{
  id: INTEGER,
  userId: INTEGER,        // Who performed action
  modelName: STRING,      // Which model
  recordId: INTEGER,      // Which record
  action: ENUM,           // create, update, delete
  oldData: JSON,          // Before state
  newData: JSON,          // After state
  timestamp: DATE
}
```

## 🚀 MVP Feature Checklist

### Phase 1 - Core (Week 1-2)
- [x] Project structure
- [ ] AdminCore initialization
- [ ] ModelRegistry
- [ ] SequelizeAdapter
- [ ] ExpressAdapter
- [ ] MetadataExtractor
- [ ] MetadataNormalizer

### Phase 2 - CRUD (Week 2-3)
- [ ] CRUDFactory
- [ ] RouteGenerator
- [ ] List controller
- [ ] Create controller
- [ ] Update controller
- [ ] Delete controller
- [ ] Basic UI templates

### Phase 3 - Auth & Permissions (Week 3-4)
- [ ] AuthController
- [ ] AuthMiddleware
- [ ] PasswordHasher
- [ ] SessionManager
- [ ] PermissionEngine
- [ ] PermissionMiddleware
- [ ] RoleManager

### Phase 4 - Features (Week 4-5)
- [ ] Pagination
- [ ] Sorting
- [ ] Search
- [ ] Filtering
- [ ] Dashboard
- [ ] Audit logging

### Phase 5 - Polish (Week 5-6)
- [ ] Error handling
- [ ] Validation
- [ ] UI improvements
- [ ] Documentation
- [ ] Example project
- [ ] Tests

## 🎯 Success Metrics

1. **Developer Experience**
   - Register model in 1 line
   - Admin appears automatically
   - Zero configuration for basic use

2. **Performance**
   - Page load < 200ms
   - Query execution < 100ms
   - Support 10,000+ records

3. **Security**
   - All routes protected
   - CSRF protection
   - XSS prevention
   - SQL injection prevention

4. **Maintainability**
   - Clean code architecture
   - Modular design
   - Easy to extend
   - Well documented

## 📚 Next Steps

1. Create package.json and dependencies
2. Implement core classes
3. Build Sequelize adapter
4. Build Express adapter
5. Create basic UI templates
6. Implement authentication
7. Add CRUD functionality
8. Add permissions
9. Add audit logging
10. Create example project
