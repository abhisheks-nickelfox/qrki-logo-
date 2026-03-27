# NodeForge Admin - Data Layer Documentation

## Overview

The data layer provides abstraction over different ORMs and databases, with primary support for Sequelize. It handles query building, relationship resolution, and data validation.

## Architecture

```
Controller → QueryBuilder → ORMAdapter → Database
                ↓
         FilterParser → RelationResolver
```

## 1. SequelizeAdapter (`src/adapters/orm/SequelizeAdapter.js`)

### Purpose
Primary ORM adapter that provides Sequelize integration with NodeForge Admin, handling all database operations.

### Key Responsibilities
- Database connection management
- Model registration and validation
- Query execution and optimization
- Transaction management
- Relationship handling

### Implementation Details

```javascript
class SequelizeAdapter extends BaseORMAdapter {
  constructor(sequelize, options = {}) {
    super();
    this.sequelize = sequelize;
    this.models = new Map();
    this.options = {
      logging: options.logging || false,
      benchmark: options.benchmark || false,
      pool: options.pool || {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
      },
      ...options
    };
  }

  async initialize() {
    // Test database connection
    await this.testConnection();
    
    // Sync models if needed
    if (this.options.sync) {
      await this.syncModels();
    }
    
    // Setup hooks
    this.setupHooks();
    
    // Initialize performance monitoring
    this.setupPerformanceMonitoring();
  }

  async testConnection() {
    try {
      await this.sequelize.authenticate();
      logger.info('Database connection established successfully');
    } catch (error) {
      logger.error('Unable to connect to database', error);
      throw new Error(`Database connection failed: ${error.message}`);
    }
  }

  registerModel(model, config = {}) {
    // Validate model
    this.validateModel(model);
    
    // Extract model metadata
    const metadata = this.extractModelMetadata(model);
    
    // Store model and configuration
    this.models.set(model.name, {
      model,
      config,
      metadata
    });
    
    logger.debug('Model registered', { 
      name: model.name, 
      tableName: model.tableName 
    });
  }

  async findAll(modelName, options = {}) {
    const model = this.getModel(modelName);
    const query = this.buildQuery(model, options);
    
    try {
      const startTime = Date.now();
      const result = await model.findAll(query);
      
      this.recordQueryPerformance(modelName, 'findAll', Date.now() - startTime);
      
      return {
        data: result,
        count: result.length,
        metadata: this.extractResultMetadata(result, options)
      };
    } catch (error) {
      this.handleQueryError(error, modelName, 'findAll', query);
      throw error;
    }
  }

  async findByPk(modelName, id, options = {}) {
    const model = this.getModel(modelName);
    const query = this.buildQuery(model, options);
    
    try {
      const result = await model.findByPk(id, query);
      
      if (!result) {
        throw new NotFoundError(`${modelName} with id ${id} not found`);
      }
      
      return result;
    } catch (error) {
      this.handleQueryError(error, modelName, 'findByPk', { id, ...query });
      throw error;
    }
  }

  async create(modelName, data, options = {}) {
    const model = this.getModel(modelName);
    
    try {
      const result = await this.sequelize.transaction(async (transaction) => {
        const createOptions = { ...options, transaction };
        
        // Execute before hooks
        await this.executeHooks('beforeCreate', {
          model: modelName,
          data,
          transaction
        });
        
        // Create record
        const record = await model.create(data, createOptions);
        
        // Execute after hooks
        await this.executeHooks('afterCreate', {
          model: modelName,
          data,
          result: record,
          transaction
        });
        
        return record;
      });
      
      return result;
    } catch (error) {
      this.handleQueryError(error, modelName, 'create', data);
      throw error;
    }
  }

  async update(modelName, id, data, options = {}) {
    const model = this.getModel(modelName);
    
    try {
      const result = await this.sequelize.transaction(async (transaction) => {
        const updateOptions = { ...options, transaction };
        
        // Find existing record
        const existing = await model.findByPk(id, { transaction });
        if (!existing) {
          throw new NotFoundError(`${modelName} with id ${id} not found`);
        }
        
        // Execute before hooks
        await this.executeHooks('beforeUpdate', {
          model: modelName,
          id,
          data,
          existing,
          transaction
        });
        
        // Update record
        await existing.update(data, updateOptions);
        
        // Execute after hooks
        await this.executeHooks('afterUpdate', {
          model: modelName,
          id,
          data,
          result: existing,
          transaction
        });
        
        return existing;
      });
      
      return result;
    } catch (error) {
      this.handleQueryError(error, modelName, 'update', { id, data });
      throw error;
    }
  }

  async delete(modelName, id, options = {}) {
    const model = this.getModel(modelName);
    
    try {
      const result = await this.sequelize.transaction(async (transaction) => {
        const deleteOptions = { ...options, transaction };
        
        // Find existing record
        const existing = await model.findByPk(id, { transaction });
        if (!existing) {
          throw new NotFoundError(`${modelName} with id ${id} not found`);
        }
        
        // Execute before hooks
        await this.executeHooks('beforeDelete', {
          model: modelName,
          id,
          existing,
          transaction
        });
        
        // Delete record
        await existing.destroy(deleteOptions);
        
        // Execute after hooks
        await this.executeHooks('afterDelete', {
          model: modelName,
          id,
          existing,
          transaction
        });
        
        return { deleted: true, id };
      });
      
      return result;
    } catch (error) {
      this.handleQueryError(error, modelName, 'delete', { id });
      throw error;
    }
  }

  buildQuery(model, options = {}) {
    const query = {};
    
    // Add where conditions
    if (options.where) {
      query.where = this.buildWhereClause(options.where);
    }
    
    // Add includes
    if (options.include) {
      query.include = this.buildIncludes(model, options.include);
    }
    
    // Add ordering
    if (options.order) {
      query.order = this.buildOrderClause(options.order);
    }
    
    // Add pagination
    if (options.limit) {
      query.limit = options.limit;
    }
    if (options.offset) {
      query.offset = options.offset;
    }
    
    // Add field selection
    if (options.attributes) {
      query.attributes = options.attributes;
    }
    
    return query;
  }

  buildWhereClause(conditions) {
    const where = {};
    
    Object.keys(conditions).forEach(field => {
      const condition = conditions[field];
      
      if (typeof condition === 'object' && condition !== null) {
        // Handle operators
        where[field] = condition;
      } else {
        // Simple equality
        where[field] = condition;
      }
    });
    
    return where;
  }

  buildIncludes(model, includes) {
    return includes.map(include => {
      if (typeof include === 'string') {
        // Simple include
        const association = model.associations[include];
        if (!association) {
          throw new Error(`Association '${include}' not found on model '${model.name}'`);
        }
        return { model: association.target };
      }
      
      if (typeof include === 'object') {
        // Complex include with nested relationships
        return this.buildComplexInclude(model, include);
      }
      
      return include;
    });
  }

  buildComplexInclude(model, include) {
    const association = model.associations[include.model];
    if (!association) {
      throw new Error(`Association '${include.model}' not found on model '${model.name}'`);
    }
    
    const result = {
      model: association.target,
      as: include.as || include.model
    };
    
    // Add nested includes
    if (include.include) {
      result.include = this.buildIncludes(association.target, include.include);
    }
    
    // Add where conditions
    if (include.where) {
      result.where = this.buildWhereClause(include.where);
    }
    
    return result;
  }

  extractModelMetadata(model) {
    const attributes = model.rawAttributes;
    const fields = {};
    
    Object.keys(attributes).forEach(fieldName => {
      const attr = attributes[fieldName];
      fields[fieldName] = {
        type: this.mapSequelizeType(attr.type),
        allowNull: attr.allowNull !== false,
        primaryKey: attr.primaryKey || false,
        autoIncrement: attr.autoIncrement || false,
        defaultValue: attr.defaultValue,
        unique: attr.unique || false,
        references: attr.references || null,
        validate: attr.validate || {}
      };
    });
    
    return {
      name: model.name,
      tableName: model.tableName,
      fields,
      associations: this.extractAssociations(model),
      indexes: this.extractIndexes(model),
      hooks: this.extractHooks(model)
    };
  }

  mapSequelizeType(sequelizeType) {
    const typeMap = {
      [DataTypes.STRING]: 'string',
      [DataTypes.TEXT]: 'text',
      [DataTypes.INTEGER]: 'integer',
      [DataTypes.BIGINT]: 'bigint',
      [DataTypes.FLOAT]: 'float',
      [DataTypes.DOUBLE]: 'double',
      [DataTypes.DECIMAL]: 'decimal',
      [DataTypes.BOOLEAN]: 'boolean',
      [DataTypes.DATE]: 'date',
      [DataTypes.DATEONLY]: 'dateonly',
      [DataTypes.TIME]: 'time',
      [DataTypes.JSON]: 'json',
      [DataTypes.JSONB]: 'jsonb',
      [DataTypes.UUID]: 'uuid',
      [DataTypes.ENUM]: 'enum'
    };
    
    return typeMap[sequelizeType.constructor] || 'unknown';
  }
}
```

