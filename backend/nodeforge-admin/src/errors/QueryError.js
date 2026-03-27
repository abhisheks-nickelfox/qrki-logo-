const FrameworkError = require('./FrameworkError');

/**
 * Error thrown when query execution fails
 */
class QueryError extends FrameworkError {
  constructor(message, code = 'QUERY_ERROR', details = {}) {
    // If called with old signature (message, details), adapt it
    if (typeof code === 'object' && !details) {
      details = code;
      code = 'QUERY_ERROR';
    }

    super(message, code, details);
    this.name = 'QueryError';
    this.statusCode = 400;
  }

  /**
   * Create a detailed query error with context
   */
  static create(message, options = {}) {
    const {
      model,
      operation,
      query,
      params,
      sql,
      suggestion,
      originalError
    } = options;

    const details = {
      model,
      operation,
      query,
      params,
      suggestion: suggestion || 'Check query parameters and model configuration'
    };

    // Add SQL if available (for debugging)
    if (sql) {
      details.debugInfo = { sql };
    }

    // Add original error if available
    if (originalError) {
      details.originalError = {
        message: originalError.message,
        stack: originalError.stack
      };
    }

    return new QueryError(message, 'QUERY_ERROR', details);
  }

  /**
   * Create a "no records found" error with helpful context
   */
  static noRecordsFound(modelName, query = {}) {
    return new QueryError(
      `No records found for model '${modelName}'`,
      'NO_RECORDS_FOUND',
      {
        model: modelName,
        query,
        suggestion: 'Check if data exists in the database. You can verify with: SELECT COUNT(*) FROM ' + modelName.toLowerCase()
      }
    );
  }

  /**
   * Create a "model not found" error
   */
  static modelNotFound(modelName, availableModels = []) {
    return new QueryError(
      `Model '${modelName}' not found`,
      'MODEL_NOT_FOUND',
      {
        model: modelName,
        availableModels: availableModels.slice(0, 10), // Show first 10
        suggestion: `Check model name (case-sensitive). Available models: ${availableModels.slice(0, 5).join(', ')}${availableModels.length > 5 ? '...' : ''}`
      }
    );
  }

  /**
   * Create an "invalid query" error
   */
  static invalidQuery(message, query, suggestion) {
    return new QueryError(
      message,
      'INVALID_QUERY',
      {
        query,
        suggestion: suggestion || 'Check query syntax and parameters'
      }
    );
  }
}

module.exports = QueryError;
