/**
 * Configuration Module - Model configuration system
 */

const ModelConfigManager = require('./ModelConfigManager');
const ConfigValidator = require('./ConfigValidator');
const ConfigMerger = require('./ConfigMerger');
const { CONFIG_SCHEMA, DEFAULT_CONFIG } = require('./ConfigSchema');

module.exports = {
  ModelConfigManager,
  ConfigValidator,
  ConfigMerger,
  CONFIG_SCHEMA,
  DEFAULT_CONFIG
};
