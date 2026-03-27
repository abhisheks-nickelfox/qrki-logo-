/**
 * WidgetRegistry - Manages field widget registration and retrieval
 */

const { ValidationError } = require('../errors');

class WidgetRegistry {
  constructor() {
    this.widgets = new Map();
    this._registerBuiltInWidgets();
  }

  /**
   * Register built-in widgets
   * @private
   */
  _registerBuiltInWidgets() {
    const widgets = require('./widgets');
    
    // Register each built-in widget
    this.widgets.set('text', widgets.TextWidget);
    this.widgets.set('textarea', widgets.TextareaWidget);
    this.widgets.set('select', widgets.SelectWidget);
    this.widgets.set('checkbox', widgets.CheckboxWidget);
    this.widgets.set('date', widgets.DateWidget);
  }

  /**
   * Register a widget
   * @param {string} name - Widget name
   * @param {Object} widget - Widget definition
   */
  register(name, widget) {
    // Validate widget structure
    this._validateWidget(name, widget);

    // Store widget
    this.widgets.set(name, widget);
  }

  /**
   * Get a widget by name
   * @param {string} name - Widget name
   * @returns {Object} Widget definition
   */
  get(name) {
    if (!this.widgets.has(name)) {
      throw new ValidationError(
        `Unknown widget "${name}"`,
        { availableWidgets: Array.from(this.widgets.keys()) }
      );
    }

    return this.widgets.get(name);
  }

  /**
   * Check if widget exists
   * @param {string} name - Widget name
   * @returns {boolean}
   */
  has(name) {
    return this.widgets.has(name);
  }

  /**
   * Get all registered widgets
   * @returns {Array<string>} Widget names
   */
  getAll() {
    return Array.from(this.widgets.keys());
  }

  /**
   * Unregister a widget
   * @param {string} name - Widget name
   */
  unregister(name) {
    this.widgets.delete(name);
  }

  /**
   * Clear all widgets (except built-in)
   */
  clear() {
    this.widgets.clear();
    this._registerBuiltInWidgets();
  }

  /**
   * Validate widget structure
   * @param {string} name - Widget name
   * @param {Object} widget - Widget definition
   * @private
   */
  _validateWidget(name, widget) {
    if (!name || typeof name !== 'string') {
      throw new ValidationError('Widget name must be a non-empty string');
    }

    if (!widget || typeof widget !== 'object') {
      throw new ValidationError('Widget must be an object');
    }

    // Widget must have a render function
    if (typeof widget.render !== 'function') {
      throw new ValidationError(
        `Widget "${name}" must have a render function`
      );
    }

    // Widget must have a validate function
    if (typeof widget.validate !== 'function') {
      throw new ValidationError(
        `Widget "${name}" must have a validate function`
      );
    }

    // Optional: normalize function
    if (widget.normalize && typeof widget.normalize !== 'function') {
      throw new ValidationError(
        `Widget "${name}" normalize must be a function`
      );
    }

    // Optional: schema for options validation
    if (widget.optionsSchema && typeof widget.optionsSchema !== 'object') {
      throw new ValidationError(
        `Widget "${name}" optionsSchema must be an object`
      );
    }
  }

  /**
   * Validate widget options against schema
   * @param {string} widgetName - Widget name
   * @param {Object} options - Widget options
   * @returns {Object} Validation result { valid, errors }
   */
  validateOptions(widgetName, options = {}) {
    const widget = this.get(widgetName);

    // If no schema, all options are valid
    if (!widget.optionsSchema) {
      return { valid: true, errors: [] };
    }

    const errors = [];
    const schema = widget.optionsSchema;

    // Check for unknown options
    for (const key of Object.keys(options)) {
      if (!schema[key]) {
        errors.push(`Unknown option "${key}" for widget "${widgetName}"`);
      }
    }

    // Validate each option
    for (const [key, rules] of Object.entries(schema)) {
      const value = options[key];

      // Check required
      if (rules.required && (value === undefined || value === null)) {
        errors.push(`Option "${key}" is required for widget "${widgetName}"`);
        continue;
      }

      // Skip validation if value is not provided and not required
      if (value === undefined || value === null) {
        continue;
      }

      // Check type
      if (rules.type) {
        const actualType = Array.isArray(value) ? 'array' : typeof value;
        if (actualType !== rules.type) {
          errors.push(
            `Option "${key}" must be of type ${rules.type}, got ${actualType}`
          );
        }
      }

      // Check enum
      if (rules.enum && !rules.enum.includes(value)) {
        errors.push(
          `Option "${key}" must be one of: ${rules.enum.join(', ')}`
        );
      }

      // Check min/max for numbers
      if (rules.type === 'number') {
        if (rules.min !== undefined && value < rules.min) {
          errors.push(`Option "${key}" must be at least ${rules.min}`);
        }
        if (rules.max !== undefined && value > rules.max) {
          errors.push(`Option "${key}" must be at most ${rules.max}`);
        }
      }

      // Check custom validator
      if (rules.validator && typeof rules.validator === 'function') {
        const result = rules.validator(value);
        if (result !== true) {
          errors.push(result || `Option "${key}" is invalid`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}

module.exports = WidgetRegistry;
