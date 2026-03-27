const { QueryError } = require('../errors');

/**
 * Filter Parser - Converts filter parameters to ORM-specific where clauses
 */
class FilterParser {
  constructor(adapter) {
    this.adapter = adapter;
    this.operators = {
      eq: '=',
      ne: '!=',
      gt: '>',
      gte: '>=',
      lt: '<',
      lte: '<=',
      like: 'LIKE',
      in: 'IN',
      notIn: 'NOT IN',
      between: 'BETWEEN',
      isNull: 'IS NULL',
      isNotNull: 'IS NOT NULL'
    };
  }

  /**
   * Parse filter object into where clause
   * @param {Object} filters - Filter object { field: value } or { field: { operator: value } }
   * @param {Object} modelMetadata - Model metadata for validation
   * @param {Object} modelConfig - Model configuration (optional, for filterFields validation)
   * @returns {Object} ORM-specific where clause
   */
  parse(filters, modelMetadata, modelConfig = null) {
    if (!filters || typeof filters !== 'object') {
      return {};
    }

    const where = {};

    for (const [field, condition] of Object.entries(filters)) {
      // Validate field exists in model
      if (!this.isValidField(field, modelMetadata, modelConfig)) {
        throw new QueryError(`Invalid filter field: ${field}`);
      }

      // Simple equality: { name: 'John' }
      if (typeof condition !== 'object' || condition === null) {
        where[field] = this.normalizeValue(condition, field, modelMetadata);
        continue;
      }

      // Operator-based: { age: { gt: 18 } }
      where[field] = this.parseCondition(condition, field, modelMetadata);
    }

    return where;
  }

  /**
   * Parse a single condition
   */
  parseCondition(condition, field, modelMetadata) {
    const parsed = {};

    for (const [operator, value] of Object.entries(condition)) {
      if (!this.operators[operator]) {
        throw new QueryError(`Invalid operator: ${operator} for field ${field}`);
      }

      // Map to ORM-specific operator
      const ormOperator = this.adapter.mapOperator(operator);
      parsed[ormOperator] = this.normalizeValue(value, field, modelMetadata);
    }

    return parsed;
  }

  /**
   * Normalize value based on field type
   * Converts string representations to proper types (e.g., 'true' -> true)
   */
  normalizeValue(value, field, modelMetadata) {
    // If no metadata, return as-is
    if (!modelMetadata || !modelMetadata.fields) {
      return this.convertBooleanStrings(value);
    }

    // Find field metadata
    const fieldMeta = Array.isArray(modelMetadata.fields)
      ? modelMetadata.fields.find(f => (typeof f === 'string' ? f : f.name) === field)
      : null;

    // If no field metadata found, try basic conversion
    if (!fieldMeta) {
      return this.convertBooleanStrings(value);
    }

    // Get field type
    const fieldType = typeof fieldMeta === 'object' ? fieldMeta.type : null;

    // Convert based on type
    if (fieldType === 'BOOLEAN' || fieldType === 'boolean') {
      return this.convertToBoolean(value);
    }

    if (fieldType === 'INTEGER' || fieldType === 'BIGINT' || fieldType === 'number') {
      const num = parseInt(value, 10);
      return isNaN(num) ? value : num;
    }

    if (fieldType === 'FLOAT' || fieldType === 'DOUBLE' || fieldType === 'DECIMAL') {
      const num = parseFloat(value);
      return isNaN(num) ? value : num;
    }

    // Default: try boolean conversion for common boolean strings
    return this.convertBooleanStrings(value);
  }

  /**
   * Convert string boolean values to actual booleans
   */
  convertBooleanStrings(value) {
    if (typeof value === 'string') {
      const lower = value.toLowerCase();
      if (lower === 'true' || lower === '1' || lower === 'yes') {
        return true;
      }
      if (lower === 'false' || lower === '0' || lower === 'no') {
        return false;
      }
    }
    return value;
  }

  /**
   * Convert value to boolean
   */
  convertToBoolean(value) {
    if (typeof value === 'boolean') {
      return value;
    }
    if (typeof value === 'string') {
      const lower = value.toLowerCase();
      if (lower === 'true' || lower === '1' || lower === 'yes') {
        return true;
      }
      if (lower === 'false' || lower === '0' || lower === 'no') {
        return false;
      }
    }
    if (typeof value === 'number') {
      return value !== 0;
    }
    return Boolean(value);
  }

  /**
   * Validate field exists in model
   * Strategy: Only allow fields that actually exist in the model schema
   * This prevents SQL errors when filtering by non-existent fields
   */
  isValidField(field, modelMetadata, modelConfig = null) {
    // If no metadata at all, reject the field (safer default)
    if (!modelMetadata) {
      return false;
    }

    // Check if field exists in model fields (primary validation)
    if (modelMetadata.fields) {
      // Handle array of field objects or field names
      if (Array.isArray(modelMetadata.fields)) {
        const fieldExists = modelMetadata.fields.some(f => {
          if (typeof f === 'string') return f === field;
          if (typeof f === 'object' && f.name) return f.name === field;
          return false;
        });
        if (fieldExists) return true;
      }
      
      // Handle object map of fields (Sequelize rawAttributes format)
      if (typeof modelMetadata.fields === 'object' && !Array.isArray(modelMetadata.fields)) {
        if (field in modelMetadata.fields) return true;
      }
    }

    // Field doesn't exist in model - reject it
    return false;
  }

  /**
   * Parse array of filters with AND/OR logic
   * @param {Array} filterArray - Array of filter objects
   * @param {string} logic - 'AND' or 'OR'
   */
  parseArray(filterArray, logic = 'AND', modelMetadata) {
    if (!Array.isArray(filterArray) || filterArray.length === 0) {
      return {};
    }

    const conditions = filterArray.map(filter => this.parse(filter, modelMetadata));
    
    return this.adapter.combineConditions(conditions, logic);
  }
}

module.exports = FilterParser;
