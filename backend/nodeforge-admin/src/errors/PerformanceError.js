const FrameworkError = require('./FrameworkError');

/**
 * Error thrown when performance limits are exceeded
 */
class PerformanceError extends FrameworkError {
  constructor(message, details = null) {
    super(message, 413, details);
  }
}

module.exports = PerformanceError;
