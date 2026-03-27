# NodeForge Admin - Core Components Documentation

## Overview

This document provides detailed technical documentation for all core components in NodeForge Admin. Each component is analyzed for its purpose, implementation, dependencies, and usage patterns.

## 1. AdminCore (`src/core/AdminCore.js`)

### Purpose
The main orchestrator and entry point for the entire NodeForge Admin system. It coordinates all other components and provides the primary API for developers.

### Key Responsibilities
- System initialization and configuration
- Model registration and management
- Service coordination
- Route generation and mounting
- Plugin and hook management

### Implementation Details

```javascript
class AdminCore {
  constructor(config = {}) {
    this.config = this.validateConfig(config);
    this.serviceContainer = new ServiceContainer();
    this.modelRegistry = new ModelRegistry();
    this.eventBus = new EventBus();
    this.hookManager = new HookManager();
    this.pluginManager = new PluginManager();
    this.initialized = false;
  }

  async initialize() {
    // 1. Validate configuration
    await this.validateConfiguration();
    
    // 2. Initialize service container
    await this.initializeServices();
    
    // 3. Register models
    await this.registerModels();
    
    // 4. Initialize plugins
    await this.pluginManager.initializeAll(this);
    
    // 5. Setup hooks
    await this.setupHooks();
    
    // 6. Generate routes
    await this.generateRoutes();
    
    this.initialized = true;
    this.eventBus.emit('admin:initialized');
  }
}
```

### Configuration Schema
```javascript
{
  // Database configuration
  database: {
    sequelize: SequelizeInstance,  // Required
    models: ModelArray             // Required
  },
  
  // Authentication configuration
  auth: {
    enabled: true,                 // Optional, default: false
    secret: 'jwt-secret',          // Required if auth enabled
    userModel: 'User',             // Required if auth enabled
    loginPath: '/login',           // Optional, default: '/login'
    sessionTimeout: 3600           // Optional, default: 3600 seconds
  },
  
  // API configuration
  api: {
    prefix: '/api',                // Optional, default: '/api'
    version: 'v1',                 // Optional, default: 'v1'
    cors: true,                    // Optional, default: true
    rateLimit: {                   // Optional
      windowMs: 900000,            // 15 minutes
      max: 100                     // requests per window
    }
  },
  
  // UI configuration
  ui: {
    enabled: true,                 // Optional, default: true
    path: '/admin',                // Optional, default: '/admin'
    title: 'Admin Panel',          // Optional
    theme: 'default'               // Optional
  },
  
  // Performance configuration
  performance: {
    maxQueryTime: 5000,            // Optional, default: 5000ms
    maxMemoryUsage: 100,           // Optional, default: 100MB
    enableGuards: true             // Optional, default: true
  },
  
  // Audit configuration
  audit: {
    enabled: false,                // Optional, default: false
    model: 'AuditLog',             // Required if audit enabled
    excludeFields: ['password']    // Optional
  }
}
```

### Usage Examples

```javascript
// Basic setup
const admin = new AdminCore({
  database: {
    sequelize: sequelize,
    models: [User, Product, Order]
  }
});

// With authentication
const admin = new AdminCore({
  database: {
    sequelize: sequelize,
    models: [User, Product, Order]
  },
  auth: {
    enabled: true,
    secret: process.env.JWT_SECRET,
    userModel: 'User'
  }
});

// Initialize and mount
await admin.initialize();
app.use('/admin', admin.getRouter());
```

### Dependencies
- `ServiceContainer`: Dependency injection
- `ModelRegistry`: Model management
- `EventBus`: Event communication
- `HookManager`: Lifecycle hooks
- `PluginManager`: Plugin system
- `ConfigValidator`: Configuration validation

## 2. ServiceContainer (`src/core/ServiceContainer.js`)

### Purpose
Implements dependency injection pattern for managing service instances and their dependencies throughout the application.

### Key Responsibilities
- Service registration and resolution
- Dependency injection
- Singleton management
- Service lifecycle management

### Implementation Details

