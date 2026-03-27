const FrameworkError = require('./FrameworkError');

/**
 * Error thrown when permission check fails
 */
class PermissionError extends FrameworkError {
  constructor(message, details = null) {
    super(message, 403, details);
  }
}

module.exports = PermissionError;
