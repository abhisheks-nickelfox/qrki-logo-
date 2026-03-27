/**
 * Plugin Manager
 * Manages plugin lifecycle and registration
 */

const PluginValidator = require('./PluginValidator');
const { PluginError } = require('../errors');

class PluginManager {
  constructor(eventBus, apiVersion = '1.0') {
    this.eventBus = eventBus;
    this.validator = new PluginValidator(apiVersion);
    this.plugins = new Map();
    this.admin = null;
  }

  /**
   * Set AdminCore instance
   * @param {AdminCore} admin - AdminCore instance
   */
  setAdmin(admin) {
    this.admin = admin;
  }

  /**
   * Register a plugin
   * @param {BasePlugin} plugin - Plugin instance
   * @returns {Promise<void>}
   */
  async use(plugin) {
    // Validate plugin
    const validation = this.validator.validate(plugin);
    if (!validation.valid) {
      throw new PluginError(
        `Plugin validation failed: ${validation.errors.join(', ')}`,
        plugin.name
      );
    }

    // Check for conflicts
    if (this.plugins.has(plugin.name)) {
      throw new PluginError(
        `Plugin "${plugin.name}" is already registered`,
        plugin.name
      );
    }

    // Security check
    const securityCheck = this.validator.checkSecurity(plugin);
    if (!securityCheck.safe) {
      console.warn(`⚠️  Security warnings for plugin "${plugin.name}":`);
      securityCheck.warnings.forEach(warning => {
        console.warn(`   - ${warning}`);
      });
    }

    try {
      // Install plugin
      console.log(`📦 Installing plugin: ${plugin.name} v${plugin.version}`);
      await plugin.install(this.admin);
      
      // Store plugin
      this.plugins.set(plugin.name, plugin);
      
      // Emit event
      if (this.eventBus) {
        await this.eventBus.emit('plugin.installed', { 
          plugin: plugin.name,
          version: plugin.version
        });
      }
      
      console.log(`✅ Plugin installed: ${plugin.name} v${plugin.version}`);
    } catch (error) {
      console.error(`❌ Failed to install plugin "${plugin.name}":`, error);
      throw new PluginError(
        `Failed to install plugin: ${error.message}`,
        plugin.name
      );
    }
  }

  /**
   * Initialize all plugins
   * @param {AdminCore} admin - AdminCore instance
   * @returns {Promise<void>}
   */
  async initializeAll(admin) {
    console.log(`🔌 Initializing ${this.plugins.size} plugin(s)...`);
    
    for (const [name, plugin] of this.plugins) {
      if (typeof plugin.initialize === 'function') {
        try {
          console.log(`   Initializing ${name}...`);
          await plugin.initialize(admin);
        } catch (error) {
          console.error(`❌ Failed to initialize plugin "${name}":`, error);
          // Don't throw - allow other plugins to initialize
        }
      }
    }
    
    console.log(`✅ Plugin initialization complete`);
  }

  /**
   * Destroy all plugins
   * @returns {Promise<void>}
   */
  async destroyAll() {
    console.log(`🔌 Destroying ${this.plugins.size} plugin(s)...`);
    
    for (const [name, plugin] of this.plugins) {
      if (typeof plugin.destroy === 'function') {
        try {
          console.log(`   Destroying ${name}...`);
          await plugin.destroy();
        } catch (error) {
          console.error(`❌ Failed to destroy plugin "${name}":`, error);
          // Don't throw - allow other plugins to be destroyed
        }
      }
    }
    
    this.plugins.clear();
    console.log(`✅ Plugin destruction complete`);
  }

  /**
   * Get plugin by name
   * @param {string} name - Plugin name
   * @returns {BasePlugin|undefined} Plugin instance
   */
  get(name) {
    return this.plugins.get(name);
  }

  /**
   * Check if plugin is registered
   * @param {string} name - Plugin name
   * @returns {boolean} True if registered
   */
  has(name) {
    return this.plugins.has(name);
  }

  /**
   * List all plugins
   * @returns {Array<Object>} Array of plugin metadata
   */
  list() {
    return Array.from(this.plugins.values()).map(p => p.getMetadata());
  }

  /**
   * Get plugin count
   * @returns {number} Number of registered plugins
   */
  count() {
    return this.plugins.size;
  }

  /**
   * Unregister a plugin
   * @param {string} name - Plugin name
   * @returns {Promise<boolean>} True if unregistered
   */
  async unregister(name) {
    const plugin = this.plugins.get(name);
    if (!plugin) {
      return false;
    }

    try {
      // Destroy plugin
      if (typeof plugin.destroy === 'function') {
        await plugin.destroy();
      }

      // Remove from registry
      this.plugins.delete(name);

      // Emit event
      if (this.eventBus) {
        await this.eventBus.emit('plugin.unregistered', { plugin: name });
      }

      console.log(`✅ Plugin unregistered: ${name}`);
      return true;
    } catch (error) {
      console.error(`❌ Failed to unregister plugin "${name}":`, error);
      throw new PluginError(
        `Failed to unregister plugin: ${error.message}`,
        name
      );
    }
  }
}

module.exports = PluginManager;
