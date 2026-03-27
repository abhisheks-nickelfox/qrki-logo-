/**
 * BulkActionRegistry - Manages bulk action registration and retrieval
 */

const { ValidationError } = require('../errors');

class BulkActionRegistry {
  constructor() {
    this.actions = new Map();
    this._registerBuiltInActions();
  }

  /**
   * Register built-in bulk actions
   * @private
   */
  _registerBuiltInActions() {
    // Built-in actions: delete and update
    // These are handled by BulkActionHandler directly
    // Custom actions are registered here
  }

  /**
   * Register a bulk action
   * @param {string} modelName - Model name
   * @param {string} actionName - Action name
   * @param {Object} action - Action definition
   */
  register(modelName, actionName, action) {
    // Validate action structure
    this._validateAction(actionName, action);

    // Create model map if it doesn't exist
    if (!this.actions.has(modelName)) {
      this.actions.set(modelName, new Map());
    }

    // Store action
    const modelActions = this.actions.get(modelName);
    modelActions.set(actionName, action);
  }

  /**
   * Get a bulk action
   * @param {string} modelName - Model name
   * @param {string} actionName - Action name
   * @returns {Object} Action definition
   */
  get(modelName, actionName) {
    const modelActions = this.actions.get(modelName);
    
    if (!modelActions || !modelActions.has(actionName)) {
      throw new ValidationError(
        `Unknown bulk action "${actionName}" for model "${modelName}"`,
        { 
          model: modelName,
          action: actionName,
          availableActions: this.getAll(modelName)
        }
      );
    }

    return modelActions.get(actionName);
  }

  /**
   * Check if action exists
   * @param {string} modelName - Model name
   * @param {string} actionName - Action name
   * @returns {boolean}
   */
  has(modelName, actionName) {
    const modelActions = this.actions.get(modelName);
    return modelActions ? modelActions.has(actionName) : false;
  }

  /**
   * Get all actions for a model
   * @param {string} modelName - Model name
   * @returns {Array<string>} Action names
   */
  getAll(modelName) {
    const modelActions = this.actions.get(modelName);
    return modelActions ? Array.from(modelActions.keys()) : [];
  }

  /**
   * Unregister a bulk action
   * @param {string} modelName - Model name
   * @param {string} actionName - Action name
   */
  unregister(modelName, actionName) {
    const modelActions = this.actions.get(modelName);
    if (modelActions) {
      modelActions.delete(actionName);
    }
  }

  /**
   * Clear all actions for a model
   * @param {string} modelName - Model name
   */
  clearModel(modelName) {
    this.actions.delete(modelName);
  }

  /**
   * Clear all actions
   */
  clearAll() {
    this.actions.clear();
  }

  /**
   * Validate action structure
   * @param {string} actionName - Action name
   * @param {Object} action - Action definition
   * @private
   */
  _validateAction(actionName, action) {
    if (!actionName || typeof actionName !== 'string') {
      throw new ValidationError('Action name must be a non-empty string');
    }

    if (!action || typeof action !== 'object') {
      throw new ValidationError('Action must be an object');
    }

    // Action must have a handler function
    if (typeof action.handler !== 'function') {
      throw new ValidationError(
        `Action "${actionName}" must have a handler function`
      );
    }

    // Action must have a label
    if (!action.label || typeof action.label !== 'string') {
      throw new ValidationError(
        `Action "${actionName}" must have a label`
      );
    }

    // Permission is optional but must be a string if provided
    if (action.permission && typeof action.permission !== 'string') {
      throw new ValidationError(
        `Action "${actionName}" permission must be a string`
      );
    }

    // Confirm is optional but must be a boolean if provided
    if (action.confirm !== undefined && typeof action.confirm !== 'boolean') {
      throw new ValidationError(
        `Action "${actionName}" confirm must be a boolean`
      );
    }

    // ConfirmMessage is optional but must be a string if provided
    if (action.confirmMessage && typeof action.confirmMessage !== 'string') {
      throw new ValidationError(
        `Action "${actionName}" confirmMessage must be a string`
      );
    }
  }

  /**
   * Get action metadata (without handler)
   * @param {string} modelName - Model name
   * @param {string} actionName - Action name
   * @returns {Object} Action metadata
   */
  getMetadata(modelName, actionName) {
    const action = this.get(modelName, actionName);
    
    return {
      name: actionName,
      label: action.label,
      permission: action.permission || 'update',
      confirm: action.confirm || false,
      confirmMessage: action.confirmMessage || null,
      icon: action.icon || null
    };
  }

  /**
   * Get all action metadata for a model
   * @param {string} modelName - Model name
   * @returns {Array<Object>} Action metadata array
   */
  getAllMetadata(modelName) {
    const actionNames = this.getAll(modelName);
    return actionNames.map(name => this.getMetadata(modelName, name));
  }
}

module.exports = BulkActionRegistry;
