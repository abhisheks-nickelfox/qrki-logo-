# NodeForge Admin - Plugin & Hook System Documentation

## Overview

The plugin and hook system provides extensibility points for customizing NodeForge Admin behavior without modifying core code. It supports lifecycle hooks, custom plugins, and event-driven architecture.

## Architecture

```
Plugin Manager → Plugin Loading → Hook Registration → 
Event Bus → Hook Execution → Custom Logic
```

## 1. Hook System

### HookManager (`src/hooks/HookManager.js`)

#### Purpose
Manages lifecycle hooks that allow customization at specific points in operations.

#### Key Responsibilities
- Hook registration and execution
- Context management for hooks
- Error handling in hook execution
- Performance monitoring of hooks

#### Implementation Details

```javascript
class HookManager {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.hooks = new Map();
    this.globalHooks = new Map();
    this.hookStats = new Map();
  }

  register(model, event, handler, options = {}) {
    const key = `${model}:${event}`;
    
    if (!this.hooks.has(key)) {
      this.hooks.set(key, []);
    }
    
    const hookConfig = {
      handler,
      priority: options.priority || 0,
      async: options.async !== false,
      timeout: options.timeout || 30000,
      critical: options.critical || false,
      name: options.name || `${model}_${event}_hook`,
      ...options
    };
    
    this.hooks.get(key).push(hookConfig);
    
    // Sort by priority (higher priority first)
    this.hooks.get(key).sort((a, b) => b.priority - a.priority);
  }

  registerGlobal(event, handler, options = {}) {
    if (!this.globalHooks.has(event)) {
      this.globalHooks.set(event, []);
    }
    
    const hookConfig = {
      handler,
      priority: options.priority || 0,
      async: options.async !== false,
      timeout: options.timeout || 30000,
      critical: options.critical || false,
      name: options.name || `global_${event}_hook`,
      ...options
    };
    
    this.globalHooks.get(event).push(hookConfig);
    this.globalHooks.get(event).sort((a, b) => b.priority - a.priority);
  }

  async execute(model, event, context) {
    const startTime = Date.now();
    
    try {
      // Execute global hooks first
      await this.executeHooks(
        this.globalHooks.get(event) || [], 
        context, 
        `global:${event}`
      );
      
      // Execute model-specific hooks
      const key = `${model}:${event}`;
      await this.executeHooks(
        this.hooks.get(key) || [], 
        context, 
        key
      );
      
      // Record performance stats
      this.recordHookStats(model, event, Date.now() - startTime, true);
      
      // Emit hook completion event
      this.eventBus.emit('hook:completed', {
        model,
        event,
        duration: Date.now() - startTime,
        success: true
      });
      
    } catch (error) {
      this.recordHookStats(model, event, Date.now() - startTime, false);
      
      this.eventBus.emit('hook:failed', {
        model,
        event,
        error: error.message,
        duration: Date.now() - startTime
      });
      
      throw error;
    }
  }

  async executeHooks(hooks, context, hookKey) {
    for (const hook of hooks) {
      try {
        const hookStartTime = Date.now();
        
        // Create timeout promise
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => {
            reject(new Error(`Hook timeout: ${hook.name}`));
          }, hook.timeout);
        });
        
        // Execute hook with timeout
        await Promise.race([
          hook.handler(context),
          timeoutPromise
        ]);
        
        // Record individual hook performance
        this.recordIndividualHookStats(
          hook.name, 
          Date.now() - hookStartTime, 
          true
        );
        
      } catch (error) {
        this.recordIndividualHookStats(hook.name, 0, false);
        
        // Add error to context
        context.errors = context.errors || [];
        context.errors.push({
          hook: hook.name,
          error: error.message,
          critical: hook.critical
        });
        
        // If hook is critical, stop execution
        if (hook.critical) {
          throw new Error(`Critical hook failed: ${hook.name} - ${error.message}`);
        }
        
        // Log non-critical errors
        logger.warn('Hook execution failed', {
          hook: hook.name,
          error: error.message,
          hookKey
        });
      }
    }
  }

  recordHookStats(model, event, duration, success) {
    const key = `${model}:${event}`;
    
    if (!this.hookStats.has(key)) {
      this.hookStats.set(key, {
        executions: 0,
        totalDuration: 0,
        successes: 0,
        failures: 0,
        averageDuration: 0
      });
    }
    
    const stats = this.hookStats.get(key);
    stats.executions++;
    stats.totalDuration += duration;
    
    if (success) {
      stats.successes++;
    } else {
      stats.failures++;
    }
    
    stats.averageDuration = stats.totalDuration / stats.executions;
  }

  getHookStats() {
    return Object.fromEntries(this.hookStats);
  }

  removeHook(model, event, hookName) {
    const key = `${model}:${event}`;
    const hooks = this.hooks.get(key);
    
    if (hooks) {
      const index = hooks.findIndex(hook => hook.name === hookName);
      if (index !== -1) {
        hooks.splice(index, 1);
      }
    }
  }

  clearHooks(model, event) {
    if (model && event) {
      const key = `${model}:${event}`;
      this.hooks.delete(key);
    } else if (event) {
      this.globalHooks.delete(event);
    } else {
      this.hooks.clear();
      this.globalHooks.clear();
    }
  }
}
```

