/**
 * SequelizeAdapter - Sequelize ORM implementation
 */

const BaseORMAdapter = require('./BaseORMAdapter');
const { Op } = require('sequelize');
const { DataNormalizer } = require('../../validation');

class SequelizeAdapter extends BaseORMAdapter {
  constructor(sequelizeInstance) {
    super(sequelizeInstance);
    this.sequelize = sequelizeInstance;
  }

  /**
   * Get all models from Sequelize
   * @returns {Object} Models object
   */
  getModels() {
    return this.sequelize.models;
  }

  /**
   * Get model name
   * @param {Object} model - Sequelize model
   * @returns {string} Model name
   */
  getModelName(model) {
    return model.name;
  }

  /**
   * Get field metadata from Sequelize model
   * @param {Object} model - Sequelize model
   * @returns {Object} Field metadata (rawAttributes)
   */
  getFields(model) {
    return model.rawAttributes;
  }

  /**
   * Get relationships from Sequelize model
   * @param {Object} model - Sequelize model
   * @returns {Object} Relationships as object
   */
  getRelations(model) {
    const associations = model.associations;
    const relations = {};

    for (const [key, association] of Object.entries(associations)) {
      relations[key] = {
        name: key,
        type: association.associationType,
        target: association.target.name,
        foreignKey: association.foreignKey,
        through: association.through ? association.through.model.name : null
      };
    }

    return relations;
  }

  /**
   * Create a new record
   * @param {Object} model - Sequelize model
   * @param {Object} data - Data to create
   * @returns {Promise<Object>} Created record
   */
  async create(model, data) {
    const instance = await model.create(data);
    return DataNormalizer.normalizeRecord(instance, this.constructor.name);
  }

  /**
   * Find all records with options
   * @param {Object} model - Sequelize model
   * @param {Object} options - Query options (Sequelize format)
   * @returns {Promise<Array>} Query result
   */
  async findAll(model, options = {}) {
    // Use Sequelize's findAll directly with the provided options
    const results = await model.findAll(options);
    
    // Use DataNormalizer for consistent serialization
    const normalized = DataNormalizer.normalizeRecords(results, this.constructor.name);
    
    return normalized;
  }

  /**
   * Find record by ID
   * @param {Object} model - Sequelize model
   * @param {number|string} id - Record ID
   * @returns {Promise<Object|null>} Found record
   */
  async findById(model, id) {
    const instance = await model.findByPk(id);
    return DataNormalizer.normalizeRecord(instance, this.constructor.name);
  }

  /**
   * Update a record
   * @param {Object} model - Sequelize model
   * @param {number|string} id - Record ID
   * @param {Object} data - Data to update
   * @returns {Promise<Object>} Updated record
   */
  async update(model, id, data) {
    const record = await model.findByPk(id);
    if (!record) {
      throw new Error(`Record with ID ${id} not found`);
    }
    const updated = await record.update(data);
    return DataNormalizer.normalizeRecord(updated, this.constructor.name);
  }

  /**
   * Delete a record
   * @param {Object} model - Sequelize model
   * @param {number|string} id - Record ID
   * @returns {Promise<boolean>} Success status
   */
  async delete(model, id) {
    const record = await model.findByPk(id);
    if (!record) {
      throw new Error(`Record with ID ${id} not found`);
    }
    await record.destroy();
    return true;
  }

  /**
   * Count total records
   * @param {Object} model - Sequelize model
   * @param {Object} [options] - Query options
   * @returns {Promise<number>} Total count
   */
  async count(model, options = {}) {
    return await model.count(options);
  }

  /**
   * Get model by name (case-insensitive)
   */
  getModel(modelName) {
    // First try exact match
    let model = this.sequelize.models[modelName];
    
    // If not found, try case-insensitive match
    if (!model) {
      const modelNameLower = modelName.toLowerCase();
      const modelKeys = Object.keys(this.sequelize.models);
      
      for (const key of modelKeys) {
        if (key.toLowerCase() === modelNameLower) {
          model = this.sequelize.models[key];
          break;
        }
      }
    }
    
    if (!model) {
      throw new Error(`Model '${modelName}' not found`);
    }
    return model;
  }

