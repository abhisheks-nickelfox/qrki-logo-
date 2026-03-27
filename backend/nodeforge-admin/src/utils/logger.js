/**
 * Debug Logger
 * Provides namespaced debug logging using the debug package
 * Enable with: DEBUG=nodeforge:* npm start
 */

let debug;
try {
  debug = require('debug');
} catch (error) {
  // Fallback if debug package not installed
  debug = (namespace) => () => {};
}

const loggers = {
  adapter: debug('nodeforge:adapter'),
  query: debug('nodeforge:query'),
  pipeline: debug('nodeforge:pipeline'),
  api: debug('nodeforge:api'),
  core: debug('nodeforge:core'),
  validation: debug('nodeforge:validation'),
  hooks: debug('nodeforge:hooks'),
  permissions: debug('nodeforge:permissions'),
  bulk: debug('nodeforge:bulk')
};

/**
 * Get logger for a specific namespace
 */
function getLogger(namespace) {
  if (!loggers[namespace]) {
    loggers[namespace] = debug(`nodeforge:${namespace}`);
  }
  return loggers[namespace];
}

/**
 * Log with context
 */
function logWithContext(namespace, message, context = {}) {
  const logger = getLogger(namespace);
  if (Object.keys(context).length > 0) {
    logger(message, context);
  } else {
    logger(message);
  }
}

module.exports = {
  loggers,
  getLogger,
  logWithContext
};
