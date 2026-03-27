const FilterParser = require('./FilterParser');
const SortParser = require('./SortParser');
const SearchParser = require('./SearchParser');
const RelationResolver = require('./RelationResolver');

/**
 * Query Builder - Assembles all query parsers into a unified query
 */
class QueryBuilder {
  constructor(adapter, performanceGuard) {
    this.adapter = adapter;
    this.performanceGuard = performanceGuard;
    
    this.filterParser = new FilterParser(adapter);
    this.sortParser = new SortParser(adapter);
    this.searchParser = new SearchParser(adapter);
    this.relationResolver = new RelationResolver(adapter, performanceGuard);
  }

  /**
   * Resolve search fields from config, metadata, or auto-detection
   * Priority: config.searchFields > metadata.searchFields > auto-detect
   * @param {Object} modelMetadata - Model metadata from ORM adapter
   * @param {Object} modelConfig - Model configuration from registry
   * @returns {Array} Array of field names to search
   */
  resolveSearchFields(modelMetadata, modelConfig) {
    // Priority 1: Use searchFields from model config (only if not empty)
    if (modelConfig?.searchFields?.length > 0) {
      return modelConfig.searchFields;
    }
    
    // Priority 2: Use searchFields from metadata (legacy support)
    if (modelMetadata?.searchFields?.length > 0) {
      return modelMetadata.searchFields;
    }
    
    // Priority 3: Auto-detect searchable fields from metadata
    const autoDetected = this.autoDetectSearchFields(modelMetadata);
    if (autoDetected.length > 0) {
      return autoDetected;
    }
    
    return [];
  }

  /**
   * Auto-detect searchable fields from model metadata
   * Looks for STRING and TEXT fields, limited to first 5 for performance
   * @param {Object} modelMetadata - Model metadata
   * @returns {Array} Array of searchable field names
   */
  autoDetectSearchFields(modelMetadata) {
    if (!modelMetadata?.fields) {
      return [];
    }

    const searchableTypes = ['STRING', 'TEXT'];
    const searchableFields = [];

    // Handle object format: { field1: { type: 'STRING' }, ... }
    if (typeof modelMetadata.fields === 'object' && !Array.isArray(modelMetadata.fields)) {
      for (const [fieldName, fieldDef] of Object.entries(modelMetadata.fields)) {
        if (searchableTypes.includes(fieldDef.type)) {
          searchableFields.push(fieldName);
          if (searchableFields.length >= 5) break; // Limit for performance
        }
      }
    } else if (Array.isArray(modelMetadata.fields)) {
      // Handle array format: [{ name: 'field1', type: 'STRING' }, ...]
      for (const field of modelMetadata.fields) {
        if (searchableTypes.includes(field.type)) {
          searchableFields.push(field.name);
          if (searchableFields.length >= 5) break; // Limit for performance
        }
      }
    }

    return searchableFields;
  }

  /**
   * Build complete query from request parameters
   * @param {Object} context - Operation context
   * @returns {Object} ORM-specific query object
   */
  async build(context) {
    const { params = {}, model, modelRegistry, container } = context;
    const query = {};

    // Get model metadata and config
    const modelMetadata = modelRegistry 
      ? modelRegistry.getMetadata(model)
      : null;
    
    // Try to get config from configManager if available
    let modelConfig = null;
    if (container && container.has && container.has('configManager')) {
      const configManager = container.resolve('configManager');
      modelConfig = configManager.getConfig(model);
    } else if (modelRegistry) {
      modelConfig = modelRegistry.getConfig(model);
    }

    // 1. Parse filters
    if (params.filter || params.where) {
      query.where = this.filterParser.parse(
        params.filter || params.where,
        modelMetadata,
        modelConfig
      );
    }

    // 2. Parse search
    if (params.search) {
      const searchFields = this.resolveSearchFields(modelMetadata, modelConfig);
      
      if (searchFields && searchFields.length > 0) {
        const searchClause = this.searchParser.parse(
          params.search,
          searchFields,
          modelMetadata
        );

        if (searchClause) {
          // Combine with existing where clause
          if (query.where) {
            query.where = this.adapter.combineConditions(
              [query.where, searchClause],
              'AND'
            );
          } else {
            query.where = searchClause;
          }
        }
      }
    }

    // 3. Parse sort
    if (params.sort || params.order) {
      query.order = this.sortParser.parse(
        params.sort || params.order,
        modelMetadata
      );
    }

    // 4. Parse relations
    if (params.include) {
      query.include = this.relationResolver.resolve(
        params.include,
        modelMetadata
      );
    }

    // 5. Parse attributes (field selection)
    if (params.attributes || params.fields) {
      query.attributes = this.parseAttributes(
        params.attributes || params.fields,
        modelMetadata
      );
    }

    // 6. Apply pagination with performance guard
    if (this.performanceGuard) {
      const paginatedQuery = this.performanceGuard.enforcePagination({
        limit: params.limit,
        offset: params.offset
      });
      query.limit = paginatedQuery.limit;
      query.offset = paginatedQuery.offset;
    } else {
      query.limit = parseInt(params.limit) || 20;
      query.offset = parseInt(params.offset) || 0;
    }

    // 7. Validate query complexity
    if (this.performanceGuard) {
      this.performanceGuard.validateQueryComplexity(query);
    }

    return query;
  }

  /**
   * Parse attributes for field selection
   */
  parseAttributes(attributes, modelMetadata) {
    if (!attributes) {
      return undefined;
    }

    // String format: "id,name,email"
    if (typeof attributes === 'string') {
      return attributes.split(',').map(s => s.trim());
    }

    // Array format: ["id", "name", "email"]
    if (Array.isArray(attributes)) {
      return attributes;
    }

    // Object format: { include: ["id", "name"], exclude: ["password"] }
    if (typeof attributes === 'object') {
      return attributes;
    }

    return undefined;
  }

  /**
   * Build query for count operation
   */
  async buildCount(context) {
    const query = await this.build(context);
    
    // Remove pagination for count
    delete query.limit;
    delete query.offset;
    delete query.order;

    return query;
  }

  /**
   * Build query for bulk operations
   */
  async buildBulk(context) {
    const { params = {}, model, modelRegistry } = context;
    const query = {};

    const modelMetadata = modelRegistry 
      ? modelRegistry.getMetadata(model)
      : null;

    // Only parse filters for bulk operations
    if (params.filter || params.where) {
      query.where = this.filterParser.parse(
        params.filter || params.where,
        modelMetadata
      );
    }

    // Validate that where clause exists (prevent accidental bulk operations on all records)
    if (!query.where || Object.keys(query.where).length === 0) {
      throw new Error('Bulk operations require a where clause to prevent accidental updates');
    }

    return query;
  }
}

module.exports = QueryBuilder;