  /**
   * Find one record by ID with options
   */
  async findOne(modelName, id, options = {}) {
    const model = this.getModel(modelName);
    return await model.findByPk(id, options);
  }

  /**
   * Map generic operator to Sequelize operator
   */
  mapOperator(operator) {
    const operatorMap = {
      eq: Op.eq,
      ne: Op.ne,
      gt: Op.gt,
      gte: Op.gte,
      lt: Op.lt,
      lte: Op.lte,
      like: Op.like,
      in: Op.in,
      notIn: Op.notIn,
      between: Op.between,
      isNull: Op.is,
      isNotNull: Op.not
    };

    return operatorMap[operator] || Op.eq;
  }

  /**
   * Combine conditions with AND/OR logic
   */
  combineConditions(conditions, logic = 'AND') {
    // Filter out null/empty conditions
    const validConditions = conditions.filter(c => {
      if (!c) return false;
      
      // Handle complex Sequelize.where() objects
      if (typeof c === 'object' && c.attribute && c.comparator) {
        return true;
      }
      
      // Handle simple objects
      if (typeof c === 'object' && Object.keys(c).length > 0) {
        return true;
      }
      
      return false;
    });
    
    if (validConditions.length === 0) {
      return {};
    }
    
    if (validConditions.length === 1) {
      return validConditions[0];
    }
    
    // Use the proper Sequelize operator format
    const operator = logic === 'OR' ? Op.or : Op.and;
    
    // Return the conditions in the format Sequelize expects
    return { [operator]: validConditions };
  }

  /**
   * Build LIKE condition for search
   * @param {string} field - Field name
   * @param {string} searchTerm - Search term
   * @param {Object} options - Search options
   * @param {boolean} options.caseInsensitive - Use case-insensitive search
   * @returns {Object} Sequelize where condition
   */
  buildLikeCondition(field, searchTerm, options = {}) {
    const { caseInsensitive = false } = options;
    
    // Sequelize automatically maps JavaScript property names (e.g., 'fullDomain') 
    // to database column names (e.g., 'full_domain') when using object notation
    if (caseInsensitive) {
      const dialect = this.sequelize.getDialect();
      
      if (dialect === 'postgres') {
        // PostgreSQL has native case-insensitive ILIKE
        return { [field]: { [Op.iLike]: `%${searchTerm}%` } };
      } else {
        // SQLite's LIKE is case-insensitive by default
        // MySQL can be configured for case-insensitive collation
        // Using simple LIKE for compatibility
        return { [field]: { [Op.like]: `%${searchTerm}%` } };
      }
    } else {
      // Case-sensitive search
      return { [field]: { [Op.like]: `%${searchTerm}%` } };
    }
  }

  /**
   * Build include object for relation
   */
  buildInclude(relationMetadata) {
    return {
      model: this.sequelize.models[relationMetadata.target],
      as: relationMetadata.as || relationMetadata.name,
      required: false // LEFT JOIN by default
    };
  }

  // ============================================================================
  // PHASE 3 BATCH OPERATIONS (Optimized single-query implementations)
  // ============================================================================

  /**
   * Batch delete multiple records (single query - Phase 3 optimization)
   * 
   * Overrides BaseORMAdapter's N-query implementation with optimized
   * single-query DELETE WHERE id IN (...) for 10-100x performance improvement
   * 
   * @param {Object} model - Sequelize model
   * @param {Array<number|string>} ids - Array of record IDs
   * @returns {Promise<number>} Number of deleted records
   */
  async batchDelete(model, ids) {
    if (!ids || ids.length === 0) {
      return 0;
    }

    // Single query: DELETE FROM table WHERE id IN (1,2,3,...)
    const deleted = await model.destroy({
      where: {
        id: ids
      }
    });

    return deleted;
  }

