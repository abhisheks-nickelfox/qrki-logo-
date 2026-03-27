# NodeForge Admin - Detailed Architecture Documentation

## Overview

NodeForge Admin is a comprehensive admin panel framework built for Node.js applications with Sequelize ORM integration. This document provides detailed technical documentation for in-house development, debugging, and future feature planning.

## Core Architecture

### 1. Layered Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    API Layer (Express)                      │
├─────────────────────────────────────────────────────────────┤
│                  Controller Layer                           │
├─────────────────────────────────────────────────────────────┤
│                    Core Layer                               │
├─────────────────────────────────────────────────────────────┤
│                  Service Layer                              │
├─────────────────────────────────────────────────────────────┤
│                 Adapter Layer (ORM)                         │
├─────────────────────────────────────────────────────────────┤
│                  Database Layer                             │
└─────────────────────────────────────────────────────────────┘
```

### 2. Component Structure

#### Core Components
- **AdminCore**: Main orchestrator and entry point
- **ServiceContainer**: Dependency injection container
- **ModelRegistry**: Model registration and management
- **EventBus**: Event-driven communication
- **OperationPipeline**: Request processing pipeline

#### API Components
- **ExpressAdapter**: Express.js integration
- **RouteBuilder**: Dynamic route generation
- **RequestParser**: Request parsing and validation
- **ResponseFormatter**: Response standardization

#### Data Components
- **SequelizeAdapter**: Sequelize ORM integration
- **QueryBuilder**: Dynamic query construction
- **FilterParser**: Filter processing
- **RelationResolver**: Relationship handling

#### Security Components
- **AuthController**: Authentication management
- **PermissionEngine**: Authorization system
- **AuditLogger**: Activity tracking
- **RateLimiter**: Request rate limiting

## Initialization Flow

### 1. Bootstrap Process

```javascript
// 1. Create AdminCore instance
const admin = new AdminCore(config);

// 2. Register models
admin.registerModel(UserModel, userConfig);

// 3. Initialize services
await admin.initialize();

// 4. Mount routes
app.use('/admin', admin.getRouter());
```

### 2. Service Initialization Order

1. **Configuration Validation** (`ConfigValidator`)
2. **Service Container Setup** (`ServiceContainer`)
3. **Model Registration** (`ModelRegistry`)
4. **Adapter Initialization** (`SequelizeAdapter`)
5. **Hook System Setup** (`HookManager`)
6. **Plugin Loading** (`PluginManager`)
7. **Route Generation** (`RouteBuilder`)
8. **Middleware Setup** (`ExpressAdapter`)

## Request Processing Pipeline

### 1. Request Flow

```
Request → Middleware → Authentication → Authorization → 
Controller → Service → Adapter → Database → Response
```

### 2. Pipeline Stages

#### Stage 1: Middleware Processing
- **Rate Limiting**: Request throttling
- **CORS Handling**: Cross-origin requests
- **Body Parsing**: Request body processing
- **Error Handling**: Global error catching

#### Stage 2: Authentication & Authorization
- **Token Validation**: JWT/session validation
- **User Resolution**: User context establishment
- **Permission Checking**: Access control verification

#### Stage 3: Request Processing
- **Route Matching**: Dynamic route resolution
- **Parameter Extraction**: URL/query parameter parsing
- **Validation**: Input data validation
- **Hook Execution**: Pre-processing hooks

#### Stage 4: Business Logic
- **Controller Execution**: Business logic processing
- **Service Layer**: Data manipulation
- **Adapter Layer**: ORM operations
- **Database Operations**: SQL execution

#### Stage 5: Response Generation
- **Data Formatting**: Response standardization
- **Hook Execution**: Post-processing hooks
- **Error Handling**: Error response formatting
- **Response Delivery**: HTTP response sending

## Configuration System

### 1. Configuration Hierarchy

```
Global Config → Model Config → Field Config → Widget Config
```

### 2. Configuration Validation

The `ConfigValidator` ensures all configurations are valid:

```javascript
// Required fields for model configuration
{
  model: SequelizeModel,        // Required: Sequelize model
  fields: {                     // Optional: Field configurations
    fieldName: {
      type: 'string',           // Field type
      required: true,           // Validation rule
      widget: 'text',           // UI widget
      permissions: ['read']     // Access permissions
    }
  },
  hooks: {                      // Optional: Lifecycle hooks
    beforeCreate: Function,
    afterUpdate: Function
  },
  permissions: {                // Optional: Model permissions
    create: ['admin'],
    read: ['user', 'admin'],
    update: ['admin'],
    delete: ['admin']
  }
}
```

## Field System

### 1. Field Types

- **String Fields**: Text, textarea, email, url
- **Number Fields**: Integer, float, currency
- **Date Fields**: Date, datetime, time
- **Boolean Fields**: Checkbox, toggle
- **Relation Fields**: Foreign key, many-to-many
- **File Fields**: Upload, image, document

### 2. Widget System

Each field type has corresponding widgets:

```javascript
// Widget registration
const widgetRegistry = new WidgetRegistry();
widgetRegistry.register('text', TextWidget);
widgetRegistry.register('select', SelectWidget);
widgetRegistry.register('date', DateWidget);
```

### 3. Field Customization

```javascript
// Field customizer allows runtime field modification
const customizer = new FieldCustomizer();
customizer.customize('User.email', {
  widget: 'email',
  validation: {
    required: true,
    format: 'email'
  }
});
```

## Query System

### 1. Query Builder

The `QueryBuilder` constructs dynamic Sequelize queries:

```javascript
const query = new QueryBuilder(UserModel)
  .filter({ status: 'active' })
  .search('john', ['name', 'email'])
  .sort('-createdAt')
  .paginate(1, 20)
  .include(['profile', 'roles'])
  .build();
