/**
 * TextWidget - Single-line text input
 */

const TextWidget = {
  /**
   * Render the widget
   * @param {string} fieldName - Field name
   * @param {*} value - Current value
   * @param {Object} options - Widget options
   * @returns {Object} Widget render data
   */
  render(fieldName, value, options = {}) {
    return {
      type: 'text',
      name: fieldName,
      value: value || '',
      placeholder: options.placeholder || '',
      maxLength: options.maxLength || null,
      minLength: options.minLength || null,
      pattern: options.pattern || null,
      required: options.required || false,
      disabled: options.disabled || false,
      readonly: options.readonly || false,
      autocomplete: options.autocomplete || null
    };
  },

  /**
   * Validate the value
   * @param {*} value - Value to validate
   * @param {Object} options - Widget options
   * @returns {Object} Validation result { valid, errors }
   */
  validate(value, options = {}) {
    const errors = [];

    // Check required
    if (options.required && (!value || value.trim() === '')) {
      errors.push('This field is required');
    }

    // Skip further validation if empty and not required
    if (!value || value.trim() === '') {
      return { valid: errors.length === 0, errors };
    }

    // Check type
    if (typeof value !== 'string') {
      errors.push('Value must be a string');
      return { valid: false, errors };
    }

    // Check min length
    if (options.minLength && value.length < options.minLength) {
      errors.push(`Must be at least ${options.minLength} characters`);
    }

    // Check max length
    if (options.maxLength && value.length > options.maxLength) {
      errors.push(`Must be at most ${options.maxLength} characters`);
    }

    // Check pattern
    if (options.pattern) {
      const regex = new RegExp(options.pattern);
      if (!regex.test(value)) {
        errors.push(options.patternMessage || 'Invalid format');
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  },

  /**
   * Normalize the value
   * @param {*} value - Value to normalize
   * @param {Object} options - Widget options
   * @returns {*} Normalized value
   */
  normalize(value, options = {}) {
    if (value === null || value === undefined) {
      return null;
    }

    // Convert to string
    let normalized = String(value);

    // Trim if specified
    if (options.trim !== false) {
      normalized = normalized.trim();
    }

    // Transform case
    if (options.transform === 'uppercase') {
      normalized = normalized.toUpperCase();
    } else if (options.transform === 'lowercase') {
      normalized = normalized.toLowerCase();
    }

    return normalized;
  },

  /**
   * Options schema
   */
  optionsSchema: {
    placeholder: { type: 'string' },
    maxLength: { type: 'number', min: 1 },
    minLength: { type: 'number', min: 0 },
    pattern: { type: 'string' },
    patternMessage: { type: 'string' },
    required: { type: 'boolean' },
    disabled: { type: 'boolean' },
    readonly: { type: 'boolean' },
    autocomplete: { type: 'string' },
    trim: { type: 'boolean' },
    transform: { type: 'string', enum: ['uppercase', 'lowercase'] }
  }
};

module.exports = TextWidget;
