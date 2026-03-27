/**
 * DateWidget - Date input
 */

const DateWidget = {
  /**
   * Render the widget
   * @param {string} fieldName - Field name
   * @param {*} value - Current value
   * @param {Object} options - Widget options
   * @returns {Object} Widget render data
   */
  render(fieldName, value, options = {}) {
    // Format date for input (YYYY-MM-DD)
    let formattedValue = '';
    if (value) {
      const date = new Date(value);
      if (!isNaN(date.getTime())) {
        formattedValue = date.toISOString().split('T')[0];
      }
    }

    return {
      type: 'date',
      name: fieldName,
      value: formattedValue,
      min: options.min || null,
      max: options.max || null,
      required: options.required || false,
      disabled: options.disabled || false,
      readonly: options.readonly || false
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
    if (options.required && !value) {
      errors.push('This field is required');
    }

    // Skip further validation if empty and not required
    if (!value) {
      return { valid: errors.length === 0, errors };
    }

    // Check if valid date
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      errors.push('Invalid date');
      return { valid: false, errors };
    }

    // Check min date
    if (options.min) {
      const minDate = new Date(options.min);
      if (date < minDate) {
        errors.push(`Date must be on or after ${this._formatDate(minDate)}`);
      }
    }

    // Check max date
    if (options.max) {
      const maxDate = new Date(options.max);
      if (date > maxDate) {
        errors.push(`Date must be on or before ${this._formatDate(maxDate)}`);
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
   * @returns {Date|null} Normalized value
   */
  normalize(value, options = {}) {
    if (!value) {
      return null;
    }

    // Convert to Date object
    const date = new Date(value);
    
    // Return null if invalid
    if (isNaN(date.getTime())) {
      return null;
    }

    return date;
  },

  /**
   * Format date for display
   * @param {Date} date - Date to format
   * @returns {string} Formatted date
   * @private
   */
  _formatDate(date) {
    return date.toISOString().split('T')[0];
  },

  /**
   * Options schema
   */
  optionsSchema: {
    min: { type: 'string' },
    max: { type: 'string' },
    required: { type: 'boolean' },
    disabled: { type: 'boolean' },
    readonly: { type: 'boolean' }
  }
};

module.exports = DateWidget;