### Configuration Options

```javascript
{
  // Database connection
  sequelize: sequelizeInstance,      // Required: Sequelize instance
  
  // Connection options
  logging: false,                    // SQL query logging
  benchmark: true,                   // Query performance benchmarking
  
  // Connection pool
  pool: {
    max: 5,                         // Maximum connections
    min: 0,                         // Minimum connections
    acquire: 30000,                 // Connection acquire timeout
    idle: 10000                     // Connection idle timeout
  },
  
  // Model synchronization
  sync: false,                      // Auto-sync models
  force: false,                     // Force sync (drops tables)
  alter: false,                     // Alter existing tables
  
  // Query options
  defaultLimit: 20,                 // Default query limit
  maxLimit: 1000,                   // Maximum query limit
  
  // Performance monitoring
  slowQueryThreshold: 1000,         // Slow query threshold (ms)
  enableQueryLogging: true,         // Enable query performance logging
  
  // Transaction options
  isolationLevel: 'READ_COMMITTED', // Default isolation level
  autocommit: true,                 // Auto-commit transactions
  
  // Validation options
  validateBeforeSave: true,         // Validate before save
  skipValidation: false             // Skip validation
}
```

## 2. QueryBuilder (`src/query/QueryBuilder.js`)

### Purpose
Builds complex database queries with filtering, sorting, pagination, and relationship inclusion.

