/**
 * ConfigValidator - Validates model configuration against schema
 */

const { CONFIG_SCHEMA } = require('./ConfigSchema');
const { ValidationError } = require('../errors');

class ConfigValidator {
  /**
   * Validate configuration object
   * @param {Object} config - Configuration to validate
   * @param {string} modelName - Model name (for error messages)
   * @returns {Object} Validation result { valid: boolean, errors: [] }
   */
  validate(config, modelName = 'Unknown') {
    const errors = [];

    if (!config || typeof config !== 'object') {
      return {
        valid: false,
        errors: ['Configuration must be an object']
      };
    }

    // Validate each config key
    for (const [key, value] of Object.entries(config)) {
      const schema = CONFIG_SCHEMA[key];

      // Check if key is valid
      if (!schema) {
        errors.push(`Unknown configuration key: ${key}`);
        continue;
      }

      // Validate value type
      const typeError = this.validateType(key, value, schema);
      if (typeError) {
        errors.push(typeError);
        continue;
      }

      // Validate constraints
      const constraintError = this.validateConstraints(key, value, schema);
      if (constraintError) {
        errors.push(constraintError);
      }

      // Validate nested schema (for objects)
      if (schema.type === 'object' && schema.schema) {
        const nestedErrors = this.validateNestedSchema(key, value, schema.schema);
        errors.push(...nestedErrors);
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate value type
   */
  validateType(key, value, schema) {
    const { type, items } = schema;

    if (value === null || value === undefined) {
      return null; // Allow null/undefined (will use default)
    }

    switch (type) {
      case 'string':
        if (typeof value !== 'string') {
          return `${key} must be a string`;
        }
        break;

      case 'number':
        if (typeof value !== 'number' || isNaN(value)) {
          return `${key} must be a number`;
        }
        break;

      case 'boolean':
        if (typeof value !== 'boolean') {
          return `${key} must be a boolean`;
        }
        break;

      case 'array':
        if (!Array.isArray(value)) {
          return `${key} must be an array`;
        }
        // Validate array items
        if (items) {
          for (let i = 0; i < value.length; i++) {
            if (typeof value[i] !== items) {
              return `${key}[${i}] must be a ${items}`;
            }
          }
        }
        break;

      case 'object':
        if (typeof value !== 'object' || Array.isArray(value)) {
          return `${key} must be an object`;
        }
        break;

      default:
        return `Unknown type for ${key}: ${type}`;
    }

    return null;
  }

  /**
   * Validate constraints (min, max, etc.)
   */
  validateConstraints(key, value, schema) {
    if (value === null || value === undefined) {
      return null;
    }

    // Min constraint
    if (schema.min !== undefined && value < schema.min) {
      return `${key} must be at least ${schema.min}`;
    }

    // Max constraint
    if (schema.max !== undefined && value > schema.max) {
      return `${key} must be at most ${schema.max}`;
    }

    return null;
  }

  /**
   * Validate nested schema (for objects)
   */
  validateNestedSchema(parentKey, value, nestedSchema) {
    const errors = [];

    for (const [key, val] of Object.entries(value)) {
      const schema = nestedSchema[key];

      // Allow unknown keys in nested objects (flexible)
      if (!schema) {
        continue;
      }

      const typeError = this.validateType(`${parentKey}.${key}`, val, schema);
      if (typeError) {
        errors.push(typeError);
      }
    }

    return errors;
  }

  /**
   * Validate and throw if invalid
   */
  validateOrThrow(config, modelName = 'Unknown') {
    const result = this.validate(config, modelName);

    if (!result.valid) {
      throw new ValidationError(
        `Invalid configuration for model "${modelName}"`,
        { errors: result.errors }
      );
    }

    return true;
  }

  /**
   * Validate field names against model metadata
   */
  validateFieldNames(config, metadata) {
    const errors = [];
    
    // Get valid field names from metadata (handle both object and array formats)
    let validFields;
    if (typeof metadata.fields === 'object' && !Array.isArray(metadata.fields)) {
      // Object format: { field1: { type: 'STRING' }, ... }
      validFields = new Set(Object.keys(metadata.fields));
    } else if (Array.isArray(metadata.fields)) {
      // Array format: [{ name: 'field1', type: 'STRING' }, ...]
      validFields = new Set(metadata.fields.map(f => f.name));
    } else {
      // No fields metadata available
      return errors;
    }

    // Check listDisplay fields
    if (config.listDisplay) {
      for (const field of config.listDisplay) {
        if (!validFields.has(field)) {
          errors.push(`listDisplay: Unknown field "${field}"`);
        }
      }
    }

    // Check searchFields
    if (config.searchFields) {
      for (const field of config.searchFields) {
        if (!validFields.has(field)) {
          errors.push(`searchFields: Unknown field "${field}"`);
        }
      }
    }

    // Check filterFields
    if (config.filterFields) {
      for (const field of config.filterFields) {
        if (!validFields.has(field)) {
          errors.push(`filterFields: Unknown field "${field}"`);
        }
      }
    }

    // Check sortableFields
    if (config.sortableFields) {
      for (const field of config.sortableFields) {
        if (!validFields.has(field)) {
          errors.push(`sortableFields: Unknown field "${field}"`);
        }
      }
    }

    // Check readonlyFields
    if (config.readonlyFields) {
      for (const field of config.readonlyFields) {
        if (!validFields.has(field)) {
          errors.push(`readonlyFields: Unknown field "${field}"`);
        }
      }
    }

    // Check hiddenFields
    if (config.hiddenFields) {
      for (const field of config.hiddenFields) {
        if (!validFields.has(field)) {
          errors.push(`hiddenFields: Unknown field "${field}"`);
        }
      }
    }

    // Check defaultSort
    if (config.defaultSort) {
      const sortField = config.defaultSort.replace(/^-/, '');
      if (!validFields.has(sortField)) {
        errors.push(`defaultSort: Unknown field "${sortField}"`);
      }
    }

    return errors;
  }
}

module.exports = ConfigValidator;
