const FrameworkError = require('./FrameworkError');

/**
 * Error thrown when validation fails
 */
class ValidationError extends FrameworkError {
  constructor(message, details = null) {
    super(message, 400, details);
  }
}

module.exports = ValidationError;
