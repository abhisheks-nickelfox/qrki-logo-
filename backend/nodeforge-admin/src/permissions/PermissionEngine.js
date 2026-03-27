const { PermissionError } = require('../errors');

/**
 * Permission Engine - Basic RBAC implementation
 */
class PermissionEngine {
  constructor(config = {}) {
    this.config = config;
    this.roles = {
      SUPER_ADMIN: {
        permissions: ['view', 'create', 'update', 'delete'],
        models: '*' // All models
      },
      ADMIN: {
        permissions: ['view', 'create', 'update', 'delete'],
        models: '*'
      },
      EDITOR: {
        permissions: ['view', 'create', 'update'],
        models: '*'
      },
      VIEWER: {
        permissions: ['view'],
        models: '*'
      }
    };

    // Merge custom roles
    if (config.roles) {
      this.roles = { ...this.roles, ...config.roles };
    }

    // Operation to permission mapping
    this.operationMap = {
      findAll: 'view',
      findOne: 'view',
      count: 'view',
      create: 'create',
      update: 'update',
      delete: 'delete'
    };
  }

  /**
   * Check if user can perform operation on model
   */
  async can(user, operation, model) {
    // If permissions are disabled, allow all operations
    if (this.config.enabled === false) {
      return true;
    }

    if (!user) {
      return false;
    }

    // Get user role
    const role = this.getRole(user);
    if (!role) {
      return false;
    }

    // Map operation to permission
    const permission = this.operationMap[operation] || operation;

    // Check if role has permission
    if (!role.permissions.includes(permission)) {
      return false;
    }

    // Check if model is explicitly excluded
    if (role.excludeModels && role.excludeModels.includes(model)) {
      return false;
    }

    // Check model access
    if (role.models !== '*' && !role.models.includes(model)) {
      return false;
    }

    return true;
  }

  /**
   * Get user role configuration
   */
  getRole(user) {
    const roleName = user.role || user.roles?.[0];
    return this.roles[roleName];
  }

  /**
   * Require permission (throws error if not allowed)
   */
  async require(user, operation, model) {
    const allowed = await this.can(user, operation, model);
    
    if (!allowed) {
      throw new PermissionError(
        `Permission denied: ${operation} on ${model}`,
        { user: user.id, operation, model }
      );
    }

    return true;
  }

  /**
   * Register custom role
   */
  registerRole(name, config) {
    this.roles[name] = config;
    return this;
  }

  /**
   * Get all roles
   */
  getRoles() {
    return Object.keys(this.roles);
  }

  /**
   * Check if role exists
   */
  hasRole(roleName) {
    return !!this.roles[roleName];
  }
}

module.exports = PermissionEngine;
