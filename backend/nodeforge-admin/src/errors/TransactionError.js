const FrameworkError = require('./FrameworkError');

/**
 * Error thrown when transaction operations fail
 */
class TransactionError extends FrameworkError {
  constructor(message, details = null) {
    super(message, 500, details);
  }
}

module.exports = TransactionError;