### Key Responsibilities
- Dynamic query construction
- Filter application
- Sorting and pagination
- Relationship inclusion
- Query optimization

### Implementation Details

```javascript
class QueryBuilder {
  constructor(model, adapter) {
    this.model = model;
    this.adapter = adapter;
    this.query = {};
    this.includes = [];
    this.filters = {};
    this.sorts = [];
    this.pagination = {};
  }

  filter(conditions) {
    this.filters = { ...this.filters, ...conditions };
    return this;
  }

  search(term, fields = []) {
    if (term && fields.length > 0) {
      const searchConditions = {
        [Op.or]: fields.map(field => ({
          [field]: {
            [Op.iLike]: `%${term}%`
          }
        }))
      };
      
      this.filters = {
        ...this.filters,
        ...searchConditions
      };
    }
    
    return this;
  }

  sort(field, direction = 'ASC') {
    if (field.startsWith('-')) {
      this.sorts.push([field.substring(1), 'DESC']);
    } else {
      this.sorts.push([field, direction.toUpperCase()]);
    }
    
    return this;
  }

  include(relationships) {
    if (Array.isArray(relationships)) {
      this.includes.push(...relationships);
    } else {
      this.includes.push(relationships);
    }
    
    return this;
  }

  paginate(page = 1, limit = 20) {
    this.pagination = {
      limit: Math.min(limit, 1000), // Max limit of 1000
      offset: (page - 1) * limit
    };
    
    return this;
  }

  fields(fieldList) {
    if (Array.isArray(fieldList)) {
      this.query.attributes = fieldList;
    }
    
    return this;
  }

  build() {
    const query = { ...this.query };
    
    // Add filters
    if (Object.keys(this.filters).length > 0) {
      query.where = this.filters;
    }
    
    // Add includes
    if (this.includes.length > 0) {
      query.include = this.adapter.buildIncludes(this.model, this.includes);
    }
    
    // Add sorting
    if (this.sorts.length > 0) {
      query.order = this.sorts;
    }
    
    // Add pagination
    if (this.pagination.limit) {
      query.limit = this.pagination.limit;
      query.offset = this.pagination.offset || 0;
    }
    
    return query;
  }

  async execute() {
    const query = this.build();
    return await this.adapter.findAll(this.model.name, { ...query });
  }

  async count() {
    const query = this.build();
    delete query.limit;
    delete query.offset;
    delete query.order;
    
    return await this.adapter.count(this.model.name, query);
  }
}
```

