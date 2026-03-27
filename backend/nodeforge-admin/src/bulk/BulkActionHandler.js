/**
 * BulkActionHandler - Handles bulk operations following the operation lifecycle
 */

const { ValidationError, PermissionError } = require('../errors');

class BulkActionHandler {
  constructor(container) {
    this.container = container;
    this.maxBulkSize = 1000; // Maximum records per bulk operation
  }

  /**
   * Execute bulk delete operation
   * Following lifecycle: OPERATION_LIFECYCLE_SPEC.md
   * 
   * @param {string} modelName - Model name
   * @param {Array<number>} ids - Array of record IDs
   * @param {Object} context - Request context (user, hookStrategy, etc.)
   * @param {string} [context.hookStrategy='individual'] - Hook execution strategy:
   *   - 'individual': Execute hooks per record (Phase 2 - current)
   *   - 'batch': Execute bulk-level hooks only (Phase 3 - not yet implemented)
   *   - 'hybrid': Batch operation with sample hooks (Phase 3 - not yet implemented)
   * @returns {Promise<Object>} Result { success: count, failed: count, total: count, errors: [] }
   */
  async bulkDelete(modelName, ids, context = {}) {
    // 1. VALIDATE REQUEST
    this._validateBulkRequest(ids, 'delete');

    // Validate hook strategy (Phase 3 preparation)
    const hookStrategy = context.hookStrategy || 'individual';
    if (!['individual', 'batch', 'hybrid'].includes(hookStrategy)) {
      throw new ValidationError(
        `Invalid hookStrategy: ${hookStrategy}. Must be 'individual', 'batch', or 'hybrid'`
      );
    }

    // Phase 3: Check for transaction option
    const useTransaction = context.transaction || false;
    if (useTransaction === true) {
      return await this._bulkDeleteWithTransaction(modelName, ids, context);
    }

    // Phase 3: Implement batch strategy
    if (hookStrategy === 'batch') {
      return await this._bulkDeleteBatch(modelName, ids, context);
    }

    // Phase 3: Hybrid strategy not yet implemented
    if (hookStrategy === 'hybrid') {
      throw new ValidationError(
        `Hook strategy 'hybrid' is not yet implemented. ` +
        'Only "individual" and "batch" are supported. ' +
        'Hybrid strategy will be available in a future release.'
      );
    }

    const modelRegistry = this.container.resolve('modelRegistry');
    const permissionEngine = this.container.resolve('permissionEngine');
    const hookManager = this.container.resolve('hookManager');
    const adapter = this.container.resolve('ormAdapter');
    const eventBus = this.container.resolve('eventBus');

    // Get model
    const model = modelRegistry.getModel(modelName);
    if (!model) {
      throw new ValidationError(`Model "${modelName}" not found`);
    }

    // 2. AUTHORIZE
    const canDelete = await permissionEngine.can(context.user, 'delete', modelName);
    if (!canDelete) {
      throw new PermissionError(
        `User does not have permission to bulk delete ${modelName}`
      );
    }

    // Emit event
    eventBus.emit('bulk.delete.start', { modelName, ids, context });

    const results = {
      success: 0,
      failed: 0,
      total: ids.length,
      errors: []
    };

    // 3. ITERATE RECORDS (No transaction in Phase 2)
    for (const id of ids) {
      try {
        // Create context for individual delete
        const deleteContext = {
          operation: 'delete',
          model: modelName,  // HookManager expects 'model' to be the model name string
          modelName,
          params: { id },
          user: context.user,
          metadata: modelRegistry.getMetadata(modelName)
        };

        // Run beforeDelete hook (individual)
        await hookManager.execute('beforeDelete', deleteContext);

        // Delete record
        await adapter.delete(model, id);

        // Run afterDelete hook (individual)
        deleteContext.result = { id };
        await hookManager.execute('afterDelete', deleteContext);

        results.success++;

        // Emit event
        eventBus.emit('bulk.delete.record', { modelName, id });

      } catch (error) {
        results.failed++;
        results.errors.push({
          id,
          error: error.message
        });
      }
    }

    // Emit completion event
    eventBus.emit('bulk.delete.complete', { modelName, results });

    return results;
  }

