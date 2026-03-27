const FieldNameNormalizer = require('../utils/FieldNameNormalizer');

/**
 * Data Normalizer
 * Ensures consistent data structures across different ORMs
 */
class DataNormalizer {
  /**
   * Normalize fields to always return an object (never array)
   * @param {Object|Array} fields - Raw field definitions
   * @param {string} adapterType - ORM adapter type
   * @param {Object} options - Normalization options
   * @param {Object} options.fieldNaming - Field naming configuration
   * @returns {Object} Normalized fields with enhanced metadata
   */
  static normalizeFields(fields, adapterType = 'unknown', options = {}) {
    if (!fields) {
      return {};
    }

    let normalizedFields = fields;

    // Convert array to object if needed
    if (Array.isArray(fields)) {
      normalizedFields = this.arrayToObject(fields, 'name');
    } else if (typeof fields !== 'object') {
      console.warn(`[DataNormalizer] Unexpected fields type: ${typeof fields}`);
      return {};
    }

    // Initialize field name normalizer if enabled
    const fieldNormalizer = new FieldNameNormalizer(options.fieldNaming);

    // Process each field to detect foreign keys and add metadata
    const processedFields = {};
    
    for (const [originalFieldName, fieldDef] of Object.entries(normalizedFields)) {
      // Normalize field name if enabled
      const normalizedFieldName = fieldNormalizer.normalize(originalFieldName);
      
      processedFields[normalizedFieldName] = {
        name: normalizedFieldName,
        originalName: originalFieldName, // Preserve original for database queries
        type: this.normalizeFieldType(fieldDef, adapterType),
        primaryKey: fieldDef.primaryKey || false,
        autoIncrement: fieldDef.autoIncrement || false,
        allowNull: fieldDef.allowNull !== false,
        unique: fieldDef.unique || false,
        defaultValue: fieldDef.defaultValue,
        // Detect foreign key fields
        isForeignKey: this.isForeignKeyField(fieldDef),
        // Ensure widget is set
        widget: fieldDef.widget || this.getDefaultWidget(fieldDef),
        // Additional metadata
        ...fieldDef
      };
    }

    return processedFields;
  }

  /**
   * Normalize field type to consistent format
   * @param {Object} fieldDef - Field definition
   * @param {string} adapterType - ORM adapter type
   * @returns {string} Normalized field type
   */
  static normalizeFieldType(fieldDef, adapterType) {
    if (!fieldDef) return 'STRING';

    // Handle Sequelize field types
    if (adapterType.includes('Sequelize')) {
      // Handle complex type objects
      if (fieldDef.type && typeof fieldDef.type === 'object') {
        return fieldDef.type.key || fieldDef.type.constructor?.name || 'STRING';
      }
      
      // Handle string type names
      if (typeof fieldDef.type === 'string') {
        return fieldDef.type.toUpperCase();
      }
    }

    // Fallback to direct type or STRING
    return fieldDef.type || 'STRING';
  }

  /**
   * Detect if a field is a foreign key
   */
  static isForeignKeyField(fieldDef) {
    // Check for references property (Sequelize)
    if (fieldDef.references && fieldDef.references.model) {
      return true;
    }

    // Check for field name patterns (ends with Id, _id)
    if (fieldDef.fieldName || fieldDef.name) {
      const fieldName = fieldDef.fieldName || fieldDef.name;
      if (fieldName.endsWith('Id') || fieldName.endsWith('_id')) {
        return true;
      }
    }

    return false;
  }

  /**
   * Get default widget for a field based on its properties
   */
  static getDefaultWidget(fieldDef) {
    // If widget is already set, use it
    if (fieldDef.widget) {
      return fieldDef.widget;
    }

    // Foreign key fields should use select widget
    if (this.isForeignKeyField(fieldDef)) {
      return 'relation';
    }

    // Boolean fields
    if (fieldDef.type === 'BOOLEAN' || fieldDef.type?.key === 'BOOLEAN') {
      return 'checkbox';
    }

    // Date fields
    if (fieldDef.type === 'DATE' || fieldDef.type === 'DATEONLY' || 
        fieldDef.type?.key === 'DATE' || fieldDef.type?.key === 'DATEONLY') {
      return 'date';
    }

    // Number fields
    if (fieldDef.type === 'INTEGER' || fieldDef.type === 'FLOAT' || fieldDef.type === 'DECIMAL' ||
        fieldDef.type?.key === 'INTEGER' || fieldDef.type?.key === 'FLOAT' || fieldDef.type?.key === 'DECIMAL') {
      return 'number';
    }

    // Text fields (default)
    return 'text';
  }

