const { ValidationError, PermissionError } = require('../errors');

/**
 * Operation Pipeline - Standardized execution flow for all CRUD operations
 * 8-stage pipeline: Validate → Authorize → PreHook → Query → Execute → PostHook → Transform → Respond
 */
class OperationPipeline {
  constructor(container) {
    this.container = container;
    this.stages = [
      'validate',
      'authorize',
      'preHook',
      'query',
      'execute',
      'postHook',
      'transform',
      'respond'
    ];
  }

  /**
   * Execute the pipeline
   * @param {Object} context - Operation context
   * @returns {Promise<Object>} Pipeline result
   */
  async execute(context) {
    const ctx = {
      ...context,
      result: null,
      metadata: {},
      startTime: Date.now()
    };

    try {
      for (const stage of this.stages) {
        ctx.currentStage = stage;
        await this.executeStage(stage, ctx);
        
        // Allow stages to skip remaining stages
        if (ctx.skipRemaining) {
          break;
        }
      }

      ctx.endTime = Date.now();
      ctx.duration = ctx.endTime - ctx.startTime;

      return ctx;
    } catch (error) {
      ctx.error = error;
      ctx.endTime = Date.now();
      ctx.duration = ctx.endTime - ctx.startTime;
      throw error;
    }
  }

  /**
   * Execute a specific stage
   */
  async executeStage(stage, ctx) {
    const handler = this[`_${stage}`];
    if (handler) {
      await handler.call(this, ctx);
    }
  }

  /**
   * Stage 1: Validate input data
   */
  async _validate(ctx) {
    const { operation, model, data, params } = ctx;

    // Basic validation
    if (!operation) {
      throw new ValidationError('Operation type is required');
    }

    if (!model) {
      throw new ValidationError('Model is required');
    }

    // Operation-specific validation
    if (['create', 'update'].includes(operation) && !data) {
      throw new ValidationError(`Data is required for ${operation} operation`);
    }

    if (['update', 'delete', 'findOne'].includes(operation) && !params?.id) {
      throw new ValidationError(`ID is required for ${operation} operation`);
    }

    // Custom validator if provided
    if (ctx.validator) {
      await ctx.validator(ctx);
    }
  }

  /**
   * Stage 2: Authorize operation
   */
  async _authorize(ctx) {
    const { user, operation, model } = ctx;

    // Skip if no user (public access)
    if (!user) {
      return;
    }

    // Get permission engine from container
    if (this.container.has('permissionEngine')) {
      const permissionEngine = this.container.resolve('permissionEngine');
      const allowed = await permissionEngine.can(user, operation, model);
      
      if (!allowed) {
        throw new PermissionError(
          `User does not have permission to ${operation} on ${model}`,
          { user: user.id, operation, model }
        );
      }
    }
  }

  /**
   * Stage 3: Execute pre-operation hooks
   */
  async _preHook(ctx) {
    // Execute lifecycle hooks via HookManager
    if (this.container.has('hookManager')) {
      const hookManager = this.container.resolve('hookManager');
      const hookType = `before${this.capitalize(ctx.operation)}`;
      await hookManager.execute(hookType, ctx);
    }

    // Also emit event for backward compatibility
    const eventBus = this.container.has('eventBus') 
      ? this.container.resolve('eventBus') 
      : null;

    if (eventBus) {
      const eventName = `before:${ctx.operation}`;
      await eventBus.emit(eventName, ctx);
    }
  }

  /**
   * Stage 4: Build query
   */
  async _query(ctx) {
    // Query building is handled by QueryBuilder
    // This stage prepares the query context
    if (this.container.has('queryBuilder')) {
      const queryBuilder = this.container.resolve('queryBuilder');
      ctx.query = await queryBuilder.build(ctx);
    }
  }