  /**
   * Bulk delete with batch strategy (Phase 3)
   * Uses single-query batch operations and bulk-level hooks only
   * 
   * @param {string} modelName - Model name
   * @param {Array<number>} ids - Array of record IDs
   * @param {Object} context - Request context
   * @returns {Promise<Object>} Result { success: count, failed: count, total: count, errors: [] }
   * @private
   */
  async _bulkDeleteBatch(modelName, ids, context) {
    const modelRegistry = this.container.resolve('modelRegistry');
    const permissionEngine = this.container.resolve('permissionEngine');
    const hookManager = this.container.resolve('hookManager');
    const adapter = this.container.resolve('ormAdapter');
    const eventBus = this.container.resolve('eventBus');

    // Get model
    const model = modelRegistry.getModel(modelName);
    if (!model) {
      throw new ValidationError(`Model "${modelName}" not found`);
    }

    // Authorize
    const canDelete = await permissionEngine.can(context.user, 'delete', modelName);
    if (!canDelete) {
      throw new PermissionError(
        `User does not have permission to bulk delete ${modelName}`
      );
    }

    // Create bulk context
    const bulkContext = {
      operation: 'bulkDelete',
      model: modelName,
      modelName,
      ids,
      user: context.user,
      metadata: modelRegistry.getMetadata(modelName)
    };

    // Execute beforeBulkDelete hook
    await hookManager.executeBulkHook('beforeBulkDelete', bulkContext);

    // Emit event
    eventBus.emit('bulk.delete.start', { modelName, ids, context });

    // Execute batch delete (single query)
    const deleted = await adapter.batchDelete(model, ids);

    // Execute afterBulkDelete hook
    bulkContext.result = { deleted };
    await hookManager.executeBulkHook('afterBulkDelete', bulkContext);

    // Emit completion event
    const results = {
      success: deleted,
      failed: ids.length - deleted,
      total: ids.length,
      errors: []
    };
    
    eventBus.emit('bulk.delete.complete', { modelName, results });

    return results;
  }

  /**
   * Execute bulk update operation
   * Following lifecycle: OPERATION_LIFECYCLE_SPEC.md
   * 
   * @param {string} modelName - Model name
   * @param {Array<number>} ids - Array of record IDs
   * @param {Object} data - Data to update
   * @param {Object} context - Request context (user, hookStrategy, etc.)
   * @param {string} [context.hookStrategy='individual'] - Hook execution strategy:
   *   - 'individual': Execute hooks per record (Phase 2 - current)
   *   - 'batch': Execute bulk-level hooks only (Phase 3 - not yet implemented)
   *   - 'hybrid': Batch operation with sample hooks (Phase 3 - not yet implemented)
   * @returns {Promise<Object>} Result { success: count, failed: count, total: count, errors: [] }
   */
  async bulkUpdate(modelName, ids, data, context = {}) {
    // 1. VALIDATE REQUEST
    this._validateBulkRequest(ids, 'update');
    
    if (!data || typeof data !== 'object' || Object.keys(data).length === 0) {
      throw new ValidationError('Update data is required');
    }

    // Validate hook strategy (Phase 3 preparation)
    const hookStrategy = context.hookStrategy || 'individual';
    if (!['individual', 'batch', 'hybrid'].includes(hookStrategy)) {
      throw new ValidationError(
        `Invalid hookStrategy: ${hookStrategy}. Must be 'individual', 'batch', or 'hybrid'`
      );
    }

    // Phase 3: Check for transaction option
    const useTransaction = context.transaction || false;
    if (useTransaction === true) {
      return await this._bulkUpdateWithTransaction(modelName, ids, data, context);
    }

    // Phase 3: Implement batch strategy
    if (hookStrategy === 'batch') {
      return await this._bulkUpdateBatch(modelName, ids, data, context);
    }

    // Phase 3: Hybrid strategy not yet implemented
    if (hookStrategy === 'hybrid') {
      throw new ValidationError(
        `Hook strategy 'hybrid' is not yet implemented. ` +
        'Only "individual" and "batch" are supported. ' +
        'Hybrid strategy will be available in a future release.'
      );
    }

    const modelRegistry = this.container.resolve('modelRegistry');
    const fieldCustomizer = this.container.resolve('fieldCustomizer');
    const permissionEngine = this.container.resolve('permissionEngine');
    const hookManager = this.container.resolve('hookManager');
    const adapter = this.container.resolve('ormAdapter');
    const eventBus = this.container.resolve('eventBus');
    const configManager = this.container.resolve('configManager');

    // Get model
    const model = modelRegistry.getModel(modelName);
    if (!model) {
      throw new ValidationError(`Model "${modelName}" not found`);
    }

    // Get configuration
    const config = configManager.getConfig(modelName);

    // Remove readonly fields from data
    const readonlyFields = config.readonlyFields || [];
    const updateData = { ...data };
    readonlyFields.forEach(field => {
      delete updateData[field];
    });

    // 2. NORMALIZE FIELDS (once for all records)
    const normalizedData = fieldCustomizer.normalizeAllFields(modelName, updateData);

    // 3. VALIDATE FIELDS (once for all records)
    const validation = fieldCustomizer.validateAllFields(modelName, normalizedData);
    if (!validation.valid) {
      throw new ValidationError('Validation failed', { errors: validation.errors });
    }

    // 4. AUTHORIZE
    const canUpdate = await permissionEngine.can(context.user, 'update', modelName);
    if (!canUpdate) {
      throw new PermissionError(
        `User does not have permission to bulk update ${modelName}`
      );
    }

    // Emit event
    eventBus.emit('bulk.update.start', { modelName, ids, data: normalizedData, context });

    const results = {
      success: 0,
      failed: 0,
      total: ids.length,
      errors: []
    };

    // 5. ITERATE RECORDS (No transaction in Phase 2)
    for (const id of ids) {
      try {
        // Create context for individual update
        const updateContext = {
          operation: 'update',
          model: modelName,  // HookManager expects 'model' to be the model name string
          modelName,
          params: { id },
          data: { ...normalizedData }, // Clone for each record
          user: context.user,
          metadata: modelRegistry.getMetadata(modelName)
        };

        // Run beforeUpdate hook (individual)
        await hookManager.execute('beforeUpdate', updateContext);

        // Update record with potentially modified data from hook
        const updated = await adapter.update(model, id, updateContext.data);

        // Run afterUpdate hook (individual)
        updateContext.result = updated;
        await hookManager.execute('afterUpdate', updateContext);

        results.success++;

        // Emit event
        eventBus.emit('bulk.update.record', { modelName, id, data: updateContext.data });

      } catch (error) {
        results.failed++;
        results.errors.push({
          id,
          error: error.message
        });
      }
    }

    // Emit completion event
    eventBus.emit('bulk.update.complete', { modelName, results });

    return results;
  }