```

### 2. Filter Processing

The `FilterParser` handles complex filtering:

```javascript
// URL: /users?filter[status]=active&filter[age][gte]=18
const filters = filterParser.parse(req.query.filter);
// Result: { status: 'active', age: { [Op.gte]: 18 } }
```

### 3. Relation Resolution

The `RelationResolver` manages model relationships:

```javascript
// Automatic relationship detection and inclusion
const resolver = new RelationResolver(UserModel);
const includes = resolver.resolveIncludes(['profile', 'roles.permissions']);
```

## Hook System

### 1. Lifecycle Hooks

Available hooks for each operation:

- **Create**: `beforeCreate`, `afterCreate`
- **Read**: `beforeRead`, `afterRead`
- **Update**: `beforeUpdate`, `afterUpdate`
- **Delete**: `beforeDelete`, `afterDelete`
- **Bulk**: `beforeBulk`, `afterBulk`

### 2. Hook Context

Each hook receives a context object:

```javascript
{
  operation: 'create',          // Operation type
  model: UserModel,             // Sequelize model
  data: { name: 'John' },       // Operation data
  user: currentUser,            // Current user
  request: req,                 // Express request
  response: res,                // Express response
  transaction: t                // Database transaction
}
```

### 3. Hook Registration

```javascript
// Global hooks
admin.addHook('beforeCreate', async (context) => {
  context.data.createdBy = context.user.id;
});

// Model-specific hooks
admin.registerModel(UserModel, {
  hooks: {
    beforeUpdate: async (context) => {
      context.data.updatedAt = new Date();
    }
  }
});
```

## Plugin System

### 1. Plugin Architecture

Plugins extend NodeForge functionality:

```javascript
class MyPlugin extends BasePlugin {
  getName() {
    return 'my-plugin';
  }

  async initialize(admin) {
    // Plugin initialization
    admin.addHook('beforeCreate', this.handleCreate.bind(this));
  }

