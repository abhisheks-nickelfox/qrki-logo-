const { ValidationError } = require('../errors');

/**
 * Dependency Injection Container
 * Manages service registration and resolution
 */
class ServiceContainer {
  constructor() {
    this.services = new Map();
    this.singletons = new Map();
  }

  /**
   * Register a service
   * @param {string} name - Service name
   * @param {Function} factory - Factory function that creates the service
   * @param {boolean} singleton - Whether to create a singleton instance
   */
  register(name, factory, singleton = false) {
    if (typeof factory !== 'function') {
      throw new ValidationError(`Service factory for '${name}' must be a function`);
    }

    this.services.set(name, { factory, singleton });
    return this;
  }

  /**
   * Register a singleton service
   */
  singleton(name, factory) {
    return this.register(name, factory, true);
  }

  /**
   * Register an instance directly
   */
  instance(name, instance) {
    this.singletons.set(name, instance);
    return this;
  }

  /**
   * Resolve a service by name
   */
  resolve(name) {
    // Check if singleton instance exists
    if (this.singletons.has(name)) {
      return this.singletons.get(name);
    }

    // Get service definition
    const service = this.services.get(name);
    if (!service) {
      throw new ValidationError(`Service '${name}' not found in container`);
    }

    // Create instance
    const instance = service.factory(this);

    // Cache if singleton
    if (service.singleton) {
      this.singletons.set(name, instance);
    }

    return instance;
  }

  /**
   * Check if service exists
   */
  has(name) {
    return this.services.has(name) || this.singletons.has(name);
  }

  /**
   * Get all registered service names
   */
  getServiceNames() {
    return Array.from(this.services.keys());
  }

  /**
   * Clear all services (useful for testing)
   */
  clear() {
    this.services.clear();
    this.singletons.clear();
  }
}

module.exports = ServiceContainer;
