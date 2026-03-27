/**
 * HookContext - Context object passed to lifecycle hooks
 * Provides access to operation data, user, and framework services
 * 
 * SECURITY: System properties (operation, model, user, container, params) are immutable
 * to prevent privilege escalation and operation hijacking.
 */
class HookContext {
  constructor(options = {}) {
    // System properties (immutable)
    const systemProps = ['operation', 'model', 'user', 'container', 'params', 'req'];
    
    // Assign all properties
    this.operation = options.operation;
    this.model = options.model;
    this.user = options.user;
    this.container = options.container;
    this.params = options.params;
    this.req = options.req;
    this.data = options.data;
    this.result = options.result;
    this.metadata = options.metadata || {};

    // Return a Proxy that prevents mutation of system properties
    return new Proxy(this, {
      set(target, prop, value) {
        if (systemProps.includes(prop)) {
          throw new TypeError(
            `Cannot modify immutable system property '${prop}'. ` +
            `System properties (${systemProps.join(', ')}) are read-only to prevent ` +
            `privilege escalation and operation hijacking.`
          );
        }
        target[prop] = value;
        return true;
      },
      deleteProperty(target, prop) {
        if (systemProps.includes(prop)) {
          throw new TypeError(
            `Cannot delete immutable system property '${prop}'`
          );
        }
        delete target[prop];
        return true;
      }
    });
  }

  /**
   * Get a service from the container
   */
  getService(serviceName) {
    if (!this.container) {
      throw new Error('ServiceContainer not available in hook context');
    }
    return this.container.resolve(serviceName);
  }

  /**
   * Get model metadata
   */
  getModelMetadata() {
    const modelRegistry = this.getService('modelRegistry');
    return modelRegistry.getMetadata(this.model);
  }

  /**
   * Get model configuration
   */
  getModelConfig() {
    const modelRegistry = this.getService('modelRegistry');
    return modelRegistry.getConfig(this.model);
  }

  /**
   * Execute a controlled query (prevents direct ORM access)
   * This method goes through the framework's permission and validation layers
   * @param {string} operation - Operation type (findAll, findOne, count, etc.)
   * @param {string} model - Model name
   * @param {Object} params - Query parameters
   * @returns {Promise<any>} Query result
   */
  async query(operation, model, params = {}) {
    const adminCore = this.getService('adminCore');
    if (!adminCore) {
      throw new Error('AdminCore not available - cannot execute controlled query');
    }

    // Execute through the framework (includes permission checks, validation, etc.)
    const result = await adminCore.execute(operation, model, {
      ...params,
      user: this.user, // Preserve user context
      req: this.req    // Preserve request context
    });

    return result.response.data;
  }

  /**
   * Count records with controlled access
   * @param {string} model - Model name
   * @param {Object} filter - Filter conditions
   * @returns {Promise<number>} Record count
   */
  async count(model, filter = {}) {
    return await this.query('count', model, { params: filter });
  }

  /**
   * Find records with controlled access
   * @param {string} model - Model name
   * @param {Object} options - Query options
   * @returns {Promise<Array>} Records
   */
  async find(model, options = {}) {
    return await this.query('findAll', model, { params: options });
  }

  /**
   * Find one record with controlled access
   * @param {string} model - Model name
   * @param {number|string} id - Record ID
   * @returns {Promise<Object>} Record
   */
  async findOne(model, id) {
    return await this.query('findOne', model, { params: { id } });
  }

  /**
   * Check if user has permission
   */
  async can(permission) {
    if (!this.user) {
      return false;
    }

    const permissionEngine = this.getService('permissionEngine');
    return await permissionEngine.can(this.user, permission, this.model);
  }

  /**
   * Emit an event
   */
  async emit(eventName, data) {
    const eventBus = this.getService('eventBus');
    return await eventBus.emit(eventName, data);
  }

  /**
   * Create a copy of context with updated values
   */
  clone(updates = {}) {
    return new HookContext({
      operation: this.operation,
      model: this.model,
      data: this.data,
      params: this.params,
      user: this.user,
      req: this.req,
      result: this.result,
      container: this.container,
      metadata: { ...this.metadata },
      ...updates
    });
  }

  /**
   * Convert to plain object
   */
  toJSON() {
    return {
      operation: this.operation,
      model: this.model,
      data: this.data,
      params: this.params,
      user: this.user ? { id: this.user.id, role: this.user.role } : null,
      metadata: this.metadata
    };
  }
}

module.exports = HookContext;
