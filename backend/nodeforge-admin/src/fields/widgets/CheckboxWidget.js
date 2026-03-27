/**
 * CheckboxWidget - Checkbox input
 */

const CheckboxWidget = {
  /**
   * Render the widget
   * @param {string} fieldName - Field name
   * @param {*} value - Current value
   * @param {Object} options - Widget options
   * @returns {Object} Widget render data
   */
  render(fieldName, value, options = {}) {
    return {
      type: 'checkbox',
      name: fieldName,
      checked: !!value,
      value: value,
      label: options.label || '',
      required: options.required || false,
      disabled: options.disabled || false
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

    // Check required (must be true)
    if (options.required && !value) {
      errors.push('This field must be checked');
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
   * @returns {boolean} Normalized value
   */
  normalize(value, options = {}) {
    // Convert to boolean
    if (value === null || value === undefined) {
      return false;
    }

    // Handle string values
    if (typeof value === 'string') {
      return value === 'true' || value === '1' || value === 'on';
    }

    // Handle number values
    if (typeof value === 'number') {
      return value !== 0;
    }

    // Convert to boolean
    return !!value;
  },

  /**
   * Options schema
   */
  optionsSchema: {
    label: { type: 'string' },
    required: { type: 'boolean' },
    disabled: { type: 'boolean' }
  }
};

module.exports = CheckboxWidget;