  async handleCreate(context) {
    // Custom logic
  }
}
```

### 2. Plugin Manager

The `PluginManager` handles plugin lifecycle:

```javascript
const pluginManager = new PluginManager();
pluginManager.register(new MyPlugin());
await pluginManager.initializeAll(admin);
```

## Security System

### 1. Authentication

The `AuthController` manages user authentication:

```javascript
// JWT-based authentication
const authController = new AuthController({
  secret: 'jwt-secret',
  expiresIn: '24h',
  userModel: UserModel
});
```

### 2. Authorization

The `PermissionEngine` handles access control:

```javascript
// Permission checking
const hasPermission = await permissionEngine.check(
  user,           // User object
  'User',         // Model name
  'create',       // Operation
  { status: 'active' }  // Data context
);
```

### 3. Audit Logging

The `AuditLogger` tracks all operations:

```javascript
// Automatic audit logging
{
  userId: 123,
  action: 'create',
  model: 'User',
  recordId: 456,
  changes: { name: 'John Doe' },
  timestamp: '2024-01-01T00:00:00Z',
  ip: '192.168.1.1',
  userAgent: 'Mozilla/5.0...'
}
```

## Performance System

### 1. Performance Guards

The `PerformanceGuard` monitors operation performance:

```javascript
// Automatic performance monitoring
const guard = new PerformanceGuard({
  maxQueryTime: 5000,     // 5 seconds
  maxMemoryUsage: 100,    // 100MB
  alertThreshold: 1000    // 1 second
});
```

### 2. Rate Limiting

The `RateLimiter` prevents abuse:

```javascript
// Rate limiting configuration
const rateLimiter = new RateLimiter({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 100,                   // 100 requests per window
  message: 'Too many requests'
});
```

## Error Handling

### 1. Error Hierarchy

```
FrameworkError
├── ValidationError
├── PermissionError
├── QueryError
├── PluginError
├── TransactionError
└── PerformanceError
```

### 2. Error Context

Each error includes detailed context:

```javascript
{
  code: 'VALIDATION_FAILED',
  message: 'Validation failed',
  details: {
    field: 'email',
    value: 'invalid-email',
    rule: 'format'
  },
  stack: '...',
  timestamp: '2024-01-01T00:00:00Z',
  requestId: 'req-123'
}
```

## Validation System

### 1. Data Validation

The `DataNormalizer` handles input validation:

```javascript
// Field validation rules
{
  name: {
    type: 'string',
    required: true,
    minLength: 2,
    maxLength: 50
  },
  email: {
    type: 'string',
    required: true,
    format: 'email',
    unique: true
  },
  age: {
    type: 'integer',
    min: 0,
    max: 120
  }
}
```

### 2. Configuration Validation

The `ConfigValidator` ensures valid configurations:

```javascript
// Model configuration validation
const validator = new ConfigValidator();
const isValid = validator.validateModelConfig(config);
```

## Transaction Management

### 1. Transaction Wrapper

The `TransactionManager` handles database transactions:

```javascript
// Automatic transaction management
await transactionManager.execute(async (transaction) => {
  await UserModel.create(userData, { transaction });
  await ProfileModel.create(profileData, { transaction });
  // Auto-commit on success, auto-rollback on error
});
```

### 2. Bulk Operations

Bulk operations are automatically wrapped in transactions:

```javascript
// Bulk create with transaction
await admin.bulkCreate('User', [
  { name: 'John' },
  { name: 'Jane' }
]);
```

## Field Name Normalization

### 1. Naming Conventions

The `FieldNameNormalizer` handles different naming conventions:

```javascript
// Database: snake_case (created_at)
// API: camelCase (createdAt)
// UI: Display Name (Created At)

const normalizer = new FieldNameNormalizer({
  enabled: true,
  preserveOriginal: true,
  mappings: {
    'created_at': 'createdAt',
    'updated_at': 'updatedAt'
  }
});
```

## Debugging and Monitoring

### 1. Logging System

Comprehensive logging throughout the system:

```javascript
// Logger configuration
const logger = require('./utils/logger');
logger.info('Operation completed', {
  operation: 'create',
  model: 'User',
  duration: 150,
  userId: 123
});
```

### 2. Performance Monitoring

Built-in performance tracking:

```javascript
// Performance metrics
{
  operation: 'query',
  duration: 250,
  memory: 45.2,
  cpu: 12.5,
  queryCount: 3,
  cacheHits: 2
}
```

## Future Development Guidelines

### 1. Adding New Features

1. **Create Feature Branch**: Follow git flow
2. **Write Tests**: Unit and integration tests
3. **Update Documentation**: Keep docs current
4. **Performance Testing**: Ensure no regressions
5. **Security Review**: Check for vulnerabilities

### 2. Extending Components

1. **Follow Patterns**: Use existing architectural patterns
2. **Use Dependency Injection**: Register services in container
3. **Implement Hooks**: Allow customization points
4. **Add Validation**: Validate all inputs
5. **Handle Errors**: Proper error handling and logging

### 3. Plugin Development

1. **Extend BasePlugin**: Use the plugin base class
2. **Register Properly**: Use the plugin manager
3. **Handle Lifecycle**: Implement initialization and cleanup
4. **Document API**: Provide clear documentation
5. **Test Thoroughly**: Unit and integration tests

This architecture provides a solid foundation for building and extending admin panel functionality while maintaining performance, security, and maintainability.