```javascript
class ServiceContainer {
  constructor() {
    this.services = new Map();
    this.singletons = new Map();
    this.factories = new Map();
  }

  // Register a service
  register(name, service, options = {}) {
    this.services.set(name, {
      service,
      singleton: options.singleton || false,
      dependencies: options.dependencies || []
    });
  }

  // Resolve a service with dependencies
  resolve(name) {
    if (this.singletons.has(name)) {
      return this.singletons.get(name);
    }

    const serviceConfig = this.services.get(name);
    if (!serviceConfig) {
      throw new Error(`Service '${name}' not found`);
    }

    // Resolve dependencies
    const dependencies = serviceConfig.dependencies.map(dep => 
      this.resolve(dep)
    );

    // Create instance
    const instance = new serviceConfig.service(...dependencies);

    // Store singleton if needed
    if (serviceConfig.singleton) {
      this.singletons.set(name, instance);
    }

    return instance;
  }
}
```

### Service Registration Examples

```javascript
// Register services
container.register('logger', Logger, { singleton: true });
container.register('database', Database, { 
  singleton: true,
  dependencies: ['logger']
});
container.register('userService', UserService, {
  dependencies: ['database', 'logger']
});

// Resolve services
const userService = container.resolve('userService');
```

### Built-in Services
- `logger`: Logging service
- `database`: Database adapter
- `validator`: Data validation
- `permissions`: Authorization engine
- `audit`: Audit logging
- `performance`: Performance monitoring

## 3. ModelRegistry (`src/core/ModelRegistry.js`)

### Purpose
Manages Sequelize model registration, configuration, and metadata for the admin system.

### Key Responsibilities
- Model registration and validation
- Configuration management
- Metadata extraction
- Relationship mapping

### Implementation Details

```javascript
class ModelRegistry {
  constructor() {
    this.models = new Map();
    this.configurations = new Map();
    this.relationships = new Map();
  }

  register(model, config = {}) {
    // Validate model
    this.validateModel(model);
    
    // Extract metadata
    const metadata = this.extractMetadata(model);
    
    // Merge configuration
    const finalConfig = this.mergeConfig(metadata, config);
    
    // Store model and config
    this.models.set(model.name, model);
    this.configurations.set(model.name, finalConfig);
    
    // Map relationships
    this.mapRelationships(model);
  }

  extractMetadata(model) {
    const attributes = model.rawAttributes;
    const fields = {};

    Object.keys(attributes).forEach(fieldName => {
      const attr = attributes[fieldName];
      fields[fieldName] = {
        type: this.mapSequelizeType(attr.type),
        allowNull: attr.allowNull !== false,
        primaryKey: attr.primaryKey || false,
        autoIncrement: attr.autoIncrement || false,
        defaultValue: attr.defaultValue,
        unique: attr.unique || false,
        validate: attr.validate || {}
      };
    });

    return {
      name: model.name,
      tableName: model.tableName,
      fields,
      associations: this.extractAssociations(model)
    };
  }
}
```

### Model Configuration Schema

```javascript
{
  // Display configuration
  display: {
    name: 'Users',                 // Plural display name
    singular: 'User',              // Singular display name
    icon: 'users',                 // Icon name
    description: 'User management' // Description
  },
  
  // Field configurations
  fields: {
    fieldName: {
      type: 'string',              // Field type
      label: 'Field Label',        // Display label
      required: true,              // Validation
      widget: 'text',              // UI widget
      permissions: ['read'],       // Field permissions
      validation: {                // Custom validation
        minLength: 2,
        maxLength: 50
      },
      display: {                   // Display options
        list: true,                // Show in list view
        detail: true,              // Show in detail view
        form: true                 // Show in form
      }
    }
  },
  
  // List view configuration
  list: {
    fields: ['name', 'email', 'status'], // Fields to show
    searchFields: ['name', 'email'],      // Searchable fields
    sortFields: ['name', 'createdAt'],    // Sortable fields
    filters: ['status', 'role'],          // Available filters
    pageSize: 20,                         // Items per page
    defaultSort: '-createdAt'             // Default sorting
  },
  
  // Form configuration
  form: {
    fields: ['name', 'email', 'password'], // Form fields
    layout: 'vertical',                     // Form layout
    validation: 'client',                   // Validation mode
    sections: [                             // Form sections
      {
        title: 'Basic Info',
        fields: ['name', 'email']
      }
    ]
  },
  
  // Permissions
  permissions: {
    create: ['admin'],             // Who can create
    read: ['user', 'admin'],       // Who can read
    update: ['admin'],             // Who can update
    delete: ['admin']              // Who can delete
  },
  
  // Hooks
  hooks: {
    beforeCreate: Function,        // Before create hook
    afterCreate: Function,         // After create hook
    beforeUpdate: Function,        // Before update hook
    afterUpdate: Function,         // After update hook
    beforeDelete: Function,        // Before delete hook
    afterDelete: Function          // After delete hook
  }
}
```