  /**
   * Normalize relations to always return an object (never array)
   */
  static normalizeRelations(relations, adapterType = 'unknown') {
    if (!relations) {
      return {};
    }

    // Already an object
    if (!Array.isArray(relations) && typeof relations === 'object') {
      return relations;
    }

    // Convert array to object
    if (Array.isArray(relations)) {
      return this.arrayToObject(relations, 'name');
    }

    console.warn(`[DataNormalizer] Unexpected relations type: ${typeof relations}`);
    return {};
  }

  /**
   * Normalize a single record to plain object
   */
  static normalizeRecord(record, adapterType = 'unknown') {
    if (!record) {
      return null;
    }

    // Handle Sequelize instances
    if (record && typeof record.toJSON === 'function') {
      return record.toJSON();
    }

    // Handle Sequelize dataValues
    if (record && record.dataValues) {
      return record.dataValues;
    }

    // Handle TypeORM entities (class instances)
    if (record && record.constructor && record.constructor.name !== 'Object') {
      return { ...record };
    }

    // Already a plain object
    if (typeof record === 'object') {
      return record;
    }

    return record;
  }

  /**
   * Normalize array of records
   */
  static normalizeRecords(records, adapterType = 'unknown') {
    if (!Array.isArray(records)) {
      console.warn(`[DataNormalizer] Expected array of records, got ${typeof records}`);
      return [];
    }

    return records.map(record => this.normalizeRecord(record, adapterType));
  }

  /**
   * Convert array to object using specified key
   */
  static arrayToObject(array, keyField = 'name') {
    if (!Array.isArray(array)) {
      return array;
    }

    const result = {};
    array.forEach(item => {
      if (item && typeof item === 'object') {
        const key = item[keyField] || item.name || item.id;
        if (key) {
          result[key] = item;
        }
      }
    });

    return result;
  }

  /**
   * Ensure response has correct structure
   */
  static normalizeListResponse(response) {
    // Response should have: { data: [...], total: number, page: number, limit: number }
    if (!response || typeof response !== 'object') {
      return { data: [], total: 0, page: 1, limit: 20 };
    }

    // If response is an array, wrap it
    if (Array.isArray(response)) {
      return {
        data: response,
        total: response.length,
        page: 1,
        limit: response.length
      };
    }

    // Ensure data is an array
    if (!Array.isArray(response.data)) {
      response.data = response.rows || response.results || [];
    }

    // Ensure total exists
    if (typeof response.total !== 'number') {
      response.total = response.count || response.data.length;
    }

    // Ensure page and limit exist
    response.page = response.page || 1;
    response.limit = response.limit || 20;

    return response;
  }

  /**
   * Normalize show/create/update response
   */
  static normalizeSingleResponse(response) {
    // Response should have: { data: {...} }
    if (!response) {
      return { data: null };
    }

    // If response is already wrapped
    if (response.data !== undefined) {
      return response;
    }

    // Wrap the record
    return { data: response };
  }

  /**
   * Validate and normalize schema structure
   */
  static normalizeSchema(schema) {
    if (!schema || typeof schema !== 'object') {
      throw new FrameworkError(
        'Schema must be an object',
        'INVALID_SCHEMA',
        { received: typeof schema }
      );
    }

    const normalized = {};

    Object.keys(schema).forEach(modelName => {
      const modelSchema = schema[modelName];
      
      if (!modelSchema || typeof modelSchema !== 'object') {
        console.warn(`[DataNormalizer] Invalid schema for model '${modelName}'`);
        return;
      }

      normalized[modelName] = {
        ...modelSchema,
        fields: this.normalizeFields(modelSchema.fields),
        relations: this.normalizeRelations(modelSchema.relations)
      };
    });

    return normalized;
  }
}

module.exports = { DataNormalizer };
