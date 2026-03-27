/**
 * ConfigMerger - Merges user configuration with defaults
 */

const { DEFAULT_CONFIG } = require('./ConfigSchema');

class ConfigMerger {
  /**
   * Merge user config with defaults
   * @param {Object} userConfig - User-provided configuration
   * @returns {Object} Merged configuration
   */
  merge(userConfig = {}) {
    const merged = this.deepMerge(DEFAULT_CONFIG, userConfig);
    return merged;
  }

  /**
   * Deep merge two objects
   */
  deepMerge(target, source) {
    const result = { ...target };

    for (const [key, value] of Object.entries(source)) {
      if (value === null || value === undefined) {
        // Skip null/undefined values
        continue;
      }

      if (this.isObject(value) && this.isObject(result[key])) {
        // Recursively merge objects
        result[key] = this.deepMerge(result[key], value);
      } else if (Array.isArray(value)) {
        // Replace arrays (don't merge)
        result[key] = [...value];
      } else {
        // Replace primitive values
        result[key] = value;
      }
    }

    return result;
  }

  /**
   * Check if value is a plain object
   */
  isObject(value) {
    return value !== null && 
           typeof value === 'object' && 
           !Array.isArray(value) &&
           !(value instanceof Date) &&
           !(value instanceof RegExp);
  }

  /**
   * Merge multiple configs (useful for inheritance)
   */
  mergeMultiple(...configs) {
    let result = { ...DEFAULT_CONFIG };

    for (const config of configs) {
      if (config) {
        result = this.deepMerge(result, config);
      }
    }

    return result;
  }

  /**
   * Extract only changed values (diff from defaults)
   */
  diff(config) {
    const changes = {};

    for (const [key, value] of Object.entries(config)) {
      const defaultValue = DEFAULT_CONFIG[key];

      if (JSON.stringify(value) !== JSON.stringify(defaultValue)) {
        changes[key] = value;
      }
    }

    return changes;
  }
}

module.exports = ConfigMerger;
