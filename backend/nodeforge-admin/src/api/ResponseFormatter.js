/**
 * ResponseFormatter - Format core results into HTTP responses
 * Framework-agnostic response formatting
 */

const { FrameworkError } = require('../errors');

class ResponseFormatter {
  /**
   * Format success response
   * @param {any} data - Response data
   * @param {number} statusCode - HTTP status code
   * @returns {Object} Formatted response
   */
  success(data, statusCode = 200) {
    return {
      statusCode,
      body: data
    };
  }

  /**
   * Format list response with pagination
   * @param {Object} result - Result from core engine
   * @returns {Object} Formatted response
   */
  list(result) {
    return this.success({
      data: result.rows || result.data || [],
      meta: {
        page: result.page || 1,
        limit: result.limit || 20,
        total: result.total || (result.rows ? result.rows.length : 0),
        pages: Math.ceil((result.total || 0) / (result.limit || 20))
      }
    });
  }

  /**
   * Format single record response
   * @param {Object} record - Single record
   * @returns {Object} Formatted response
   */
  single(record) {
    return this.success({ data: record });
  }

  /**
   * Format create response
   * @param {Object} record - Created record
   * @returns {Object} Formatted response
   */
  create(record) {
    return this.success({ data: record }, 201);
  }

  /**
   * Format update response
   * @param {Object} record - Updated record
   * @returns {Object} Formatted response
   */
  update(record) {
    return this.success({ data: record });
  }

  /**
   * Format delete response
   * @returns {Object} Formatted response
   */
  delete() {
    return this.success({ message: 'Record deleted successfully' });
  }

  /**
   * Format bulk operation response
   * @param {Object} result - Bulk operation result
   * @returns {Object} Formatted response
   */
  bulk(result) {
    return this.success({
      success: result.success,
      failed: result.failed,
      total: result.total,
      errors: result.errors || []
    });
  }

  /**
   * Format custom action response
   * @param {any} result - Action result
   * @returns {Object} Formatted response
   */
  action(result) {
    return this.success({ data: result });
  }

  /**
   * Format error response
   * @param {Error} error - Error object
   * @returns {Object} Formatted error response
   */
  error(error) {
    // Handle framework errors
    if (error instanceof FrameworkError) {
      return {
        statusCode: error.statusCode || 500,
        body: {
          error: error.name,
          message: error.message,
          details: error.details || {}
        }
      };
    }

    // Handle unknown errors
    return {
      statusCode: 500,
      body: {
        error: 'InternalServerError',
        message: error.message || 'An unexpected error occurred',
        details: {}
      }
    };
  }

  /**
   * Format validation error response
   * @param {Object} validationErrors - Validation errors
   * @returns {Object} Formatted error response
   */
  validationError(validationErrors) {
    return {
      statusCode: 400,
      body: {
        error: 'ValidationError',
        message: 'Validation failed',
        details: validationErrors
      }
    };
  }

  /**
   * Format not found response
   * @param {string} resource - Resource name
   * @returns {Object} Formatted error response
   */
  notFound(resource = 'Resource') {
    return {
      statusCode: 404,
      body: {
        error: 'NotFound',
        message: `${resource} not found`,
        details: {}
      }
    };
  }

  /**
   * Format unauthorized response
   * @returns {Object} Formatted error response
   */
  unauthorized() {
    return {
      statusCode: 401,
      body: {
        error: 'Unauthorized',
        message: 'Authentication required',
        details: {}
      }
    };
  }

  /**
   * Format forbidden response
   * @returns {Object} Formatted error response
   */
  forbidden() {
    return {
      statusCode: 403,
      body: {
        error: 'Forbidden',
        message: 'You do not have permission to perform this action',
        details: {}
      }
    };
  }
}

module.exports = ResponseFormatter;