### Usage Examples

```javascript
// Basic query
const users = await new QueryBuilder(User, adapter)
  .filter({ status: 'active' })
  .sort('name')
  .paginate(1, 20)
  .execute();

// Complex query with search and relationships
const posts = await new QueryBuilder(Post, adapter)
  .search('javascript', ['title', 'content'])
  .filter({ published: true })
  .include(['author', 'comments.user'])
  .sort('-createdAt')
  .fields(['id', 'title', 'createdAt'])
  .paginate(2, 10)
  .execute();

// Count query
const totalUsers = await new QueryBuilder(User, adapter)
  .filter({ status: 'active' })
  .count();
```

## 3. FilterParser (`src/query/FilterParser.js`)

### Purpose
Parses complex filter expressions from API requests into database query conditions.

### Key Responsibilities
- Filter expression parsing
- Operator mapping
- Type conversion
- Validation

### Implementation Details

```javascript
class FilterParser {
  constructor() {
    this.operators = {
      'eq': Op.eq,
      'ne': Op.ne,
      'gt': Op.gt,
      'gte': Op.gte,
      'lt': Op.lt,
      'lte': Op.lte,
      'like': Op.like,
      'ilike': Op.iLike,
      'in': Op.in,
      'nin': Op.notIn,
      'between': Op.between,
      'null': Op.is,
      'notnull': Op.not,
      'regexp': Op.regexp,
      'iregexp': Op.iRegexp
    };
  }

  parse(filters, model) {
    if (!filters || typeof filters !== 'object') {
      return {};
    }

    const conditions = {};
    
    Object.keys(filters).forEach(field => {
      const value = filters[field];
      conditions[field] = this.parseFieldFilter(field, value, model);
    });

    return conditions;
  }

  parseFieldFilter(field, value, model) {
    // Handle special operators
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      return this.parseOperatorFilter(value, field, model);
    }

    // Handle array values (IN operator)
    if (Array.isArray(value)) {
      return { [Op.in]: value.map(v => this.convertValue(v, field, model)) };
    }

    // Handle simple equality
    return this.convertValue(value, field, model);
  }

  parseOperatorFilter(operatorObj, field, model) {
    const conditions = {};
    
    Object.keys(operatorObj).forEach(operator => {
      const value = operatorObj[operator];
      const sequelizeOp = this.operators[operator];
      
      if (!sequelizeOp) {
        throw new Error(`Unknown operator: ${operator}`);
      }

      if (operator === 'between') {
        if (!Array.isArray(value) || value.length !== 2) {
          throw new Error('Between operator requires array with 2 values');
        }
        conditions[sequelizeOp] = value.map(v => this.convertValue(v, field, model));
      } else if (operator === 'in' || operator === 'nin') {
        if (!Array.isArray(value)) {
          throw new Error(`${operator} operator requires array value`);
        }
        conditions[sequelizeOp] = value.map(v => this.convertValue(v, field, model));
      } else if (operator === 'null') {
        conditions[sequelizeOp] = null;
      } else if (operator === 'notnull') {
        conditions[sequelizeOp] = null;
      } else {
        conditions[sequelizeOp] = this.convertValue(value, field, model);
      }
    });

    return conditions;
  }

  convertValue(value, field, model) {
    // Get field type from model
    const fieldType = this.getFieldType(field, model);
    
    // Convert based on type
    switch (fieldType) {
      case 'integer':
      case 'bigint':
        return parseInt(value);
        
      case 'float':
      case 'double':
      case 'decimal':
        return parseFloat(value);
        
      case 'boolean':
        if (typeof value === 'string') {
          return value.toLowerCase() === 'true';
        }
        return Boolean(value);
        
      case 'date':
        if (typeof value === 'string') {
          return new Date(value);
        }
        return value;
        
      case 'json':
      case 'jsonb':
        if (typeof value === 'string') {
          try {
            return JSON.parse(value);
          } catch (e) {
            return value;
          }
        }
        return value;
        
      default:
        return value;
    }
  }

  getFieldType(field, model) {
    const attribute = model.rawAttributes[field];
    if (!attribute) {
      return 'string'; // Default type
    }
    
    return this.mapSequelizeType(attribute.type);
  }
}
```

### Filter Examples

