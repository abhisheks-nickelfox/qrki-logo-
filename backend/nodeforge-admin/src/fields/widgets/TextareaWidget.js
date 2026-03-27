/**
 * TextareaWidget - Multi-line text input
 */

const TextareaWidget = {
  /**
   * Render the widget
   * @param {string} fieldName - Field name
   * @param {*} value - Current value
   * @param {Object} options - Widget options
   * @returns {Object} Widget render data
   */
  render(fieldName, value, options = {}) {
    return {
      type: 'textarea',
      name: fieldName,
      value: value || '',
      placeholder: options.placeholder || '',
      rows: options.rows || 5,
      cols: options.cols || null,
      maxLength: options.maxLength || null,
      minLength: options.minLength || null,
      required: options.required || false,
      disabled: options.disabled || false,
      readonly: options.readonly || false,
      wrap: options.wrap || 'soft'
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

    return normalized;
  },

  /**
   * Options schema
   */
  optionsSchema: {
    placeholder: { type: 'string' },
    rows: { type: 'number', min: 1 },
    cols: { type: 'number', min: 1 },
    maxLength: { type: 'number', min: 1 },
    minLength: { type: 'number', min: 0 },
    required: { type: 'boolean' },
    disabled: { type: 'boolean' },
    readonly: { type: 'boolean' },
    wrap: { type: 'string', enum: ['soft', 'hard', 'off'] },
    trim: { type: 'boolean' }
  }
};

module.exports = TextareaWidget;
