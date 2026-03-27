/**
 * ModelConfigManager - Stores and manages model configurations
 */

const ConfigValidator = require('./ConfigValidator');
const ConfigMerger = require('./ConfigMerger');
const { ValidationError } = require('../errors');

class ModelConfigManager {
  constructor() {
    this.configs = new Map(); // modelName -> raw config
    this.mergedCache = new Map(); // modelName -> merged & frozen config (cache)
    this.validator = new ConfigValidator();
    this.merger = new ConfigMerger();
  }

  /**
   * Set configuration for a model
   * @param {string} modelName - Model name
   * @param {Object} config - Configuration object
   * @param {Object} metadata - Model metadata (for field validation)
   */
  setConfig(modelName, config = {}, metadata = null) {
    // Validate configuration structure
    this.validator.validateOrThrow(config, modelName);

    // Validate field names if metadata is provided
    if (metadata) {
      const fieldErrors = this.validator.validateFieldNames(config, metadata);
      if (fieldErrors.length > 0) {
        throw new ValidationError(
          `Invalid field names in configuration for model "${modelName}"`,
          { errors: fieldErrors }
        );
      }
    }

    // Store raw configuration
    this.configs.set(modelName, config);

    // Invalidate cache for this model
    this.mergedCache.delete(modelName);

    // Return merged config (will be cached on first getConfig call)
    return this.getConfig(modelName);
  }

  /**
   * Get configuration for a model (returns immutable frozen copy)
   * @param {string} modelName - Model name
   * @returns {Object} Immutable configuration object
   */
  getConfig(modelName) {
    // Check cache first
    if (this.mergedCache.has(modelName)) {
      return this.mergedCache.get(modelName);
    }

    // Get raw config or use empty object
    const rawConfig = this.configs.get(modelName) || {};

    // Merge with defaults
    const mergedConfig = this.merger.merge(rawConfig);

    // Deep freeze to make immutable
    const frozenConfig = this.deepFreeze(mergedConfig);

    // Cache the frozen config
    this.mergedCache.set(modelName, frozenConfig);

    return frozenConfig;
  }

  /**
   * Deep freeze an object to make it immutable
   * @param {Object} obj - Object to freeze
   * @returns {Object} Frozen object
   */
  deepFreeze(obj) {
    // Freeze the object itself
    Object.freeze(obj);

    // Recursively freeze all properties
    Object.getOwnPropertyNames(obj).forEach(prop => {
      const value = obj[prop];
      
      if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
        this.deepFreeze(value);
      }
    });

    return obj;
  }

  /**
   * Check if model has configuration
   */
  hasConfig(modelName) {
    return this.configs.has(modelName);
  }

  /**
   * Update configuration (merge with existing)
   */
  updateConfig(modelName, updates, metadata = null) {
    const rawConfig = this.configs.get(modelName) || {};
    const merged = this.merger.deepMerge(rawConfig, updates);

    return this.setConfig(modelName, merged, metadata);
  }

  /**
   * Delete configuration for a model
   */
  deleteConfig(modelName) {
    this.configs.delete(modelName);
    this.mergedCache.delete(modelName);
  }

  /**
   * Clear all configurations
   */
  clearAll() {
    this.configs.clear();
    this.mergedCache.clear();
  }

  /**
   * Get all configurations
   */
  getAll() {
    const result = {};
    for (const [modelName, config] of this.configs.entries()) {
      result[modelName] = config;
    }
    return result;
  }

  /**
   * Get configuration for a specific aspect
   */
  getListConfig(modelName) {
    const config = this.getConfig(modelName);
    return {
      listDisplay: config.listDisplay,
      defaultSort: config.defaultSort,
      pageSize: config.pageSize
    };
  }

  getSearchConfig(modelName) {
    const config = this.getConfig(modelName);
    return {
      searchFields: config.searchFields,
      searchableRelations: config.searchableRelations
    };
  }

  getFilterConfig(modelName) {
    const config = this.getConfig(modelName);
    return {
      filterFields: config.filterFields
    };
  }

  getSortConfig(modelName) {
    const config = this.getConfig(modelName);
    return {
      sortableFields: config.sortableFields,
      defaultSort: config.defaultSort
    };
  }

  getFieldVisibility(modelName) {
    const config = this.getConfig(modelName);
    return {
      readonlyFields: config.readonlyFields,
      hiddenFields: config.hiddenFields
    };
  }

  getLabels(modelName) {
    const config = this.getConfig(modelName);
    return config.labels;
  }

  /**
   * Check if a field is readonly
   */
  isFieldReadonly(modelName, fieldName) {
    const config = this.getConfig(modelName);
    return config.readonlyFields.includes(fieldName);
  }

  /**
   * Check if a field is hidden
   */
  isFieldHidden(modelName, fieldName) {
    const config = this.getConfig(modelName);
    return config.hiddenFields.includes(fieldName);
  }

  /**
   * Check if a field is searchable
   */
  isFieldSearchable(modelName, fieldName) {
    const config = this.getConfig(modelName);
    return config.searchFields.includes(fieldName);
  }

  /**
   * Check if a field is filterable
   */
  isFieldFilterable(modelName, fieldName) {
    const config = this.getConfig(modelName);
    return config.filterFields.includes(fieldName);
  }

  /**
   * Check if a field is sortable
   */
  isFieldSortable(modelName, fieldName) {
    const config = this.getConfig(modelName);
    return config.sortableFields.includes(fieldName);
  }

  /**
   * Get field label
   */
  getFieldLabel(modelName, fieldName) {
    const config = this.getConfig(modelName);
    return config.labels.fields[fieldName] || fieldName;
  }

  /**
   * Get model label (singular)
   */
  getModelLabel(modelName, plural = false) {
    const config = this.getConfig(modelName);
    if (plural) {
      return config.labels.plural || `${modelName}s`;
    }
    return config.labels.singular || modelName;
  }

  /**
   * Get field naming configuration for a model
   * @param {string} modelName - Model name
   * @returns {Object} Field naming configuration
   */
  getFieldNamingConfig(modelName) {
    const config = this.getConfig(modelName);
    return config.fieldNaming || {};
  }

  /**
   * Check if field naming is enabled for a model
   * @param {string} modelName - Model name
   * @returns {boolean} True if field naming is enabled
   */
  isFieldNamingEnabled(modelName) {
    const fieldNamingConfig = this.getFieldNamingConfig(modelName);
    return fieldNamingConfig.enabled !== false;
  }

  /**
   * Get custom field mappings for a model
   * @param {string} modelName - Model name
   * @returns {Object} Custom field mappings
   */
  getCustomFieldMappings(modelName) {
    const fieldNamingConfig = this.getFieldNamingConfig(modelName);
    return fieldNamingConfig.customMappings || {};
  }

  /**
   * Export configuration as JSON
   */
  exportConfig(modelName) {
    const config = this.getConfig(modelName);
    return JSON.stringify(config, null, 2);
  }

  /**
   * Import configuration from JSON
   */
  importConfig(modelName, jsonString, metadata = null) {
    try {
      const config = JSON.parse(jsonString);
      return this.setConfig(modelName, config, metadata);
    } catch (error) {
      throw new ValidationError(
        `Failed to import configuration for model "${modelName}"`,
        { error: error.message }
      );
    }
  }
}

module.exports = ModelConfigManager;
