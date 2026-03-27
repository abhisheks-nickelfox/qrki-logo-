const { PerformanceError } = require('../errors');

/**
 * Performance Guard - Enforces performance limits
 */
class PerformanceGuard {
  constructor(config = {}) {
    this.config = {
      maxPageSize: config.maxPageSize || 100,
      defaultPageSize: config.defaultPageSize || 20,
      maxQueryTimeout: config.maxQueryTimeout || 30000, // 30 seconds
      maxRelationDepth: config.maxRelationDepth || 2,
      warnThreshold: config.warnThreshold || 1000, // 1 second
      ...config
    };
  }

  /**
   * Enforce pagination on query
   */
  enforcePagination(query) {
    let limit = parseInt(query.limit);
    const offset = parseInt(query.offset) || 0;

    // Handle invalid or missing limit
    if (isNaN(limit) || limit === 0) {
      limit = this.config.defaultPageSize;
    }

    if (limit < 1) {
      throw new PerformanceError('Page size must be at least 1');
    }

    if (limit > this.config.maxPageSize) {
      throw new PerformanceError(
        `Page size exceeds maximum allowed (${this.config.maxPageSize})`,
        { requested: limit, max: this.config.maxPageSize }
      );
    }

    if (offset < 0) {
      throw new PerformanceError('Offset must be non-negative');
    }

    return {
      ...query,
      limit: Math.min(limit, this.config.maxPageSize),
      offset
    };
  }

  /**
   * Check relation depth
   */
  checkRelationDepth(includes, currentDepth = 0) {
    if (currentDepth > this.config.maxRelationDepth) {
      throw new PerformanceError(
        `Relation depth exceeds maximum allowed (${this.config.maxRelationDepth})`,
        { depth: currentDepth, max: this.config.maxRelationDepth }
      );
    }

    if (Array.isArray(includes)) {
      includes.forEach(include => {
        if (include.include) {
          this.checkRelationDepth(include.include, currentDepth + 1);
        }
      });
    }
  }

  /**
   * Create query timeout wrapper
   */
  withTimeout(promise, timeout = this.config.maxQueryTimeout) {
    return Promise.race([
      promise,
      new Promise((_, reject) => {
        setTimeout(() => {
          reject(new PerformanceError(
            `Query exceeded timeout of ${timeout}ms`,
            { timeout }
          ));
        }, timeout);
      })
    ]);
  }

  /**
   * Measure and warn about slow operations
   */
  async measure(operation, fn) {
    const start = Date.now();
    
    try {
      const result = await fn();
      const duration = Date.now() - start;

      if (duration > this.config.warnThreshold) {
        console.warn(`[PerformanceWarning] ${operation} took ${duration}ms`);
      }

      return result;
    } catch (error) {
      const duration = Date.now() - start;
      console.error(`[PerformanceError] ${operation} failed after ${duration}ms`);
      throw error;
    }
  }

  /**
   * Validate query complexity
   */
  validateQueryComplexity(query) {
    // Check for full table scan indicators
    if (!query.limit && !query.where) {
      throw new PerformanceError(
        'Unbounded queries are not allowed. Please specify filters or pagination.'
      );
    }

    // Check relation depth
    if (query.include) {
      this.checkRelationDepth(query.include);
    }

    return true;
  }

  /**
   * Analyze query complexity and score it
   * @param {Object} query - Query object
   * @returns {number} Complexity score
   */
  analyzeComplexity(query) {
    let score = 0;

    // Include complexity
    if (query.include) {
      score += this.countIncludes(query.include) * 10;
    }

    // Where clause complexity
    if (query.where) {
      score += Object.keys(query.where).length * 5;
    }

    // Order complexity
    if (query.order) {
      score += Array.isArray(query.order) ? query.order.length * 2 : 2;
    }

    // Large limit penalty
    if (query.limit && query.limit > 50) {
      score += (query.limit - 50) / 10;
    }

    return score;
  }

  /**
   * Count total includes (recursive)
   * @param {Array} includes - Include array
   * @returns {number} Total count
   */
  countIncludes(includes) {
    if (!Array.isArray(includes)) {
      return 0;
    }

    let count = includes.length;
    for (const include of includes) {
      if (include.include) {
        count += this.countIncludes(include.include);
      }
    }

    return count;
  }

  /**
   * Enforce query complexity limit
   * @param {Object} query - Query object
   * @param {number} maxScore - Maximum allowed score (default: 100)
   */
  enforceComplexityLimit(query, maxScore = 100) {
    const score = this.analyzeComplexity(query);

    if (score > maxScore) {
      throw new PerformanceError(
        `Query complexity score (${score}) exceeds maximum allowed (${maxScore}). Simplify your query.`,
        { score, maxScore }
      );
    }

    return score;
  }

  /**
   * Check if fields are indexed
   * @param {string} modelName - Model name
   * @param {Array<string>} fields - Field names
   * @param {Object} modelMetadata - Model metadata with indexes
   */
  validateIndexedFields(modelName, fields, modelMetadata) {
    if (!modelMetadata || !modelMetadata.indexes) {
      return;
    }

    const indexedFields = new Set();
    for (const index of modelMetadata.indexes) {
      if (index.fields) {
        index.fields.forEach(field => indexedFields.add(field));
      }
    }

    for (const field of fields) {
      if (!indexedFields.has(field)) {
        console.warn(
          `⚠️  Performance Warning: Searching non-indexed field "${field}" on ${modelName}`
        );
      }
    }
  }
}

module.exports = PerformanceGuard;
