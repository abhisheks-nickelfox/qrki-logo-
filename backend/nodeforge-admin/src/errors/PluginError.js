const FrameworkError = require('./FrameworkError');

/**
 * Error thrown when plugin operations fail
 */
class PluginError extends FrameworkError {
  constructor(message, details = null) {
    super(message, 500, details);
  }
}

module.exports = PluginError;