  /**
   * Bulk update with batch strategy (Phase 3)
   * Uses single-query batch operations and bulk-level hooks only
   * 
   * @param {string} modelName - Model name
   * @param {Array<number>} ids - Array of record IDs
   * @param {Object} data - Data to update
   * @param {Object} context - Request context
   * @returns {Promise<Object>} Result { success: count, failed: count, total: count, errors: [] }
   * @private
   */
  async _bulkUpdateBatch(modelName, ids, data, context) {
    const modelRegistry = this.container.resolve('modelRegistry');
    const fieldCustomizer = this.container.resolve('fieldCustomizer');
    const permissionEngine = this.container.resolve('permissionEngine');
    const hookManager = this.container.resolve('hookManager');
    const adapter = this.container.resolve('ormAdapter');
    const eventBus = this.container.resolve('eventBus');
    const configManager = this.container.resolve('configManager');

    // Get model
    const model = modelRegistry.getModel(modelName);
    if (!model) {
      throw new ValidationError(`Model "${modelName}" not found`);
    }

    // Get configuration
    const config = configManager.getConfig(modelName);

    // Remove readonly fields from data
    const readonlyFields = config.readonlyFields || [];
    const updateData = { ...data };
    readonlyFields.forEach(field => {
      delete updateData[field];
    });

    // Normalize fields (once for all records)
    const normalizedData = fieldCustomizer.normalizeAllFields(modelName, updateData);

    // Validate fields (once for all records)
    const validation = fieldCustomizer.validateAllFields(modelName, normalizedData);
    if (!validation.valid) {
      throw new ValidationError('Validation failed', { errors: validation.errors });
    }

    // Authorize
    const canUpdate = await permissionEngine.can(context.user, 'update', modelName);
    if (!canUpdate) {
      throw new PermissionError(
        `User does not have permission to bulk update ${modelName}`
      );
    }

    // Create bulk context
    const bulkContext = {
      operation: 'bulkUpdate',
      model: modelName,
      modelName,
      ids,
      data: normalizedData,
      user: context.user,
      metadata: modelRegistry.getMetadata(modelName)
    };

    // Execute beforeBulkUpdate hook
    await hookManager.executeBulkHook('beforeBulkUpdate', bulkContext);

    // Emit event
    eventBus.emit('bulk.update.start', { modelName, ids, data: bulkContext.data, context });

    // Execute batch update (single query) with potentially modified data from hook
    const updated = await adapter.batchUpdate(model, ids, bulkContext.data);

    // Execute afterBulkUpdate hook
    bulkContext.result = { updated };
    await hookManager.executeBulkHook('afterBulkUpdate', bulkContext);

    // Emit completion event
    const results = {
      success: updated,
      failed: ids.length - updated,
      total: ids.length,
      errors: []
    };
    
    eventBus.emit('bulk.update.complete', { modelName, results });

    return results;
  }

