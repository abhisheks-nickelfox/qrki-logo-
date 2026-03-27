/**
 * BaseORMAdapter - Interface for ORM adapters
 * All ORM adapters must implement these methods
 */

class BaseORMAdapter {
  constructor(ormInstance) {
    if (new.target === BaseORMAdapter) {
      throw new Error('BaseORMAdapter is abstract and cannot be instantiated directly');
    }
    this.ormInstance = ormInstance;
  }

  /**
   * Get all models from ORM
   * @returns {Object} Models object
   */
  getModels() {
    throw new Error('getModels() must be implemented');
  }

  /**
   * Get model name
   * @param {Object} model - Model instance
   * @returns {string} Model name
   */
  getModelName(model) {
    throw new Error('getModelName() must be implemented');
  }

  /**
   * Get field metadata from model
   * @param {Object} model - Model instance
   * @returns {Object} Field metadata
   */
  getFields(model) {
    throw new Error('getFields() must be implemented');
  }

  /**
   * Get relationships from model
   * @param {Object} model - Model instance
   * @returns {Array} Relationships
   */
  getRelations(model) {
    throw new Error('getRelations() must be implemented');
  }

  /**
   * Create a new record
   * @param {Object} model - Model instance
   * @param {Object} data - Data to create
   * @returns {Promise<Object>} Created record
   */
  async create(model, data) {
    throw new Error('create() must be implemented');
  }

  /**
   * Find all records with options
   * @param {Object} model - Model instance
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Query result with pagination
   */
  async findAll(model, options = {}) {
    throw new Error('findAll() must be implemented');
  }

  /**
   * Find record by ID
   * @param {Object} model - Model instance
   * @param {number|string} id - Record ID
   * @returns {Promise<Object|null>} Found record
   */
  async findById(model, id) {
    throw new Error('findById() must be implemented');
  }

  /**
   * Update a record
   * @param {Object} model - Model instance
   * @param {number|string} id - Record ID
   * @param {Object} data - Data to update
   * @returns {Promise<Object>} Updated record
   */
  async update(model, id, data) {
    throw new Error('update() must be implemented');
  }

  /**
   * Delete a record
   * @param {Object} model - Model instance
   * @param {number|string} id - Record ID
   * @returns {Promise<boolean>} Success status
   */
  async delete(model, id) {
    throw new Error('delete() must be implemented');
  }

  /**
   * Count total records
   * @param {Object} model - Model instance
   * @param {Object} [where] - Where conditions
   * @returns {Promise<number>} Total count
   */
  async count(model, where = {}) {
    throw new Error('count() must be implemented');
  }

  // ============================================================================
  // PHASE 3 OPTIMIZATION STUBS
  // These methods provide default implementations but should be overridden
  // by adapters for optimal performance
  // ============================================================================

  /**
   * Batch delete multiple records (Phase 3 optimization)
   * 
   * Default implementation uses N queries. Adapters should override with
   * optimized single-query implementation (e.g., DELETE WHERE id IN (...))
   * 
   * @param {Object} model - Model instance
   * @param {Array<number|string>} ids - Array of record IDs
   * @returns {Promise<number>} Number of deleted records
   */
  async batchDelete(model, ids) {
    // Default: N queries (Phase 2 behavior)
    // Override in adapter for single query optimization
    let deleted = 0;
    for (const id of ids) {
      const success = await this.delete(model, id);
      if (success) deleted++;
    }
    return deleted;
  }

  /**
   * Batch update multiple records (Phase 3 optimization)
   * 
   * Default implementation uses N queries. Adapters should override with
   * optimized single-query implementation (e.g., UPDATE WHERE id IN (...))
   * 
   * @param {Object} model - Model instance
   * @param {Array<number|string>} ids - Array of record IDs
   * @param {Object} data - Data to update
   * @returns {Promise<number>} Number of updated records
   */
  async batchUpdate(model, ids, data) {
    // Default: N queries (Phase 2 behavior)
    // Override in adapter for single query optimization
    let updated = 0;
    for (const id of ids) {
      await this.update(model, id, data);
      updated++;
    }
    return updated;
  }

  /**
   * Batch find multiple records by IDs (Phase 3 optimization)
   * 
   * Default implementation uses N queries. Adapters should override with
   * optimized single-query implementation (e.g., SELECT WHERE id IN (...))
   * 
   * @param {Object} model - Model instance
   * @param {Array<number|string>} ids - Array of record IDs
   * @returns {Promise<Array>} Array of found records
   */
  async batchFind(model, ids) {
    // Default: N queries (Phase 2 behavior)
    // Override in adapter for single query optimization
    const records = [];
    for (const id of ids) {
      const record = await this.findById(model, id);
      if (record) records.push(record);
    }
    return records;
  }

  // ============================================================================
  // TRANSACTION SUPPORT (Phase 3)
  // These methods are stubs that throw errors. Adapters that support
  // transactions should override these methods.
  // ============================================================================

  /**
   * Begin a new transaction (Phase 3)
   * 
   * @returns {Promise<Object>} Transaction object
   * @throws {Error} If transactions are not supported by this adapter
   */
  async beginTransaction() {
    throw new Error(
      `Transactions are not supported by ${this.constructor.name}. ` +
      'Override beginTransaction() to add support.'
    );
  }

  /**
   * Commit a transaction (Phase 3)
   * 
   * @param {Object} transaction - Transaction object from beginTransaction()
   * @returns {Promise<void>}
   * @throws {Error} If transactions are not supported by this adapter
   */
  async commitTransaction(transaction) {
    throw new Error(
      `Transactions are not supported by ${this.constructor.name}. ` +
      'Override commitTransaction() to add support.'
    );
  }

  /**
   * Rollback a transaction (Phase 3)
   * 
   * @param {Object} transaction - Transaction object from beginTransaction()
   * @returns {Promise<void>}
   * @throws {Error} If transactions are not supported by this adapter
   */
  async rollbackTransaction(transaction) {
    throw new Error(
      `Transactions are not supported by ${this.constructor.name}. ` +
      'Override rollbackTransaction() to add support.'
    );
  }

  /**
   * Execute callback within a transaction (Phase 3)
   * 
   * Convenience wrapper that handles transaction lifecycle:
   * - Begin transaction
   * - Execute callback
   * - Commit on success
   * - Rollback on error
   * 
   * @param {Function} callback - Async function to execute in transaction
   * @returns {Promise<any>} Result from callback
   * @throws {Error} If transactions are not supported or callback fails
   */
  async inTransaction(callback) {
    const transaction = await this.beginTransaction();
    try {
      const result = await callback(transaction);
      await this.commitTransaction(transaction);
      return result;
    } catch (error) {
      await this.rollbackTransaction(transaction);
      throw error;
    }
  }
}

module.exports = BaseORMAdapter;