### Available Hook Events

```javascript
// CRUD Operation Hooks
'beforeCreate'    // Before record creation
'afterCreate'     // After record creation
'beforeRead'      // Before record reading
'afterRead'       // After record reading
'beforeUpdate'    // Before record update
'afterUpdate'     // After record update
'beforeDelete'    // Before record deletion
'afterDelete'     // After record deletion

// Bulk Operation Hooks
'beforeBulkCreate'  // Before bulk creation
'afterBulkCreate'   // After bulk creation
'beforeBulkUpdate'  // Before bulk update
'afterBulkUpdate'   // After bulk update
'beforeBulkDelete'  // Before bulk deletion
'afterBulkDelete'   // After bulk deletion

// Validation Hooks
'beforeValidate'  // Before validation
'afterValidate'   // After validation

// Authentication Hooks
'beforeLogin'     // Before user login
'afterLogin'      // After user login
'beforeLogout'    // Before user logout
'afterLogout'     // After user logout

// System Hooks
'beforeInit'      // Before system initialization
'afterInit'       // After system initialization
'beforeShutdown'  // Before system shutdown
'afterShutdown'   // After system shutdown
```

### Hook Context Structure

```javascript
{
  // Operation details
  operation: 'create',           // Operation type
  model: 'User',                 // Model name
  modelInstance: UserModel,      // Sequelize model
  
  // Data context
  data: { name: 'John' },        // Operation data
  originalData: { name: 'Jane' }, // Original data (updates)
  result: { id: 123 },           // Operation result
  changes: { name: 'John' },     // Changed fields
  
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
  metadata: {},                  // Custom metadata
  
  // Hook-specific context
  hookChain: [],                 // Executed hooks
  performance: {},               // Performance metrics
  
  // Utility methods
  skip: () => {},                // Skip remaining hooks
  abort: () => {},               // Abort operation
  setResult: (result) => {},     // Set operation result
  addMetadata: (key, value) => {} // Add metadata
}
```

## 2. Plugin System

### BasePlugin (`src/plugins/BasePlugin.js`)

#### Purpose
Base class for all plugins providing common functionality and lifecycle methods.

```javascript
class BasePlugin {
  constructor(options = {}) {
    this.options = options;
    this.name = this.getName();
    this.version = this.getVersion();
    this.dependencies = this.getDependencies();
    this.initialized = false;
    this.enabled = options.enabled !== false;
  }

  // Abstract methods (must be implemented by subclasses)
  getName() {
    throw new Error('Plugin must implement getName()');
  }

  getVersion() {
    return '1.0.0';
  }

  getDependencies() {
    return [];
  }

  getDescription() {
    return '';
  }

  // Lifecycle methods
  async initialize(adminCore) {
    if (this.initialized) {
      return;
    }

    try {
      // Check dependencies
      await this.checkDependencies(adminCore);
      
      // Initialize plugin
      await this.onInitialize(adminCore);
      
      // Register hooks
      await this.registerHooks(adminCore);
      
      // Register routes
      await this.registerRoutes(adminCore);
      
      // Register middleware
      await this.registerMiddleware(adminCore);
      
      this.initialized = true;
      
      logger.info('Plugin initialized', {
        name: this.name,
        version: this.version
      });
      
    } catch (error) {
      logger.error('Plugin initialization failed', {
        name: this.name,
        error: error.message
      });
      
      throw error;
    }
  }

  async shutdown() {
    if (!this.initialized) {
      return;
    }

    try {
      await this.onShutdown();
      this.initialized = false;
      
      logger.info('Plugin shutdown', { name: this.name });
      
    } catch (error) {
      logger.error('Plugin shutdown failed', {
        name: this.name,
        error: error.message
      });
    }
  }

  // Override these methods in subclasses
  async onInitialize(adminCore) {
    // Plugin-specific initialization
  }

  async onShutdown() {
    // Plugin-specific cleanup
  }

  async registerHooks(adminCore) {
    // Register plugin hooks
  }

  async registerRoutes(adminCore) {
    // Register plugin routes
  }

  async registerMiddleware(adminCore) {
    // Register plugin middleware
  }

  async checkDependencies(adminCore) {
    for (const dependency of this.dependencies) {
      if (!adminCore.pluginManager.isPluginLoaded(dependency)) {
        throw new Error(`Plugin dependency not found: ${dependency}`);
      }
    }
  }

  // Utility methods
  getConfig(key, defaultValue = null) {
    return this.options[key] || defaultValue;
  }

  setConfig(key, value) {
    this.options[key] = value;
  }

  isEnabled() {
    return this.enabled;
  }

  enable() {
    this.enabled = true;
  }

  disable() {
    this.enabled = false;
  }
}
```

