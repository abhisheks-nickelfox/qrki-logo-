/**
 * ModelRegistry - Stores and manages registered models
 */

class ModelRegistry {
  constructor() {
    this.models = new Map();
    this.metadata = new Map();
    this.config = new Map();
  }

  /**
   * Register a model
   * @param {Object} model - Sequelize model
   * @param {Object} [options] - Registration options
   * @param {Array<string>} [options.listDisplay] - Fields to display in list view
   * @param {Array<string>} [options.searchFields] - Fields to search
   * @param {Array<string>} [options.readonlyFields] - Read-only fields
   * @param {Array<string>} [options.excludeFields] - Fields to exclude
   * @param {string} [options.ordering] - Default ordering field
   */
  register(model, options = {}) {
    const modelName = model.name;
    
    if (this.models.has(modelName)) {
      throw new Error(`Model "${modelName}" is already registered`);
    }

    this.models.set(modelName, model);
    this.config.set(modelName, {
      listDisplay: options.listDisplay || null,
      searchFields: options.searchFields || [],
      readonlyFields: options.readonlyFields || [],
      excludeFields: options.excludeFields || [],
      ordering: options.ordering || null,
      ...options
    });

    console.log(`✅ Registered model: ${modelName}`);
  }

  /**
   * Get a registered model
   * @param {string} modelName - Model name
   * @returns {Object|null} Sequelize model
   */
  getModel(modelName) {
    return this.models.get(modelName) || null;
  }

  /**
   * Get all registered models
   * @returns {Map} All models
   */
  getAllModels() {
    return this.models;
  }

  /**
   * Get all registered models as object (for compatibility)
   * @returns {Object} All models as object
   */
  getAll() {
    const result = {};
    for (const [name, model] of this.models.entries()) {
      result[name] = model;
    }
    return result;
  }

  /**
   * Get model configuration (case-insensitive)
   * @param {string} modelName - Model name
   * @returns {Object|null} Model configuration
   */
  getConfig(modelName) {
    // First try exact match
    let config = this.config.get(modelName);
    
    // If not found, try case-insensitive match
    if (!config) {
      const modelNameLower = modelName.toLowerCase();
      for (const [key, value] of this.config.entries()) {
        if (key.toLowerCase() === modelNameLower) {
          return value;
        }
      }
    }
    
    return config || null;
  }

  /**
   * Store normalized metadata for a model
   * @param {string} modelName - Model name
   * @param {Object} metadata - Normalized metadata
   */
  setMetadata(modelName, metadata) {
    this.metadata.set(modelName, metadata);
  }

  /**
   * Get normalized metadata for a model (case-insensitive)
   * @param {string} modelName - Model name
   * @returns {Object|null} Normalized metadata
   */
  getMetadata(modelName) {
    // First try exact match
    let metadata = this.metadata.get(modelName);
    
    // If not found, try case-insensitive match
    if (!metadata) {
      const modelNameLower = modelName.toLowerCase();
      for (const [key, value] of this.metadata.entries()) {
        if (key.toLowerCase() === modelNameLower) {
          return value;
        }
      }
    }
    
    return metadata || null;
  }

  /**
   * Check if a model is registered
   * @param {string} modelName - Model name
   * @returns {boolean}
   */
  has(modelName) {
    return this.models.has(modelName);
  }

  /**
   * Get all model names
   * @returns {Array<string>}
   */
  getModelNames() {
    return Array.from(this.models.keys());
  }

  /**
   * Get count of registered models
   * @returns {number}
   */
  count() {
    return this.models.size;
  }

  /**
   * Clear all registered models (for testing)
   */
  clear() {
    this.models.clear();
    this.metadata.clear();
    this.config.clear();
  }
}

module.exports = ModelRegistry;
