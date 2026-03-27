/**
 * HookManager - Manages lifecycle hook registration and execution
 * Handles beforeCreate, afterCreate, beforeUpdate, afterUpdate, beforeDelete, afterDelete hooks
 */
class HookManager {
  constructor(container) {
    this.container = container;
    this.hooks = new Map(); // modelName -> hookType -> [handlers]
  }

  /**
   * Register hooks for a model
   * @param {string} modelName - Model name
   * @param {Object} hooks - Hook configuration
   */
  register(modelName, hooks = {}) {
    if (!this.hooks.has(modelName)) {
      this.hooks.set(modelName, new Map());
    }

    const modelHooks = this.hooks.get(modelName);

    // Register each hook type
    for (const [hookType, handler] of Object.entries(hooks)) {
      if (!this.isValidHookType(hookType)) {
        throw new Error(`Invalid hook type: ${hookType}`);
      }

      if (typeof handler !== 'function') {
        throw new Error(`Hook handler must be a function: ${hookType}`);
      }

      // Store handlers in array to support multiple hooks per type
      if (!modelHooks.has(hookType)) {
        modelHooks.set(hookType, []);
      }

      modelHooks.get(hookType).push(handler);
    }
  }

  /**
   * Execute hooks for a specific operation
   * @param {string} hookType - Hook type (e.g., 'beforeCreate')
   * @param {Object} context - Hook context
   * @returns {Promise<Object>} Modified context
   */
  async execute(hookType, context) {
    const { model } = context;

    if (!this.hooks.has(model)) {
      return context;
    }

    const modelHooks = this.hooks.get(model);
    
    if (!modelHooks.has(hookType)) {
      return context;
    }

    const handlers = modelHooks.get(hookType);
    const HookContext = require('./HookContext');
    const hookContext = new HookContext({
      operation: context.operation,
      model: context.model,
      data: context.data,
      params: context.params,
      user: context.user,
      req: context.req,
      result: context.result,
      container: this.container,
      metadata: context.metadata || {}
    });

    // Execute hooks in sequence
    for (const handler of handlers) {
      try {
        // Hooks can modify data or throw errors
        const result = await handler(hookContext);
        
        // If hook returns a value, update the context
        if (result !== undefined) {
          // For before hooks, update data
          if (hookType.startsWith('before')) {
            if (result && typeof result === 'object') {
              context.data = { ...context.data, ...result };
              hookContext.data = context.data;
            }
          }
          // For after hooks, update result
          else if (hookType.startsWith('after')) {
            if (result && typeof result === 'object') {
              context.result = result;
              hookContext.result = result;
            }
          }
        }
      } catch (error) {
        // Wrap hook errors with context
        error.hookType = hookType;
        error.model = model;
        throw error;
      }
    }

    return context;
  }

  /**
   * Execute bulk-level hook (Phase 3)
   * @param {string} hookType - Hook type (e.g., 'beforeBulkDelete')
   * @param {Object} context - Hook context
   * @returns {Promise<Object>} Modified context
   */
  async executeBulkHook(hookType, context) {
    const { modelName } = context;

    if (!this.hooks.has(modelName)) {
      return context;
    }

    const modelHooks = this.hooks.get(modelName);
    
    if (!modelHooks.has(hookType)) {
      return context;
    }

    const handlers = modelHooks.get(hookType);
    
    // Create bulk hook context with helper methods
    const bulkContext = this.createBulkHookContext(context);

    // Execute hooks in sequence
    for (const handler of handlers) {
      try {
        await handler(bulkContext);
        
        // Allow hooks to modify data (but not system properties)
        if (bulkContext.data) {
          context.data = bulkContext.data;
        }
      } catch (error) {
        // Wrap hook errors with context
        error.hookType = hookType;
        error.model = modelName;
        throw error;
      }
    }

    return context;
  }

  /**
   * Create bulk hook context with helper methods (Phase 3)
   * @param {Object} context - Original context
   * @returns {Object} Bulk hook context
   */
  createBulkHookContext(context) {
    const adapter = this.container.resolve('ormAdapter');
    const modelRegistry = this.container.resolve('modelRegistry');
    const model = modelRegistry.getModel(context.modelName);
    
    return {
      operation: context.operation,
      model: context.modelName,
      modelName: context.modelName,
      ids: context.ids,
      count: context.ids ? context.ids.length : 0,
      data: context.data,
      user: context.user,
      result: context.result,
      
      // Helper methods for bulk operations
      countRecords: async (filter) => {
        return await adapter.count(model, filter);
      },
      
      findRecords: async (filter) => {
        return await adapter.findAll(model, filter);
      }
    };
  }

  /**
   * Check if hook type is valid
   */
  isValidHookType(hookType) {
    const validTypes = [
      'beforeCreate',
      'afterCreate',
      'beforeUpdate',
      'afterUpdate',
      'beforeDelete',
      'afterDelete',
      'beforeFindAll',
      'afterFindAll',
      'beforeFindOne',
      'afterFindOne',
      // Phase 3: Bulk-level hooks
      'beforeBulkDelete',
      'afterBulkDelete',
      'beforeBulkUpdate',
      'afterBulkUpdate'
    ];

    return validTypes.includes(hookType);
  }

  /**
   * Get all hooks for a model
   */
  getHooks(modelName) {
    if (!this.hooks.has(modelName)) {
      return {};
    }

    const modelHooks = this.hooks.get(modelName);
    const result = {};

    for (const [hookType, handlers] of modelHooks.entries()) {
      result[hookType] = handlers;
    }

    return result;
  }

  /**
   * Clear all hooks for a model
   */
  clearHooks(modelName) {
    this.hooks.delete(modelName);
  }

  /**
   * Clear all hooks
   */
  clearAllHooks() {
    this.hooks.clear();
  }

  /**
   * Get hook count for debugging
   */
  getHookCount(modelName, hookType) {
    if (!this.hooks.has(modelName)) {
      return 0;
    }

    const modelHooks = this.hooks.get(modelName);
    
    if (!modelHooks.has(hookType)) {
      return 0;
    }

    return modelHooks.get(hookType).length;
  }
}

module.exports = HookManager;
