const FrameworkError = require('./FrameworkError');

/**
 * Centralized error handler for the framework
 */
class ErrorHandler {
  constructor(logger = console) {
    this.logger = logger;
  }

  /**
   * Handle error and format response
   */
  handle(error, req = null, res = null) {
    // Handle Sequelize validation errors
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      const errors = {};
      if (error.errors && Array.isArray(error.errors)) {
        error.errors.forEach(err => {
          errors[err.path] = err.message;
        });
      }
      
      const validationError = {
        success: false,
        error: 'ValidationError',
        message: error.message || 'Validation failed',
        errors: errors,
        statusCode: 400,
        timestamp: new Date().toISOString()
      };
      
      this.logger.error('[ValidationError]', error.message, errors);
      
      if (res) {
        return res.status(400).json(validationError);
      }
      return validationError;
    }
    
    if (error instanceof FrameworkError) {
      this.logger.error(`[${error.name}] ${error.message}`, {
        statusCode: error.statusCode,
        details: error.details,
        stack: error.stack
      });

      if (res) {
        return res.status(error.statusCode).json(error.toJSON());
      }
      return error.toJSON();
    }

    // Handle unknown errors
    this.logger.error('[UnknownError]', error);
    
    const genericError = {
      success: false,
      error: 'InternalServerError',
      message: 'An unexpected error occurred',
      statusCode: 500,
      timestamp: new Date().toISOString()
    };

    if (res) {
      return res.status(500).json(genericError);
    }
    return genericError;
  }

  /**
   * Express middleware for error handling
   */
  middleware() {
    return (error, req, res, next) => {
      this.handle(error, req, res);
    };
  }
}

module.exports = ErrorHandler;
