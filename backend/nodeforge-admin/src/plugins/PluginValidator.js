/**
 * Plugin Validator
 * Validates plugins before installation
 */

const BasePlugin = require('./BasePlugin');

class PluginValidator {
  constructor(currentAPIVersion = '1.0') {
    this.currentAPIVersion = currentAPIVersion;
  }

  /**
   * Validate plugin before installation
   * @param {BasePlugin} plugin - Plugin instance
   * @returns {Object} Validation result { valid: boolean, errors: string[] }
   */
  validate(plugin) {
    const errors = [];

    // Check if plugin extends BasePlugin
    if (!(plugin instanceof BasePlugin)) {
      errors.push('Plugin must extend BasePlugin');
      return { valid: false, errors };
    }

    // Check required methods
    if (typeof plugin.install !== 'function') {
      errors.push('Plugin must implement install() method');
    }

    // Check API version compatibility
    if (!this.isCompatibleVersion(plugin.apiVersion)) {
      errors.push(
        `Plugin requires API version ${plugin.apiVersion}, but current version is ${this.currentAPIVersion}`
      );
    }

    // Check for name conflicts
    if (!plugin.name || plugin.name === 'base-plugin') {
      errors.push('Plugin must have a unique name');
    }

    // Check version format
    if (!this.isValidVersion(plugin.version)) {
      errors.push('Plugin version must be in semver format (e.g., 1.0.0)');
    }

    // Run plugin's own validation
    const pluginValidation = plugin.validate();
    if (!pluginValidation.valid) {
      errors.push(...pluginValidation.errors);
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Check version compatibility
   * @param {string} requiredVersion - Required API version
   * @returns {boolean} True if compatible
   */
  isCompatibleVersion(requiredVersion) {
    if (!requiredVersion) {
      return false;
    }

    const [reqMajor, reqMinor] = requiredVersion.split('.').map(Number);
    const [curMajor, curMinor] = this.currentAPIVersion.split('.').map(Number);

    // Major version must match, minor version can be higher
    return reqMajor === curMajor && curMinor >= reqMinor;
  }

  /**
   * Validate version format (semver)
   * @param {string} version - Version string
   * @returns {boolean} True if valid
   */
  isValidVersion(version) {
    if (!version) {
      return false;
    }

    // Basic semver validation (major.minor.patch)
    const semverRegex = /^\d+\.\d+\.\d+$/;
    return semverRegex.test(version);
  }

  /**
   * Check for security issues
   * @param {BasePlugin} plugin - Plugin instance
   * @returns {Object} Security check result { safe: boolean, warnings: string[] }
   */
  checkSecurity(plugin) {
    const warnings = [];

    // Check for dangerous method names
    const dangerousMethods = ['eval', 'exec', 'spawn'];
    for (const method of dangerousMethods) {
      if (typeof plugin[method] === 'function') {
        warnings.push(`Plugin contains potentially dangerous method: ${method}`);
      }
    }

    // Check for file system access
    if (plugin.toString().includes('require(\'fs\')')) {
      warnings.push('Plugin may access file system');
    }

    // Check for network access
    if (plugin.toString().includes('require(\'http\')') || 
        plugin.toString().includes('require(\'https\')')) {
      warnings.push('Plugin may make network requests');
    }

    return {
      safe: warnings.length === 0,
      warnings
    };
  }
}

module.exports = PluginValidator;