  /**
   * Execute custom bulk action
   * 
   * @param {string} modelName - Model name
   * @param {string} actionName - Action name
   * @param {Array<number>} ids - Array of record IDs
   * @param {Object} context - Request context (user, etc.)
   * @returns {Promise<any>} Action result
   */
  async executeCustomAction(modelName, actionName, ids, context = {}) {
    // Validate request
    this._validateBulkRequest(ids, actionName);

    const bulkActionRegistry = this.container.resolve('bulkActionRegistry');
    const permissionEngine = this.container.resolve('permissionEngine');
    const eventBus = this.container.resolve('eventBus');

    // Get action
    const action = bulkActionRegistry.get(modelName, actionName);

    // Check permission
    const requiredPermission = action.permission || 'update';
    const hasPermission = await permissionEngine.can(
      context.user,
      requiredPermission,
      modelName
    );

    if (!hasPermission) {
      throw new PermissionError(
        `User does not have permission to execute action "${actionName}"`
      );
    }

    // Emit event
    eventBus.emit('bulk.action.start', { modelName, actionName, ids, context });

    try {
      // Execute action handler
      const result = await action.handler(ids, context, this.container);

      // Emit completion event
      eventBus.emit('bulk.action.complete', { modelName, actionName, ids, result });

      return result;

    } catch (error) {
      // Emit error event
      eventBus.emit('bulk.action.error', { modelName, actionName, ids, error });
      throw error;
    }
  }

  /**
   * Validate bulk request
   * @param {Array<number>} ids - Array of IDs
   * @param {string} operation - Operation name
   * @private
   */
  _validateBulkRequest(ids, operation) {
    // Check IDs array
    if (!Array.isArray(ids)) {
      throw new ValidationError('IDs must be an array');
    }

    if (ids.length === 0) {
      throw new ValidationError('IDs array cannot be empty');
    }

    // Check bulk size limit
    if (ids.length > this.maxBulkSize) {
      throw new ValidationError(
        `Bulk operation exceeds maximum size of ${this.maxBulkSize} records`,
        { limit: this.maxBulkSize, requested: ids.length }
      );
    }

    // Validate each ID
    for (const id of ids) {
      if (id === null || id === undefined) {
        throw new ValidationError('ID cannot be null or undefined');
      }

      // Check if ID is a valid number or string
      if (typeof id !== 'number' && typeof id !== 'string') {
        throw new ValidationError(`Invalid ID type: ${typeof id}`);
      }
    }
  }

  /**
   * Set maximum bulk size
   * @param {number} size - Maximum size
   */
  setMaxBulkSize(size) {
    if (typeof size !== 'number' || size < 1) {
      throw new ValidationError('Max bulk size must be a positive number');
    }
    this.maxBulkSize = size;
  }

  /**
   * Get maximum bulk size
   * @returns {number}
   */
  getMaxBulkSize() {
    return this.maxBulkSize;
  }

  // ============================================================================
  // PHASE 3: TRANSACTION SUPPORT
  // ============================================================================

