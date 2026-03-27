/**
 * SelectWidget - Dropdown select input
 */

const SelectWidget = {
  /**
   * Render the widget
   * @param {string} fieldName - Field name
   * @param {*} value - Current value
   * @param {Object} options - Widget options
   * @returns {Object} Widget render data
   */
  render(fieldName, value, options = {}) {
    return {
      type: 'select',
      name: fieldName,
      value: value || null,
      choices: options.choices || [],
      multiple: options.multiple || false,
      required: options.required || false,
      disabled: options.disabled || false,
      placeholder: options.placeholder || 'Select an option',
      displayField: options.displayField || 'label',
      valueField: options.valueField || 'value'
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
    if (options.required && (value === null || value === undefined || value === '')) {
      errors.push('This field is required');
    }

    // Skip further validation if empty and not required
    if (value === null || value === undefined || value === '') {
      return { valid: errors.length === 0, errors };
    }

    // Get choices
    const choices = options.choices || [];
    const valueField = options.valueField || 'value';

    // Handle multiple select
    if (options.multiple) {
      if (!Array.isArray(value)) {
        errors.push('Value must be an array for multiple select');
        return { valid: false, errors };
      }

      // Validate each value
      for (const v of value) {
        if (!this._isValidChoice(v, choices, valueField)) {
          errors.push(`Invalid choice: ${v}`);
        }
      }
    } else {
      // Single select
      if (!this._isValidChoice(value, choices, valueField)) {
        errors.push('Invalid choice');
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  },

  /**
   * Check if value is a valid choice
   * @param {*} value - Value to check
   * @param {Array} choices - Available choices
   * @param {string} valueField - Field to use for value
   * @returns {boolean}
   * @private
   */
  _isValidChoice(value, choices, valueField) {
    // If choices is empty, any value is valid
    if (choices.length === 0) {
      return true;
    }

    // Check if value exists in choices
    return choices.some(choice => {
      if (typeof choice === 'object') {
        return choice[valueField] === value;
      }
      return choice === value;
    });
  },

  /**
   * Normalize the value
   * @param {*} value - Value to normalize
   * @param {Object} options - Widget options
   * @returns {*} Normalized value
   */
  normalize(value, options = {}) {
    if (value === null || value === undefined || value === '') {
      return null;
    }

    // For multiple select, ensure it's an array
    if (options.multiple) {
      if (!Array.isArray(value)) {
        return [value];
      }
      return value;
    }

    return value;
  },

  /**
   * Options schema
   */
  optionsSchema: {
    choices: {
      type: 'array',
      required: true,
      validator: (value) => {
        if (!Array.isArray(value)) {
          return 'Choices must be an array';
        }
        return true;
      }
    },
    multiple: { type: 'boolean' },
    required: { type: 'boolean' },
    disabled: { type: 'boolean' },
    placeholder: { type: 'string' },
    displayField: { type: 'string' },
    valueField: { type: 'string' }
  }
};

module.exports = SelectWidget;
