/**
 * FieldCustomizer - Field customization engine
 */

const { ValidationError } = require('../errors');

class FieldCustomizer {
  constructor(widgetRegistry, configManager) {
    this.widgetRegistry = widgetRegistry;
    this.configManager = configManager;
  }

  /**
   * Get field configuration for a model
   * @param {string} modelName - Model name
   * @param {string} fieldName - Field name
   * @returns {Object} Field configuration
   */
  getFieldConfig(modelName, fieldName) {
    const config = this.configManager.getConfig(modelName);
    
    // Get field-specific config
    const fieldConfig = config.fields?.[fieldName] || {};
    
    // Default widget based on field type (if not specified)
    if (!fieldConfig.widget) {
      fieldConfig.widget = 'text';
    }
    
    return fieldConfig;
  }

  /**
   * Render a field
   * @param {string} modelName - Model name
   * @param {string} fieldName - Field name
   * @param {*} value - Current value
   * @param {Object} metadata - Field metadata
   * @returns {Object} Rendered field data
   */
  renderField(modelName, fieldName, value, metadata = {}) {
    // Get field configuration
    const fieldConfig = this.getFieldConfig(modelName, fieldName);
    
    // Get widget
    const widget = this.widgetRegistry.get(fieldConfig.widget);
    
    // Validate widget options
    const optionsValidation = this.widgetRegistry.validateOptions(
      fieldConfig.widget,
      fieldConfig.options || {}
    );
    
    if (!optionsValidation.valid) {
      throw new ValidationError(
        `Invalid widget options for field "${fieldName}"`,
        { errors: optionsValidation.errors }
      );
    }
    
    // Render widget
    const rendered = widget.render(fieldName, value, fieldConfig.options || {});
    
    // Add metadata
    return {
      ...rendered,
      label: this._getFieldLabel(modelName, fieldName, metadata),
      helpText: fieldConfig.helpText || metadata.helpText || null,
      widget: fieldConfig.widget
    };
  }

  /**
   * Validate a field value
   * @param {string} modelName - Model name
   * @param {string} fieldName - Field name
   * @param {*} value - Value to validate
   * @returns {Object} Validation result { valid, errors }
   */
  validateField(modelName, fieldName, value) {
    // Get field configuration
    const fieldConfig = this.getFieldConfig(modelName, fieldName);
    
    // Get widget
    const widget = this.widgetRegistry.get(fieldConfig.widget);
    
    // Validate using widget
    return widget.validate(value, fieldConfig.options || {});
  }

  /**
   * Normalize a field value
   * @param {string} modelName - Model name
   * @param {string} fieldName - Field name
   * @param {*} value - Value to normalize
   * @returns {*} Normalized value
   */
  normalizeField(modelName, fieldName, value) {
    // Get field configuration
    const fieldConfig = this.getFieldConfig(modelName, fieldName);
    
    // Get widget
    const widget = this.widgetRegistry.get(fieldConfig.widget);
    
    // Normalize using widget
    if (widget.normalize) {
      return widget.normalize(value, fieldConfig.options || {});
    }
    
    return value;
  }

  /**
   * Render all fields for a model
   * @param {string} modelName - Model name
   * @param {Object} data - Current data
   * @param {Object} metadata - Model metadata
   * @returns {Array} Rendered fields
   */
  renderAllFields(modelName, data = {}, metadata = {}) {
    const config = this.configManager.getConfig(modelName);
    const fields = [];
    
    // Get all field names from metadata
    const fieldNames = metadata.fields?.map(f => f.name) || [];
    
    // Filter out hidden fields
    const visibleFields = fieldNames.filter(
      name => !config.hiddenFields.includes(name)
    );
    
    // Render each field
    for (const fieldName of visibleFields) {
      const fieldMetadata = metadata.fields?.find(f => f.name === fieldName) || {};
      
      try {
        const rendered = this.renderField(
          modelName,
          fieldName,
          data[fieldName],
          fieldMetadata
        );
        
        // Add readonly flag
        rendered.readonly = config.readonlyFields.includes(fieldName);
        
        fields.push(rendered);
      } catch (error) {
        // Log error but continue rendering other fields
        console.error(`Error rendering field ${fieldName}:`, error.message);
      }
    }
    
    return fields;
  }

  /**
   * Validate all fields for a model
   * @param {string} modelName - Model name
   * @param {Object} data - Data to validate
   * @returns {Object} Validation result { valid, errors }
   */
  validateAllFields(modelName, data = {}) {
    const errors = {};
    let valid = true;
    
    // Validate each field
    for (const [fieldName, value] of Object.entries(data)) {
      try {
        const result = this.validateField(modelName, fieldName, value);
        
        if (!result.valid) {
          errors[fieldName] = result.errors;
          valid = false;
        }
      } catch (error) {
        // Skip validation for fields without widgets
        continue;
      }
    }
    
    return { valid, errors };
  }

  /**
   * Normalize all fields for a model
   * @param {string} modelName - Model name
   * @param {Object} data - Data to normalize
   * @returns {Object} Normalized data
   */
  normalizeAllFields(modelName, data = {}) {
    const normalized = {};
    
    // Normalize each field
    for (const [fieldName, value] of Object.entries(data)) {
      try {
        normalized[fieldName] = this.normalizeField(modelName, fieldName, value);
      } catch (error) {
        // Keep original value if normalization fails
        normalized[fieldName] = value;
      }
    }
    
    return normalized;
  }

  /**
   * Get field label
   * @param {string} modelName - Model name
   * @param {string} fieldName - Field name
   * @param {Object} metadata - Field metadata
   * @returns {string} Field label
   * @private
   */
  _getFieldLabel(modelName, fieldName, metadata) {
    // Try to get label from config
    const configLabel = this.configManager.getFieldLabel(modelName, fieldName);
    if (configLabel !== fieldName) {
      return configLabel;
    }
    
    // Try to get label from metadata
    if (metadata.label) {
      return metadata.label;
    }
    
    // Generate label from field name
    return this._generateLabel(fieldName);
  }

  /**
   * Generate label from field name
   * @param {string} fieldName - Field name
   * @returns {string} Generated label
   * @private
   */
  _generateLabel(fieldName) {
    // Convert camelCase or snake_case to Title Case
    return fieldName
      .replace(/([A-Z])/g, ' $1')
      .replace(/_/g, ' ')
      .replace(/^./, str => str.toUpperCase())
      .trim();
  }
}

module.exports = FieldCustomizer;
