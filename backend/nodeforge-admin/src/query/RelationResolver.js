const { QueryError } = require('../errors');

/**
 * Relation Resolver - Handles relation loading and nested queries
 */
class RelationResolver {
  constructor(adapter, performanceGuard) {
    this.adapter = adapter;
    this.performanceGuard = performanceGuard;
  }

  /**
   * Resolve relations to include in query
   * @param {Array|string} include - Relations to include
   * @param {Object} modelMetadata - Model metadata
   * @returns {Array} ORM-specific include clause
   */
  resolve(include, modelMetadata) {
    if (!include) {
      return [];
    }

    // String format: "author,comments"
    if (typeof include === 'string') {
      return this.parseString(include, modelMetadata);
    }

    // Array format: ["author", "comments"] or [{ model: "Author", as: "author" }]
    if (Array.isArray(include)) {
      return this.parseArray(include, modelMetadata);
    }

    // Object format: { model: "Author", as: "author" }
    if (typeof include === 'object') {
      return [this.parseObject(include, modelMetadata)];
    }

    throw new QueryError('Invalid include format');
  }

  /**
   * Parse string format: "author,comments"
   */
  parseString(include, modelMetadata) {
    const relations = include.split(',').map(s => s.trim());
    return relations.map(relation => this.buildInclude(relation, modelMetadata));
  }

  /**
   * Parse array format
   */
  parseArray(include, modelMetadata) {
    return include.map(item => {
      if (typeof item === 'string') {
        return this.buildInclude(item, modelMetadata);
      }
      if (typeof item === 'object') {
        return this.parseObject(item, modelMetadata);
      }
      throw new QueryError('Invalid include array item');
    });
  }

  /**
   * Parse object format with nested includes
   */
  parseObject(include, modelMetadata) {
    const relation = include.relation || include.model || include.as;
    
    if (!relation) {
      throw new QueryError('Include object must specify relation, model, or as');
    }

    // Validate relation exists
    this.validateRelation(relation, modelMetadata);

    const result = this.buildInclude(relation, modelMetadata);

    // Handle nested includes
    if (include.include) {
      const relationMeta = this.getRelationMetadata(relation, modelMetadata);
      result.include = this.resolve(include.include, relationMeta);
      
      // Check depth
      if (this.performanceGuard) {
        this.performanceGuard.checkRelationDepth(result.include);
      }
    }

    // Handle where clause on relation
    if (include.where) {
      result.where = include.where;
    }

    // Handle attributes selection
    if (include.attributes) {
      result.attributes = include.attributes;
    }

    // Handle required (INNER JOIN vs LEFT JOIN)
    if (include.required !== undefined) {
      result.required = include.required;
    }

    return result;
  }

  /**
   * Build include object for a relation
   */
  buildInclude(relation, modelMetadata) {
    const relationMeta = this.getRelationMetadata(relation, modelMetadata);

    if (!relationMeta) {
      throw new QueryError(`Relation '${relation}' not found in model`);
    }

    return this.adapter.buildInclude(relationMeta);
  }

  /**
   * Validate relation exists in model (case-insensitive)
   */
  validateRelation(relation, modelMetadata) {
    if (!modelMetadata || !modelMetadata.relations) {
      return true; // Skip validation if no metadata
    }

    const relationLower = relation.toLowerCase();

    // Handle object format
    if (typeof modelMetadata.relations === 'object' && !Array.isArray(modelMetadata.relations)) {
      const exists = Object.entries(modelMetadata.relations).some(([key, r]) => 
        key.toLowerCase() === relationLower || 
        (r.as && r.as.toLowerCase() === relationLower)
      );
      
      if (!exists) {
        throw new QueryError(`Invalid relation: ${relation}`);
      }
      
      return true;
    }

    // Handle array format
    const exists = modelMetadata.relations.some(r => 
      (r.name && r.name.toLowerCase() === relationLower) || 
      (r.as && r.as.toLowerCase() === relationLower)
    );

    if (!exists) {
      throw new QueryError(`Invalid relation: ${relation}`);
    }

    return true;
  }

  /**
   * Get relation metadata (case-insensitive)
   */
  getRelationMetadata(relation, modelMetadata) {
    if (!modelMetadata || !modelMetadata.relations) {
      return null;
    }

    const relationLower = relation.toLowerCase();

    // Handle object format: { relation1: { type: 'belongsTo' }, ... }
    if (typeof modelMetadata.relations === 'object' && !Array.isArray(modelMetadata.relations)) {
      // Check by key name first (exact match)
      if (modelMetadata.relations[relation]) {
        return modelMetadata.relations[relation];
      }
      
      // Check by key name (case-insensitive)
      for (const [key, relationDef] of Object.entries(modelMetadata.relations)) {
        if (key.toLowerCase() === relationLower) {
          return relationDef;
        }
      }
      
      // Check by 'as' property (case-insensitive)
      for (const [key, relationDef] of Object.entries(modelMetadata.relations)) {
        if (relationDef.as && relationDef.as.toLowerCase() === relationLower) {
          return relationDef;
        }
      }
      
      return null;
    } else if (Array.isArray(modelMetadata.relations)) {
      // Handle array format: [{ name: 'relation1', type: 'belongsTo' }, ...]
      return modelMetadata.relations.find(r => 
        (r.name && r.name.toLowerCase() === relationLower) || 
        (r.as && r.as.toLowerCase() === relationLower)
      );
    }

    return null;
  }

  /**
   * Resolve searchable relations
   * Only allows searching in explicitly declared searchable relations
   */
  resolveSearchableRelations(modelMetadata) {
    if (!modelMetadata || !modelMetadata.searchableRelations) {
      return [];
    }

    return modelMetadata.searchableRelations.map(relation => {
      return this.buildInclude(relation, modelMetadata);
    });
  }
}

module.exports = RelationResolver;