## 4. EventBus (`src/core/EventBus.js`)

### Purpose
Provides event-driven communication between components using the observer pattern.

### Key Responsibilities
- Event registration and emission
- Asynchronous event handling
- Event middleware support
- Error handling for event listeners

### Implementation Details

```javascript
class EventBus {
  constructor() {
    this.listeners = new Map();
    this.middleware = [];
  }

  on(event, listener) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(listener);
  }

  async emit(event, data = {}) {
    // Apply middleware
    for (const middleware of this.middleware) {
      data = await middleware(event, data);
    }

    // Execute listeners
    const listeners = this.listeners.get(event) || [];
    const promises = listeners.map(listener => 
      this.executeListener(listener, data)
    );

    await Promise.all(promises);
  }

  async executeListener(listener, data) {
    try {
      await listener(data);
    } catch (error) {
      this.emit('error', { error, event, data });
    }
  }
}
```

### Event Types

```javascript
// System events
'admin:initialized'        // System initialization complete
'admin:shutdown'           // System shutdown
'model:registered'         // Model registration
'plugin:loaded'            // Plugin loaded

// CRUD events
'model:beforeCreate'       // Before record creation
'model:afterCreate'        // After record creation
'model:beforeUpdate'       // Before record update
'model:afterUpdate'        // After record update
'model:beforeDelete'       // Before record deletion
'model:afterDelete'        // After record deletion

// Authentication events
'auth:login'               // User login
'auth:logout'              // User logout
'auth:failed'              // Authentication failed

// Error events
'error:validation'         // Validation error
'error:permission'         // Permission error
'error:system'             // System error
```

## 5. OperationPipeline (`src/core/OperationPipeline.js`)

### Purpose
Manages the request processing pipeline with middleware support and error handling.

### Key Responsibilities
- Pipeline stage management
- Middleware execution
- Error handling and recovery
- Performance monitoring

### Implementation Details

```javascript
class OperationPipeline {
  constructor() {
    this.stages = [];
    this.errorHandlers = [];
    this.performanceGuard = new PerformanceGuard();
  }

  addStage(name, handler, options = {}) {
    this.stages.push({
      name,
      handler,
      async: options.async !== false,
      timeout: options.timeout || 30000,
      retries: options.retries || 0
    });
  }

  async execute(context) {
    const startTime = Date.now();
    
    try {
      for (const stage of this.stages) {
        context = await this.executeStage(stage, context);
      }
      
      this.recordPerformance(startTime, 'success');
      return context;
      
    } catch (error) {
      this.recordPerformance(startTime, 'error');
      return this.handleError(error, context);
    }
  }

  async executeStage(stage, context) {
    const stageStart = Date.now();
    
    try {
      const result = await Promise.race([
        stage.handler(context),
        this.createTimeout(stage.timeout)
      ]);
      
      this.recordStagePerformance(stage.name, stageStart);
      return result || context;
      
    } catch (error) {
      if (stage.retries > 0) {
        return this.retryStage(stage, context, stage.retries);
      }
      throw error;
    }
  }
}
```