  /**
   * Batch update multiple records (single query - Phase 3 optimization)
   * 
   * Overrides BaseORMAdapter's N-query implementation with optimized
   * single-query UPDATE WHERE id IN (...) for 10-100x performance improvement
   * 
   * @param {Object} model - Sequelize model
   * @param {Array<number|string>} ids - Array of record IDs
   * @param {Object} data - Data to update
   * @returns {Promise<number>} Number of updated records
   */
  async batchUpdate(model, ids, data) {
    if (!ids || ids.length === 0) {
      return 0;
    }

    // Single query: UPDATE table SET ... WHERE id IN (1,2,3,...)
    const [updated] = await model.update(data, {
      where: {
        id: ids
      }
    });

    return updated;
  }

  /**
   * Batch find multiple records by IDs (single query - Phase 3 optimization)
   * 
   * Overrides BaseORMAdapter's N-query implementation with optimized
   * single-query SELECT WHERE id IN (...) for 10-100x performance improvement
   * 
   * @param {Object} model - Sequelize model
   * @param {Array<number|string>} ids - Array of record IDs
   * @returns {Promise<Array>} Array of found records
   */
  async batchFind(model, ids) {
    if (!ids || ids.length === 0) {
      return [];
    }

    // Single query: SELECT * FROM table WHERE id IN (1,2,3,...)
    const records = await model.findAll({
      where: {
        id: ids
      }
    });

    return records;
  }

  // ============================================================================
  // PHASE 3 TRANSACTION SUPPORT
  // ============================================================================

  /**
   * Begin a new transaction (Phase 3)
   * 
   * @returns {Promise<Object>} Sequelize transaction object
   */
  async beginTransaction() {
    return await this.sequelize.transaction();
  }

  /**
   * Commit a transaction (Phase 3)
   * 
   * @param {Object} transaction - Sequelize transaction object
   * @returns {Promise<void>}
   */
  async commitTransaction(transaction) {
    if (!transaction) {
      throw new Error('Transaction object is required');
    }
    await transaction.commit();
  }

  /**
   * Rollback a transaction (Phase 3)
   * 
   * @param {Object} transaction - Sequelize transaction object
   * @returns {Promise<void>}
   */
  async rollbackTransaction(transaction) {
    if (!transaction) {
      throw new Error('Transaction object is required');
    }
    await transaction.rollback();
  }

  // ============================================================================
  // PHASE 3 WEEK 3: FILTER-BASED OPERATIONS
  // ============================================================================

  /**
   * Delete records by filter (Phase 3 Week 3)
   * 
   * Deletes records matching a filter without fetching IDs first.
   * More memory-efficient for large datasets.
   * 
   * @param {Object} model - Sequelize model
   * @param {Object} where - Sequelize where clause
   * @returns {Promise<number>} Number of deleted records
   */
  async deleteByFilter(model, where) {
    if (!where || Object.keys(where).length === 0) {
      throw new Error('Filter (where clause) is required for deleteByFilter');
    }

    // Single query: DELETE FROM table WHERE <filter>
    const deleted = await model.destroy({ where });

    return deleted;
  }

  /**
   * Update records by filter (Phase 3 Week 3)
   * 
   * Updates records matching a filter without fetching IDs first.
   * More memory-efficient for large datasets.
   * 
   * @param {Object} model - Sequelize model
   * @param {Object} where - Sequelize where clause
   * @param {Object} data - Data to update
   * @returns {Promise<number>} Number of updated records
   */
  async updateByFilter(model, where, data) {
    if (!where || Object.keys(where).length === 0) {
      throw new Error('Filter (where clause) is required for updateByFilter');
    }

    // Single query: UPDATE table SET ... WHERE <filter>
    const [updated] = await model.update(data, { where });

    return updated;
  }

  /**
   * Count records by filter (Phase 3 Week 3)
   * 
   * Counts records matching a filter.
   * 
   * @param {Object} model - Sequelize model
   * @param {Object} where - Sequelize where clause
   * @returns {Promise<number>} Number of matching records
   */
  async countByFilter(model, where) {
    if (!where || Object.keys(where).length === 0) {
      throw new Error('Filter (where clause) is required for countByFilter');
    }

    return await model.count({ where });
  }
}

module.exports = SequelizeAdapter;