  /**
   * Bulk delete with transaction (all-or-nothing)
   * 
   * @param {string} modelName - Model name
   * @param {Array<number>} ids - Array of record IDs
   * @param {Object} context - Request context
   * @returns {Promise<Object>} Result { success: count, failed: count, total: count, errors: [] }
   * @private
   */
  async _bulkDeleteWithTransaction(modelName, ids, context) {
    const adapter = this.container.resolve('ormAdapter');
    const hookStrategy = context.hookStrategy || 'individual';
    
    // Check if adapter supports transactions
    try {
      return await adapter.inTransaction(async (transaction) => {
        // Create new context with transaction
        const txContext = {
          ...context,
          _transaction: transaction,
          transaction: false // Prevent nested transactions
        };

        // Execute bulk delete within transaction
        let results;
        if (hookStrategy === 'batch') {
          results = await this._bulkDeleteBatchInTransaction(modelName, ids, txContext, transaction);
        } else {
          results = await this._bulkDeleteIndividualInTransaction(modelName, ids, txContext, transaction);
        }
        
        // If any failed, throw error to rollback
        if (results.failed > 0) {
          const error = new Error(
            `Bulk delete failed for ${results.failed} of ${results.total} records. ` +
            'Transaction rolled back.'
          );
          error.results = results;
          throw error;
        }
        
        return results;
      });
    } catch (error) {
      if (error.message.includes('not supported')) {
        throw new Error(
          `Transactions are not supported by ${adapter.constructor.name}. ` +
          'Set transaction: false or implement transaction support in adapter.'
        );
      }
      throw error;
    }
  }

  /**
   * Bulk delete individual strategy within transaction
   * @private
   */
  async _bulkDeleteIndividualInTransaction(modelName, ids, context, transaction) {
    const modelRegistry = this.container.resolve('modelRegistry');
    const permissionEngine = this.container.resolve('permissionEngine');
    const hookManager = this.container.resolve('hookManager');
    const adapter = this.container.resolve('ormAdapter');
    const eventBus = this.container.resolve('eventBus');

    // Get model
    const model = modelRegistry.getModel(modelName);
    if (!model) {
      throw new ValidationError(`Model "${modelName}" not found`);
    }

    // Authorize
    const canDelete = await permissionEngine.can(context.user, 'delete', modelName);
    if (!canDelete) {
      throw new PermissionError(
        `User does not have permission to bulk delete ${modelName}`
      );
    }

    // Emit event
    eventBus.emit('bulk.delete.start', { modelName, ids, context });

    const results = {
      success: 0,
      failed: 0,
      total: ids.length,
      errors: []
    };

    // Iterate records within transaction
    for (const id of ids) {
      try {
        const deleteContext = {
          operation: 'delete',
          model: modelName,
          modelName,
          params: { id },
          user: context.user,
          metadata: modelRegistry.getMetadata(modelName)
        };

        await hookManager.execute('beforeDelete', deleteContext);
        await adapter.delete(model, id);
        deleteContext.result = { id };
        await hookManager.execute('afterDelete', deleteContext);

        results.success++;
        eventBus.emit('bulk.delete.record', { modelName, id });

      } catch (error) {
        results.failed++;
        results.errors.push({
          id,
          error: error.message
        });
      }
    }

    eventBus.emit('bulk.delete.complete', { modelName, results });
    return results;
  }

  /**
   * Bulk delete batch strategy within transaction
   * @private
   */
  async _bulkDeleteBatchInTransaction(modelName, ids, context, transaction) {
    const modelRegistry = this.container.resolve('modelRegistry');
    const permissionEngine = this.container.resolve('permissionEngine');
    const hookManager = this.container.resolve('hookManager');
    const adapter = this.container.resolve('ormAdapter');
    const eventBus = this.container.resolve('eventBus');

    const model = modelRegistry.getModel(modelName);
    if (!model) {
      throw new ValidationError(`Model "${modelName}" not found`);
    }

    const canDelete = await permissionEngine.can(context.user, 'delete', modelName);
    if (!canDelete) {
      throw new PermissionError(
        `User does not have permission to bulk delete ${modelName}`
      );
    }

    const bulkContext = {
      operation: 'bulkDelete',
      model: modelName,
      modelName,
      ids,
      user: context.user,
      metadata: modelRegistry.getMetadata(modelName)
    };

    await hookManager.executeBulkHook('beforeBulkDelete', bulkContext);
    eventBus.emit('bulk.delete.start', { modelName, ids, context });

    const deleted = await adapter.batchDelete(model, ids);

    bulkContext.result = { deleted };
    await hookManager.executeBulkHook('afterBulkDelete', bulkContext);

    const results = {
      success: deleted,
      failed: ids.length - deleted,
      total: ids.length,
      errors: []
    };
    
    eventBus.emit('bulk.delete.complete', { modelName, results });
    return results;
  }