### Pipeline Stages

```javascript
// Standard pipeline stages
1. 'authentication'    // User authentication
2. 'authorization'     // Permission checking
3. 'validation'        // Input validation
4. 'preprocessing'     // Data preprocessing
5. 'execution'         // Main operation
6. 'postprocessing'    // Data postprocessing
7. 'formatting'        // Response formatting
8. 'audit'             // Audit logging
```

## 6. HookManager (`src/hooks/HookManager.js`)

### Purpose
Manages lifecycle hooks that allow customization of operations at specific points.

### Key Responsibilities
- Hook registration and execution
- Context management
- Asynchronous hook support
- Error handling in hooks

### Implementation Details

```javascript
class HookManager {
  constructor() {
    this.hooks = new Map();
    this.globalHooks = new Map();
  }

  register(model, event, handler) {
    const key = `${model}:${event}`;
    if (!this.hooks.has(key)) {
      this.hooks.set(key, []);
    }
    this.hooks.get(key).push(handler);
  }

  registerGlobal(event, handler) {
    if (!this.globalHooks.has(event)) {
      this.globalHooks.set(event, []);
    }
    this.globalHooks.get(event).push(handler);
  }

  async execute(model, event, context) {
    // Execute global hooks first
    await this.executeHooks(this.globalHooks.get(event) || [], context);
    
    // Execute model-specific hooks
    const key = `${model}:${event}`;
    await this.executeHooks(this.hooks.get(key) || [], context);
  }

  async executeHooks(hooks, context) {
    for (const hook of hooks) {
      try {
        await hook(context);
      } catch (error) {
        context.errors = context.errors || [];
        context.errors.push(error);
        
        // Continue execution unless hook is critical
        if (hook.critical) {
          throw error;
        }
      }
    }
  }
}
```

### Hook Context Structure

```javascript
{
  // Operation details
  operation: 'create',           // Operation type
  model: 'User',                 // Model name
  modelInstance: UserModel,      // Sequelize model
  
  // Data
  data: { name: 'John' },        // Operation data
  originalData: { name: 'Jane' }, // Original data (for updates)
  result: { id: 123 },           // Operation result
  
  // Request context
  user: currentUser,             // Current user
  request: req,                  // Express request
  response: res,                 // Express response
  session: session,              // User session
  
  // Database context
  transaction: t,                // Database transaction
  sequelize: sequelize,          // Sequelize instance
  
  // System context
  timestamp: Date.now(),         // Operation timestamp
  requestId: 'req-123',          // Request ID
  errors: [],                    // Accumulated errors
  metadata: {}                   // Custom metadata
}
```

## Performance Considerations

### 1. Memory Management
- Service container uses weak references where possible
- Event listeners are cleaned up automatically
- Model metadata is cached efficiently

### 2. Query Optimization
- Lazy loading of model configurations
- Efficient relationship mapping
- Query result caching

### 3. Error Handling
- Graceful degradation on component failures
- Comprehensive error logging
- Recovery mechanisms for transient failures

## Debugging Guidelines

### 1. Logging
All core components include comprehensive logging:

```javascript
logger.debug('AdminCore initializing', { config });
logger.info('Model registered', { model: model.name });
logger.warn('Hook execution failed', { hook, error });
logger.error('Critical system error', { error, context });
```

### 2. Performance Monitoring
Built-in performance tracking for all operations:

```javascript
// Performance metrics are automatically collected
{
  component: 'AdminCore',
  operation: 'initialize',
  duration: 150,
  memory: 45.2,
  success: true
}
```

### 3. Error Context
All errors include detailed context for debugging:

```javascript
{
  error: 'ValidationError',
  message: 'Field validation failed',
  component: 'ModelRegistry',
  model: 'User',
  field: 'email',
  value: 'invalid-email',
  stack: '...',
  timestamp: '2024-01-01T00:00:00Z'
}
```

This comprehensive documentation provides the foundation for understanding, debugging, and extending the core components of NodeForge Admin.