### PluginManager (`src/plugins/PluginManager.js`)

#### Purpose
Manages plugin lifecycle, dependencies, and registration.

```javascript
class PluginManager {
  constructor(adminCore) {
    this.adminCore = adminCore;
    this.plugins = new Map();
    this.loadedPlugins = new Set();
    this.pluginOrder = [];
  }

  register(plugin) {
    if (!(plugin instanceof BasePlugin)) {
      throw new Error('Plugin must extend BasePlugin');
    }

    const name = plugin.getName();
    
    if (this.plugins.has(name)) {
      throw new Error(`Plugin '${name}' is already registered`);
    }

    this.plugins.set(name, plugin);
    
    logger.debug('Plugin registered', {
      name: name,
      version: plugin.getVersion()
    });
  }

  async initializeAll() {
    // Resolve plugin dependencies and determine load order
    this.pluginOrder = this.resolveDependencies();
    
    // Initialize plugins in dependency order
    for (const pluginName of this.pluginOrder) {
      const plugin = this.plugins.get(pluginName);
      
      if (plugin.isEnabled()) {
        try {
          await plugin.initialize(this.adminCore);
          this.loadedPlugins.add(pluginName);
          
          this.adminCore.eventBus.emit('plugin:loaded', {
            name: pluginName,
            version: plugin.getVersion()
          });
          
        } catch (error) {
          logger.error('Plugin initialization failed', {
            name: pluginName,
            error: error.message
          });
          
          this.adminCore.eventBus.emit('plugin:failed', {
            name: pluginName,
            error: error.message
          });
          
          // Continue with other plugins unless critical
          if (plugin.getConfig('critical', false)) {
            throw error;
          }
        }
      }
    }
  }

  async shutdownAll() {
    // Shutdown plugins in reverse order
    const reverseOrder = [...this.pluginOrder].reverse();
    
    for (const pluginName of reverseOrder) {
      const plugin = this.plugins.get(pluginName);
      
      if (this.loadedPlugins.has(pluginName)) {
        try {
          await plugin.shutdown();
          this.loadedPlugins.delete(pluginName);
          
        } catch (error) {
          logger.error('Plugin shutdown failed', {
            name: pluginName,
            error: error.message
          });
        }
      }
    }
  }

  resolveDependencies() {
    const resolved = [];
    const resolving = new Set();
    
    const resolve = (pluginName) => {
      if (resolved.includes(pluginName)) {
        return;
      }
      
      if (resolving.has(pluginName)) {
        throw new Error(`Circular dependency detected: ${pluginName}`);
      }
      
      const plugin = this.plugins.get(pluginName);
      if (!plugin) {
        throw new Error(`Plugin not found: ${pluginName}`);
      }
      
      resolving.add(pluginName);
      
      // Resolve dependencies first
      for (const dependency of plugin.getDependencies()) {
        resolve(dependency);
      }
      
      resolving.delete(pluginName);
      resolved.push(pluginName);
    };
    
    // Resolve all plugins
    for (const pluginName of this.plugins.keys()) {
      resolve(pluginName);
    }
    
    return resolved;
  }

  getPlugin(name) {
    return this.plugins.get(name);
  }

  isPluginLoaded(name) {
    return this.loadedPlugins.has(name);
  }

  getLoadedPlugins() {
    return Array.from(this.loadedPlugins);
  }

  getAllPlugins() {
    return Array.from(this.plugins.keys());
  }

  unregister(name) {
    const plugin = this.plugins.get(name);
    
    if (plugin && this.loadedPlugins.has(name)) {
      throw new Error(`Cannot unregister loaded plugin: ${name}`);
    }
    
    this.plugins.delete(name);
  }
}
```