  /**
   * Bulk update with transaction (all-or-nothing)
   * 
   * @param {string} modelName - Model name
   * @param {Array<number>} ids - Array of record IDs
   * @param {Object} data - Data to update
   * @param {Object} context - Request context
   * @returns {Promise<Object>} Result { success: count, failed: count, total: count, errors: [] }
   * @private
   */
  async _bulkUpdateWithTransaction(modelName, ids, data, context) {
    const adapter = this.container.resolve('ormAdapter');
    const hookStrategy = context.hookStrategy || 'individual';
    
    try {
      return await adapter.inTransaction(async (transaction) => {
        const txContext = {
          ...context,
          _transaction: transaction,
          transaction: false
        };

        let results;
        if (hookStrategy === 'batch') {
          results = await this._bulkUpdateBatchInTransaction(modelName, ids, data, txContext, transaction);
        } else {
          results = await this._bulkUpdateIndividualInTransaction(modelName, ids, data, txContext, transaction);
        }
        
        if (results.failed > 0) {
          const error = new Error(
            `Bulk update failed for ${results.failed} of ${results.total} records. ` +
            'Transaction rolled back.'
          );
          error.results = results;
          throw error;
        }
        
        return results;
      });
    } catch (error) {
      if (error.message.includes('not supported')) {
        throw new Error(
          `Transactions are not supported by ${adapter.constructor.name}. ` +
          'Set transaction: false or implement transaction support in adapter.'
        );
      }
      throw error;
    }
  }

  /**
   * Bulk update individual strategy within transaction
   * @private
   */
  async _bulkUpdateIndividualInTransaction(modelName, ids, data, context, transaction) {
    const modelRegistry = this.container.resolve('modelRegistry');
    const fieldCustomizer = this.container.resolve('fieldCustomizer');
    const permissionEngine = this.container.resolve('permissionEngine');
    const hookManager = this.container.resolve('hookManager');
    const adapter = this.container.resolve('ormAdapter');
    const eventBus = this.container.resolve('eventBus');
    const configManager = this.container.resolve('configManager');

    const model = modelRegistry.getModel(modelName);
    if (!model) {
      throw new ValidationError(`Model "${modelName}" not found`);
    }

    const config = configManager.getConfig(modelName);
    const readonlyFields = config.readonlyFields || [];
    const updateData = { ...data };
    readonlyFields.forEach(field => {
      delete updateData[field];
    });

    const normalizedData = fieldCustomizer.normalizeAllFields(modelName, updateData);
    const validation = fieldCustomizer.validateAllFields(modelName, normalizedData);
    if (!validation.valid) {
      throw new ValidationError('Validation failed', { errors: validation.errors });
    }

    const canUpdate = await permissionEngine.can(context.user, 'update', modelName);
    if (!canUpdate) {
      throw new PermissionError(
        `User does not have permission to bulk update ${modelName}`
      );
    }

    eventBus.emit('bulk.update.start', { modelName, ids, data: normalizedData, context });

    const results = {
      success: 0,
      failed: 0,
      total: ids.length,
      errors: []
    };

    for (const id of ids) {
      try {
        const updateContext = {
          operation: 'update',
          model: modelName,
          modelName,
          params: { id },
          data: { ...normalizedData },
          user: context.user,
          metadata: modelRegistry.getMetadata(modelName)
        };

        await hookManager.execute('beforeUpdate', updateContext);
        const updated = await adapter.update(model, id, updateContext.data);
        updateContext.result = updated;
        await hookManager.execute('afterUpdate', updateContext);

        results.success++;
        eventBus.emit('bulk.update.record', { modelName, id, data: updateContext.data });

      } catch (error) {
        results.failed++;
        results.errors.push({
          id,
          error: error.message
        });
      }
    }

    eventBus.emit('bulk.update.complete', { modelName, results });
    return results;
  }

