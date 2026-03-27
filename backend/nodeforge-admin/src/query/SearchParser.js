const { QueryError } = require('../errors');

/**
 * Search Parser - Converts search parameters to ORM-specific search queries
 */
class SearchParser {
  constructor(adapter) {
    this.adapter = adapter;
  }

  /**
   * Parse search query
   * @param {string} searchTerm - Search term
   * @param {Array} searchFields - Fields to search in
   * @param {Object} modelMetadata - Model metadata
   * @returns {Object} ORM-specific search clause
   */
  parse(searchTerm, searchFields, modelMetadata) {
    if (!searchTerm || !searchFields || searchFields.length === 0) {
      return null;
    }

    // Validate search fields
    try {
      this.validateSearchFields(searchFields, modelMetadata);
    } catch (error) {
      throw error;
    }

    // Build OR conditions for each search field
    const conditions = searchFields.map(field => {
      return this.buildSearchCondition(field, searchTerm, modelMetadata);
    });

    // Filter out null conditions
    const validConditions = conditions.filter(c => c !== null);

    if (validConditions.length === 0) {
      return null;
    }

    // Combine with OR logic
    const result = this.adapter.combineConditions(validConditions, 'OR');
    return result;
  }

  /**
   * Build search condition for a single field
   */
  buildSearchCondition(field, searchTerm, modelMetadata) {
    const fieldMeta = this.getFieldMetadata(field, modelMetadata);

    // Handle different field types
    if (fieldMeta) {
      switch (fieldMeta.type) {
        case 'STRING':
        case 'TEXT':
          return this.adapter.buildLikeCondition(field, searchTerm, {
            caseInsensitive: true
          });

        case 'INTEGER':
        case 'BIGINT':
        case 'FLOAT':
        case 'DECIMAL':
          // Try to parse as number
          const num = parseFloat(searchTerm);
          if (!isNaN(num)) {
            return { [field]: num };
          }
          return null;

        case 'BOOLEAN':
          return this.parseBooleanSearch(field, searchTerm);

        case 'UUID':
          // Enhanced: Support partial UUID search
          return this.adapter.buildLikeCondition(field, searchTerm, {
            caseInsensitive: true
          });

        default:
          // Default to LIKE search
          return this.adapter.buildLikeCondition(field, searchTerm, {
            caseInsensitive: true
          });
      }
    }

    // Fallback to LIKE search
    return this.adapter.buildLikeCondition(field, searchTerm, {
      caseInsensitive: true
    });
  }

  /**
   * Parse boolean search with multiple variations
   * @param {string} field - Field name
   * @param {string} searchTerm - Search term
   * @returns {Object|null} Boolean search condition or null
   */
  parseBooleanSearch(field, searchTerm) {
    const term = searchTerm.toLowerCase().trim();
    
    // True variations
    if (['true', '1', 'yes', 'y', 'on'].includes(term)) {
      return { [field]: true };
    }
    
    // False variations
    if (['false', '0', 'no', 'n', 'off'].includes(term)) {
      return { [field]: false };
    }
    
    // Invalid boolean search
    return null;
  }

  /**
   * Validate search fields exist in model
   */
  validateSearchFields(searchFields, modelMetadata) {
    if (!modelMetadata || !modelMetadata.fields) {
      return true; // Skip validation if no metadata
    }

    for (const field of searchFields) {
      let exists = false;
      
      // Handle object format: { field1: { type: 'STRING' }, ... }
      if (typeof modelMetadata.fields === 'object' && !Array.isArray(modelMetadata.fields)) {
        exists = modelMetadata.fields.hasOwnProperty(field);
      } else if (Array.isArray(modelMetadata.fields)) {
        // Handle array format: [{ name: 'field1', type: 'STRING' }, ...]
        exists = modelMetadata.fields.some(f => f.name === field);
      }
      
      if (!exists) {
        throw new QueryError(`Invalid search field: ${field}`);
      }
    }

    return true;
  }

  /**
   * Get field metadata
   */
  getFieldMetadata(field, modelMetadata) {
    if (!modelMetadata || !modelMetadata.fields) {
      return null;
    }

    // Handle object format: { field1: { type: 'STRING' }, ... }
    if (typeof modelMetadata.fields === 'object' && !Array.isArray(modelMetadata.fields)) {
      return modelMetadata.fields[field] || null;
    }

    // Handle array format: [{ name: 'field1', type: 'STRING' }, ...]
    if (Array.isArray(modelMetadata.fields)) {
      return modelMetadata.fields.find(f => f.name === field) || null;
    }

    return null;
  }

  /**
   * Parse advanced search with field-specific queries
   * Format: { name: "John", age: { gt: 18 } }
   */
  parseAdvanced(searchQuery, modelMetadata) {
    if (!searchQuery || typeof searchQuery !== 'object') {
      return null;
    }

    const conditions = [];

    for (const [field, value] of Object.entries(searchQuery)) {
      this.validateSearchFields([field], modelMetadata);

      if (typeof value === 'object' && value !== null) {
        // Operator-based search
        conditions.push(this.buildOperatorCondition(field, value));
      } else {
        // Simple equality
        conditions.push({ [field]: value });
      }
    }

    return this.adapter.combineConditions(conditions, 'AND');
  }

  /**
   * Build operator-based condition
   */
  buildOperatorCondition(field, operators) {
    const condition = {};

    for (const [op, value] of Object.entries(operators)) {
      const ormOp = this.adapter.mapOperator(op);
      condition[field] = { ...condition[field], [ormOp]: value };
    }

    return condition;
  }
}

module.exports = SearchParser;