```javascript
// Simple filters
GET /api/users?filter[status]=active&filter[age]=25
// Result: { status: 'active', age: 25 }

// Operator filters
GET /api/users?filter[age][gte]=18&filter[age][lt]=65
// Result: { age: { [Op.gte]: 18, [Op.lt]: 65 } }

// Array filters (IN operator)
GET /api/users?filter[status][in]=active,pending
// Result: { status: { [Op.in]: ['active', 'pending'] } }

// Between filter
GET /api/posts?filter[createdAt][between]=2024-01-01,2024-12-31
// Result: { createdAt: { [Op.between]: [Date, Date] } }

// Null filters
GET /api/users?filter[deletedAt][null]=true
// Result: { deletedAt: { [Op.is]: null } }

// Like filters
GET /api/users?filter[name][like]=%john%
// Result: { name: { [Op.like]: '%john%' } }
```

## 4. RelationResolver (`src/query/RelationResolver.js`)

### Purpose
Resolves and manages model relationships for query inclusion and data population.

### Key Responsibilities
- Relationship detection
- Include generation
- Nested relationship handling
- Circular reference prevention

### Implementation Details

```javascript
class RelationResolver {
  constructor(model) {
    this.model = model;
    this.associations = model.associations;
    this.resolvedIncludes = new Map();
  }

  resolveIncludes(includeList, maxDepth = 3) {
    if (!Array.isArray(includeList)) {
      includeList = [includeList];
    }

    return includeList.map(include => 
      this.resolveInclude(include, 0, maxDepth, new Set())
    );
  }

  resolveInclude(include, currentDepth, maxDepth, visited) {
    if (currentDepth >= maxDepth) {
      throw new Error(`Maximum include depth (${maxDepth}) exceeded`);
    }

    if (typeof include === 'string') {
      return this.resolveSimpleInclude(include, currentDepth, maxDepth, visited);
    }

    if (typeof include === 'object') {
      return this.resolveComplexInclude(include, currentDepth, maxDepth, visited);
    }

    throw new Error(`Invalid include format: ${include}`);
  }

  resolveSimpleInclude(relationName, currentDepth, maxDepth, visited) {
    // Check for nested relationships (e.g., "posts.comments")
    if (relationName.includes('.')) {
      return this.resolveNestedInclude(relationName, currentDepth, maxDepth, visited);
    }

    // Get association
    const association = this.associations[relationName];
    if (!association) {
      throw new Error(`Association '${relationName}' not found on model '${this.model.name}'`);
    }

    // Check for circular references
    const visitKey = `${this.model.name}.${relationName}`;
    if (visited.has(visitKey)) {
      throw new Error(`Circular reference detected: ${visitKey}`);
    }

    return {
      model: association.target,
      as: association.as || relationName,
      association: association
    };
  }

  resolveNestedInclude(relationPath, currentDepth, maxDepth, visited) {
    const parts = relationPath.split('.');
    const rootRelation = parts[0];
    const nestedPath = parts.slice(1).join('.');

    const rootAssociation = this.associations[rootRelation];
    if (!rootAssociation) {
      throw new Error(`Association '${rootRelation}' not found on model '${this.model.name}'`);
    }

    // Resolve nested includes recursively
    const nestedResolver = new RelationResolver(rootAssociation.target);
    const nestedIncludes = nestedResolver.resolveIncludes(
      [nestedPath], 
      maxDepth, 
      new Set([...visited, `${this.model.name}.${rootRelation}`])
    );

    return {
      model: rootAssociation.target,
      as: rootAssociation.as || rootRelation,
      association: rootAssociation,
      include: nestedIncludes
    };
  }

  resolveComplexInclude(includeObj, currentDepth, maxDepth, visited) {
    const relationName = includeObj.model || includeObj.association;
    const association = this.associations[relationName];
    
    if (!association) {
      throw new Error(`Association '${relationName}' not found on model '${this.model.name}'`);
    }

    const result = {
      model: association.target,
      as: includeObj.as || association.as || relationName,
      association: association
    };

    // Add where conditions
    if (includeObj.where) {
      result.where = includeObj.where;
    }

    // Add attributes selection
    if (includeObj.attributes) {
      result.attributes = includeObj.attributes;
    }

    // Add ordering
    if (includeObj.order) {
      result.order = includeObj.order;
    }

    // Add nested includes
    if (includeObj.include) {
      const nestedResolver = new RelationResolver(association.target);
      result.include = nestedResolver.resolveIncludes(
        includeObj.include,
        maxDepth,
        new Set([...visited, `${this.model.name}.${relationName}`])
      );
    }

    return result;
  }

  getRelationshipType(relationName) {
    const association = this.associations[relationName];
    if (!association) {
      return null;
    }

    return association.associationType;
  }

  getRelatedModel(relationName) {
    const association = this.associations[relationName];
    if (!association) {
      return null;
    }

    return association.target;
  }

  getAllRelationships() {
    return Object.keys(this.associations).map(name => ({
      name,
      type: this.associations[name].associationType,
      target: this.associations[name].target.name,
      foreignKey: this.associations[name].foreignKey,
      sourceKey: this.associations[name].sourceKey
    }));
  }
}
```

