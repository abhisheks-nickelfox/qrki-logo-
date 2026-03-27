const { QueryError } = require('../errors');

/**
 * Sort Parser - Converts sort parameters to ORM-specific order clauses
 */
class SortParser {
  constructor(adapter) {
    this.adapter = adapter;
  }

  /**
   * Parse sort parameter into order clause
   * @param {string|Array|Object} sort - Sort specification
   * @param {Object} modelMetadata - Model metadata for validation
   * @returns {Array} ORM-specific order clause
   */
  parse(sort, modelMetadata) {
    if (!sort) {
      return [];
    }

    // String format: "name" or "-name" or "name,-createdAt"
    if (typeof sort === 'string') {
      return this.parseString(sort, modelMetadata);
    }

    // Array format: ["name", "ASC"] or [["name", "ASC"], ["createdAt", "DESC"]]
    if (Array.isArray(sort)) {
      return this.parseArray(sort, modelMetadata);
    }

    // Object format: { name: "ASC", createdAt: "DESC" }
    if (typeof sort === 'object') {
      return this.parseObject(sort, modelMetadata);
    }

    throw new QueryError('Invalid sort format');
  }

  /**
   * Parse string format: "name,-createdAt"
   */
  parseString(sort, modelMetadata) {
    const fields = sort.split(',').map(s => s.trim());
    const order = [];

    for (const field of fields) {
      const isDesc = field.startsWith('-');
      const fieldName = isDesc ? field.substring(1) : field;

      this.validateField(fieldName, modelMetadata);

      order.push([fieldName, isDesc ? 'DESC' : 'ASC']);
    }

    return order;
  }

  /**
   * Parse array format
   */
  parseArray(sort, modelMetadata) {
    // Single field: ["name", "ASC"]
    if (sort.length === 2 && typeof sort[0] === 'string' && typeof sort[1] === 'string') {
      this.validateField(sort[0], modelMetadata);
      this.validateDirection(sort[1]);
      return [sort];
    }

    // Multiple fields: [["name", "ASC"], ["createdAt", "DESC"]]
    return sort.map(item => {
      if (!Array.isArray(item) || item.length !== 2) {
        throw new QueryError('Invalid sort array format');
      }

      this.validateField(item[0], modelMetadata);
      this.validateDirection(item[1]);

      return item;
    });
  }

  /**
   * Parse object format: { name: "ASC", createdAt: "DESC" }
   */
  parseObject(sort, modelMetadata) {
    const order = [];

    for (const [field, direction] of Object.entries(sort)) {
      this.validateField(field, modelMetadata);
      this.validateDirection(direction);
      order.push([field, direction.toUpperCase()]);
    }

    return order;
  }

  /**
   * Validate field exists in model
   */
  validateField(field, modelMetadata) {
    if (!modelMetadata || !modelMetadata.fields) {
      return true; // Skip validation if no metadata
    }

    let exists = false;
    
    // Handle object format: { field1: { type: 'STRING' }, ... }
    if (typeof modelMetadata.fields === 'object' && !Array.isArray(modelMetadata.fields)) {
      exists = modelMetadata.fields.hasOwnProperty(field);
    } else if (Array.isArray(modelMetadata.fields)) {
      // Handle array format: [{ name: 'field1', type: 'STRING' }, ...]
      exists = modelMetadata.fields.some(f => f.name === field);
    }
    
    if (!exists) {
      throw new QueryError(`Invalid sort field: ${field}`);
    }

    return true;
  }

  /**
   * Validate sort direction
   */
  validateDirection(direction) {
    const normalized = direction.toUpperCase();
    if (!['ASC', 'DESC'].includes(normalized)) {
      throw new QueryError(`Invalid sort direction: ${direction}. Must be ASC or DESC`);
    }
    return true;
  }
}

module.exports = SortParser;
