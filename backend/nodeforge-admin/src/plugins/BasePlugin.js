/**
 * Base Plugin Class
 * All plugins must extend this class
 */

class BasePlugin {
  constructor(options = {}) {
    this.name = 'base-plugin';
    this.version = '1.0.0';
    this.apiVersion = '1.0'; // Required API version
    this.description = '';
    this.author = '';
    this.options = options;
  }

  /**
   * Called when plugin is registered
   * Must be implemented by subclasses
   * @param {AdminCore} admin - AdminCore instance
   */
  async install(admin) {
    throw new Error(`Plugin "${this.name}" must implement install() method`);
  }

  /**
   * Called when admin is initialized
   * Optional - override if needed
   * @param {AdminCore} admin - AdminCore instance
   */
  async initialize(admin) {
    // Optional initialization logic
  }

  /**
   * Called on admin shutdown
   * Optional - override if needed
   */
  async destroy() {
    // Optional cleanup logic
  }

  /**
   * Get plugin metadata
   * @returns {Object} Plugin metadata
   */
  getMetadata() {
    return {
      name: this.name,
      version: this.version,
      apiVersion: this.apiVersion,
      description: this.description,
      author: this.author
    };
  }

  /**
   * Validate plugin configuration
   * Override to add custom validation
   * @returns {Object} Validation result { valid: boolean, errors: string[] }
   */
  validate() {
    const errors = [];

    if (!this.name || this.name === 'base-plugin') {
      errors.push('Plugin must have a unique name');
    }

    if (!this.version) {
      errors.push('Plugin must have a version');
    }

    if (!this.apiVersion) {
      errors.push('Plugin must specify required API version');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}

module.exports = BasePlugin;