## 3. Example Plugin Implementation

### AuditPlugin Example

```javascript
class AuditPlugin extends BasePlugin {
  getName() {
    return 'audit-plugin';
  }

  getVersion() {
    return '1.0.0';
  }

  getDescription() {
    return 'Provides comprehensive audit logging for all operations';
  }

  getDependencies() {
    return []; // No dependencies
  }

  async onInitialize(adminCore) {
    // Initialize audit logger
    this.auditLogger = new AuditLogger(this.options.audit || {});
    await this.auditLogger.initialize(adminCore.sequelize);
    
    // Store reference for hooks
    this.adminCore = adminCore;
  }

  async registerHooks(adminCore) {
    // Register audit hooks for all CRUD operations
    const auditEvents = [
      'afterCreate', 'afterUpdate', 'afterDelete',
      'afterBulkCreate', 'afterBulkUpdate', 'afterBulkDelete'
    ];
    
    auditEvents.forEach(event => {
      adminCore.hookManager.registerGlobal(
        event,
        this.auditHook.bind(this),
        { name: `audit_${event}`, priority: -100 } // Low priority (run last)
      );
    });
    
    // Register authentication audit hooks
    adminCore.hookManager.registerGlobal(
      'afterLogin',
      this.auditLoginHook.bind(this),
      { name: 'audit_login' }
    );
    
    adminCore.hookManager.registerGlobal(
      'afterLogout',
      this.auditLogoutHook.bind(this),
      { name: 'audit_logout' }
    );
  }

  async auditHook(context) {
    try {
      await this.auditLogger.log(context.operation, {
        user: context.user,
        model: context.model,
        recordId: context.result?.id,
        changes: context.changes,
        originalData: context.originalData,
        request: context.request,
        success: !context.errors || context.errors.length === 0,
        timestamp: context.timestamp
      });
    } catch (error) {
      logger.error('Audit logging failed', {
        operation: context.operation,
        model: context.model,
        error: error.message
      });
    }
  }

  async auditLoginHook(context) {
    await this.auditLogger.log('login', {
      user: context.user,
      request: context.request,
      success: true,
      timestamp: context.timestamp
    });
  }

  async auditLogoutHook(context) {
    await this.auditLogger.log('logout', {
      user: context.user,
      request: context.request,
      success: true,
      timestamp: context.timestamp
    });
  }

  async registerRoutes(adminCore) {
    // Add audit log viewing routes
    adminCore.addRoute({
      method: 'GET',
      path: '/audit-logs',
      handler: this.getAuditLogs.bind(this),
      middleware: ['auth', 'permission:audit:read']
    });
    
    adminCore.addRoute({
      method: 'GET',
      path: '/audit-logs/:id',
      handler: this.getAuditLog.bind(this),
      middleware: ['auth', 'permission:audit:read']
    });
  }

  async getAuditLogs(context) {
    const { query } = context.request;
    
    const logs = await this.auditLogger.getLogs({
      page: query.page || 1,
      limit: query.limit || 20,
      userId: query.userId,
      model: query.model,
      operation: query.operation,
      startDate: query.startDate,
      endDate: query.endDate
    });
    
    return {
      success: true,
      data: logs.data,
      metadata: {
        pagination: logs.pagination
      }
    };
  }

  async getAuditLog(context) {
    const { id } = context.request.params;
    
    const log = await this.auditLogger.getLog(id);
    
    if (!log) {
      throw new NotFoundError('Audit log not found');
    }
    
    return {
      success: true,
      data: log
    };
  }
}

// Register the plugin
const auditPlugin = new AuditPlugin({
  audit: {
    enabled: true,
    excludeFields: ['password', 'token'],
    includeRequestData: true
  }
});

adminCore.pluginManager.register(auditPlugin);
```

This comprehensive plugin and hook system documentation provides the foundation for extending NodeForge Admin with custom functionality.