### Relationship Examples

```javascript
// Simple relationship inclusion
GET /api/users?include=profile
// Result: Include user's profile

// Multiple relationships
GET /api/users?include=profile,posts,roles
// Result: Include profile, posts, and roles

// Nested relationships
GET /api/users?include=posts.comments.author
// Result: Include posts with their comments and comment authors

// Complex relationship with conditions
GET /api/users?include[posts][where][published]=true&include[posts][order]=createdAt DESC
// Result: Include only published posts, ordered by creation date
```

## 5. SearchParser (`src/query/SearchParser.js`)

### Purpose
Handles full-text search functionality across multiple fields with ranking and relevance.

### Implementation Details

```javascript
class SearchParser {
  constructor() {
    this.defaultSearchFields = ['name', 'title', 'description'];
    this.searchOperators = {
      'contains': Op.iLike,
      'startsWith': Op.iLike,
      'endsWith': Op.iLike,
      'exact': Op.eq,
      'regexp': Op.regexp
    };
  }

  parse(searchTerm, searchFields = [], options = {}) {
    if (!searchTerm || typeof searchTerm !== 'string') {
      return {};
    }

    const fields = searchFields.length > 0 ? searchFields : this.defaultSearchFields;
    const operator = options.operator || 'contains';
    const caseSensitive = options.caseSensitive || false;

    return this.buildSearchConditions(searchTerm, fields, operator, caseSensitive);
  }

  buildSearchConditions(term, fields, operator, caseSensitive) {
    const conditions = fields.map(field => {
      return this.buildFieldCondition(field, term, operator, caseSensitive);
    });

    return {
      [Op.or]: conditions
    };
  }

  buildFieldCondition(field, term, operator, caseSensitive) {
    const sequelizeOp = this.searchOperators[operator] || Op.iLike;
    let searchValue = term;

    switch (operator) {
      case 'contains':
        searchValue = `%${term}%`;
        break;
      case 'startsWith':
        searchValue = `${term}%`;
        break;
      case 'endsWith':
        searchValue = `%${term}`;
        break;
      case 'exact':
        searchValue = term;
        break;
    }

    if (caseSensitive && (operator === 'contains' || operator === 'startsWith' || operator === 'endsWith')) {
      return { [field]: { [Op.like]: searchValue } };
    }

    return { [field]: { [sequelizeOp]: searchValue } };
  }
}
```

## Performance Optimization

### 1. Query Optimization
```javascript
// Automatic query optimization
const optimizer = new QueryOptimizer();
const optimizedQuery = optimizer.optimize(query, {
  // Skip unnecessary COUNT queries
  includeCount: false,
  
  // Limit selected fields
  selectFields: ['id', 'name', 'email'],
  
  // Optimize includes
  maxIncludeDepth: 2,
  
  // Use indexes
  useIndexes: true
});
```

### 2. Connection Pooling
```javascript
// Optimized connection pool configuration
const sequelize = new Sequelize(database, username, password, {
  pool: {
    max: 20,          // Maximum connections
    min: 5,           // Minimum connections
    acquire: 30000,   // Connection acquire timeout
    idle: 10000,      // Connection idle timeout
    evict: 1000       // Connection eviction interval
  }
});
```

### 3. Query Caching
```javascript
// Query result caching
const cachedQuery = await queryCache.get(queryKey, async () => {
  return await model.findAll(query);
}, { ttl: 300 }); // 5 minutes cache
```

This comprehensive data layer documentation provides the foundation for understanding, debugging, and extending the data access functionality of NodeForge Admin.