  /**
   * Bulk update batch strategy within transaction
   * @private
   */
  async _bulkUpdateBatchInTransaction(modelName, ids, data, context, transaction) {
    const modelRegistry = this.container.resolve('modelRegistry');
    const fieldCustomizer = this.container.resolve('fieldCustomizer');
    const permissionEngine = this.container.resolve('permissionEngine');
    const hookManager = this.container.resolve('hookManager');
    const adapter = this.container.resolve('ormAdapter');
    const eventBus = this.container.resolve('eventBus');
    const configManager = this.container.resolve('configManager');

    const model = modelRegistry.getModel(modelName);
    if (!model) {
      throw new ValidationError(`Model "${modelName}" not found`);
    }

    const config = configManager.getConfig(modelName);
    const readonlyFields = config.readonlyFields || [];
    const updateData = { ...data };
    readonlyFields.forEach(field => {
      delete updateData[field];
    });

    const normalizedData = fieldCustomizer.normalizeAllFields(modelName, updateData);
    const validation = fieldCustomizer.validateAllFields(modelName, normalizedData);
    if (!validation.valid) {
      throw new ValidationError('Validation failed', { errors: validation.errors });
    }

    const canUpdate = await permissionEngine.can(context.user, 'update', modelName);
    if (!canUpdate) {
      throw new PermissionError(
        `User does not have permission to bulk update ${modelName}`
      );
    }

    const bulkContext = {
      operation: 'bulkUpdate',
      model: modelName,
      modelName,
      ids,
      data: normalizedData,
      user: context.user,
      metadata: modelRegistry.getMetadata(modelName)
    };

    await hookManager.executeBulkHook('beforeBulkUpdate', bulkContext);
    eventBus.emit('bulk.update.start', { modelName, ids, data: bulkContext.data, context });

    const updated = await adapter.batchUpdate(model, ids, bulkContext.data);

    bulkContext.result = { updated };
    await hookManager.executeBulkHook('afterBulkUpdate', bulkContext);

    const results = {
      success: updated,
      failed: ids.length - updated,
      total: ids.length,
      errors: []
    };
    
    eventBus.emit('bulk.update.complete', { modelName, results });
    return results;
  }

  // ============================================================================
  // PHASE 3 WEEK 3: FILTER-BASED OPERATIONS
  // ============================================================================

  /**
   * Bulk delete records by filter (Phase 3 Week 3)
   * 
   * Deletes records matching a filter without fetching IDs first.
   * More memory-efficient for large datasets.
   * 
   * @param {string} modelName - Model name
   * @param {Object} filter - Filter object (will be converted to Sequelize where clause)
   * @param {Object} context - Request context (user, hookStrategy, transaction, etc.)
   * @returns {Promise<Object>} Result { success: count, failed: 0, total: count, errors: [] }
   */
  async bulkDeleteByFilter(modelName, filter, context = {}) {
    // 1. VALIDATE REQUEST
    if (!filter || typeof filter !== 'object' || Object.keys(filter).length === 0) {
      throw new ValidationError('Filter is required and cannot be empty');
    }

    const modelRegistry = this.container.resolve('modelRegistry');
    const permissionEngine = this.container.resolve('permissionEngine');
    const hookManager = this.container.resolve('hookManager');
    const adapter = this.container.resolve('ormAdapter');
    const eventBus = this.container.resolve('eventBus');
    const FilterParser = require('../query/FilterParser');

    // Get model
    const model = modelRegistry.getModel(modelName);
    if (!model) {
      throw new ValidationError(`Model "${modelName}" not found`);
    }

    // 2. AUTHORIZE
    const canDelete = await permissionEngine.can(context.user, 'delete', modelName);
    if (!canDelete) {
      throw new PermissionError(
        `User does not have permission to bulk delete ${modelName}`
      );
    }

    // 3. BUILD WHERE CLAUSE
    const filterParser = new FilterParser(adapter);
    const modelMetadata = modelRegistry.getMetadata(modelName);
    const where = filterParser.parse(filter, modelMetadata);

    // 4. COUNT RECORDS (for reporting)
    const count = await adapter.countByFilter(model, where);

    if (count === 0) {
      return {
        success: 0,
        failed: 0,
        total: 0,
        errors: []
      };
    }

    // 5. EXECUTE BULK HOOKS (if registered)
    const bulkContext = {
      operation: 'bulkDeleteByFilter',
      model: modelName,
      modelName,
      filter,
      where,
      count,
      user: context.user,
      metadata: modelMetadata
    };

    await hookManager.executeBulkHook('beforeBulkDelete', bulkContext);

    // Emit event
    eventBus.emit('bulk.delete.start', { modelName, filter, count, context });

    // 6. EXECUTE DELETE
    const deleted = await adapter.deleteByFilter(model, where);

    // 7. EXECUTE AFTER HOOKS
    bulkContext.result = { deleted };
    await hookManager.executeBulkHook('afterBulkDelete', bulkContext);

    // Emit completion event
    const results = {
      success: deleted,
      failed: count - deleted,
      total: count,
      errors: []
    };
    
    eventBus.emit('bulk.delete.complete', { modelName, results });

    return results;
  }