  /**
   * Stage 5: Execute operation
   */
  async _execute(ctx) {
    const { operation, model, data, params, query } = ctx;
    const adapter = this.container.resolve('ormAdapter');

    console.log('=== OperationPipeline._execute ===');
    console.log('Operation:', operation);
    console.log('Model:', model);
    console.log('Query:', JSON.stringify(query, null, 2));

    // Resolve model object from model name
    const modelObj = adapter.getModel(model);

    switch (operation) {
      case 'findAll':
        ctx.result = await adapter.findAll(modelObj, query || {});
        console.log('After adapter.findAll, ctx.result count:', Array.isArray(ctx.result) ? ctx.result.length : 'NOT ARRAY');
        console.log('ctx.result sample:', ctx.result[0] ? JSON.stringify(ctx.result[0]).substring(0, 100) : 'EMPTY');
        
        // Get total count for pagination (without limit/offset)
        const countQuery = { ...query };
        delete countQuery.limit;
        delete countQuery.offset;
        ctx.metadata.totalCount = await adapter.count(modelObj, countQuery);
        console.log('Total count:', ctx.metadata.totalCount);
        break;

      case 'findOne':
        ctx.result = await adapter.findOne(model, params.id, query || {});
        break;

      case 'create':
        ctx.result = await adapter.create(modelObj, data);
        break;

      case 'update':
        ctx.result = await adapter.update(modelObj, params.id, data);
        break;

      case 'delete':
        ctx.result = await adapter.delete(modelObj, params.id);
        break;

      case 'count':
        ctx.result = await adapter.count(modelObj, query || {});
        break;

      case 'bulkDelete':
        // Use batch delete if available, otherwise fall back to individual deletes
        if (adapter.batchDelete) {
          ctx.result = await adapter.batchDelete(modelObj, params.ids);
        } else {
          const results = [];
          for (const id of params.ids) {
            results.push(await adapter.delete(modelObj, id));
          }
          ctx.result = { deleted: results.length, ids: params.ids };
        }
        break;

      case 'bulkUpdate':
        // Use batch update if available, otherwise fall back to individual updates
        if (adapter.batchUpdate) {
          ctx.result = await adapter.batchUpdate(modelObj, params.ids, data);
        } else {
          const results = [];
          for (const id of params.ids) {
            results.push(await adapter.update(modelObj, id, data));
          }
          ctx.result = { updated: results.length, ids: params.ids };
        }
        break;

      default:
        throw new ValidationError(`Unknown operation: ${operation}`);
    }
  }

  /**
   * Stage 6: Execute post-operation hooks
   */
  async _postHook(ctx) {
    // Execute lifecycle hooks via HookManager
    if (this.container.has('hookManager')) {
      const hookManager = this.container.resolve('hookManager');
      const hookType = `after${this.capitalize(ctx.operation)}`;
      await hookManager.execute(hookType, ctx);
    }

    // Also emit event for backward compatibility
    const eventBus = this.container.has('eventBus') 
      ? this.container.resolve('eventBus') 
      : null;

    if (eventBus) {
      const eventName = `after:${ctx.operation}`;
      await eventBus.emit(eventName, ctx);
    }
  }

  /**
   * Stage 7: Transform result
   */
  async _transform(ctx) {
    // Apply custom transformer if provided
    if (ctx.transformer) {
      ctx.result = await ctx.transformer(ctx.result, ctx);
    }

    // Default transformation
    if (ctx.result && typeof ctx.result === 'object') {
      ctx.metadata.recordCount = Array.isArray(ctx.result) 
        ? ctx.result.length 
        : 1;
    }
  }

  /**
   * Stage 8: Prepare response
   */
  async _respond(ctx) {
    // Calculate duration if not already set
    if (!ctx.duration && ctx.startTime) {
      ctx.endTime = Date.now();
      ctx.duration = ctx.endTime - ctx.startTime;
    }

    console.log('=== OperationPipeline._respond ===');
    console.log('Operation:', ctx.operation);
    console.log('ctx.result type:', Array.isArray(ctx.result) ? 'Array' : typeof ctx.result);
    console.log('ctx.result length:', Array.isArray(ctx.result) ? ctx.result.length : 'N/A');
    console.log('ctx.metadata.totalCount:', ctx.metadata.totalCount);

    // Format response based on operation
    // For list operations, use 'meta' with 'total' for UI compatibility
    if (ctx.operation === 'findAll') {
      ctx.response = {
        success: true,
        data: ctx.result,
        meta: {
          total: ctx.metadata.totalCount || (Array.isArray(ctx.result) ? ctx.result.length : 0),
          page: ctx.params?.page || 1,
          limit: ctx.params?.limit || 20
        }
      };
      console.log('Response data length:', ctx.response.data.length);
      console.log('Response meta:', JSON.stringify(ctx.response.meta));
    } else {
      // For other operations, use standard format
      ctx.response = {
        success: true,
        data: ctx.result,
        metadata: {
          operation: ctx.operation,
          model: ctx.model,
          duration: ctx.duration || 0,
          ...ctx.metadata
        }
      };
    }
  }

  /**
   * Helper: Capitalize first letter
   */
  capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }
}

module.exports = OperationPipeline;