  /**
   * Bulk update records by filter (Phase 3 Week 3)
   * 
   * Updates records matching a filter without fetching IDs first.
   * More memory-efficient for large datasets.
   * 
   * @param {string} modelName - Model name
   * @param {Object} filter - Filter object (will be converted to Sequelize where clause)
   * @param {Object} data - Data to update
   * @param {Object} context - Request context (user, hookStrategy, transaction, etc.)
   * @returns {Promise<Object>} Result { success: count, failed: 0, total: count, errors: [] }
   */
  async bulkUpdateByFilter(modelName, filter, data, context = {}) {
    // 1. VALIDATE REQUEST
    if (!filter || typeof filter !== 'object' || Object.keys(filter).length === 0) {
      throw new ValidationError('Filter is required and cannot be empty');
    }

    if (!data || typeof data !== 'object' || Object.keys(data).length === 0) {
      throw new ValidationError('Update data is required');
    }

    const modelRegistry = this.container.resolve('modelRegistry');
    const fieldCustomizer = this.container.resolve('fieldCustomizer');
    const permissionEngine = this.container.resolve('permissionEngine');
    const hookManager = this.container.resolve('hookManager');
    const adapter = this.container.resolve('ormAdapter');
    const eventBus = this.container.resolve('eventBus');
    const configManager = this.container.resolve('configManager');
    const FilterParser = require('../query/FilterParser');

    // Get model
    const model = modelRegistry.getModel(modelName);
    if (!model) {
      throw new ValidationError(`Model "${modelName}" not found`);
    }

    // Get configuration
    const config = configManager.getConfig(modelName);

    // Remove readonly fields from data
    const readonlyFields = config.readonlyFields || [];
    const updateData = { ...data };
    readonlyFields.forEach(field => {
      delete updateData[field];
    });

    // 2. NORMALIZE FIELDS
    const normalizedData = fieldCustomizer.normalizeAllFields(modelName, updateData);

    // 3. VALIDATE FIELDS
    const validation = fieldCustomizer.validateAllFields(modelName, normalizedData);
    if (!validation.valid) {
      throw new ValidationError('Validation failed', { errors: validation.errors });
    }

    // 4. AUTHORIZE
    const canUpdate = await permissionEngine.can(context.user, 'update', modelName);
    if (!canUpdate) {
      throw new PermissionError(
        `User does not have permission to bulk update ${modelName}`
      );
    }

    // 5. BUILD WHERE CLAUSE
    const filterParser = new FilterParser(adapter);
    const modelMetadata = modelRegistry.getMetadata(modelName);
    const where = filterParser.parse(filter, modelMetadata);

    // 6. COUNT RECORDS (for reporting)
    const count = await adapter.countByFilter(model, where);

    if (count === 0) {
      return {
        success: 0,
        failed: 0,
        total: 0,
        errors: []
      };
    }

    // 7. EXECUTE BULK HOOKS (if registered)
    const bulkContext = {
      operation: 'bulkUpdateByFilter',
      model: modelName,
      modelName,
      filter,
      where,
      count,
      data: normalizedData,
      user: context.user,
      metadata: modelMetadata
    };

    await hookManager.executeBulkHook('beforeBulkUpdate', bulkContext);

    // Emit event
    eventBus.emit('bulk.update.start', { modelName, filter, count, data: bulkContext.data, context });

    // 8. EXECUTE UPDATE (with potentially modified data from hook)
    const updated = await adapter.updateByFilter(model, where, bulkContext.data);

    // 9. EXECUTE AFTER HOOKS
    bulkContext.result = { updated };
    await hookManager.executeBulkHook('afterBulkUpdate', bulkContext);

    // Emit completion event
    const results = {
      success: updated,
      failed: count - updated,
      total: count,
      errors: []
    };
    
    eventBus.emit('bulk.update.complete', { modelName, results });

    return results;
  }
}

module.exports = BulkActionHandler;
