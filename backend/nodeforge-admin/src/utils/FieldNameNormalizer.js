/**
 * FieldNameNormalizer - Handles different naming conventions automatically
 * Supports camelCase, snake_case, and PascalCase conversions
 */
class FieldNameNormalizer {
  /**
   * Constructor with configuration options
   * @param {Object} options - Configuration options
   * @param {boolean} options.enabled - Enable/disable field normalization (default: true)
   * @param {Object} options.customMappings - Custom field name mappings
   * @param {boolean} options.preserveOriginal - Preserve original field names (default: true)
   */
  constructor(options = {}) {
    this.enabled = options.enabled !== false;
    this.customMappings = options.customMappings || {};
    this.preserveOriginal = options.preserveOriginal !== false;
  }

  /**
   * Normalize field name to camelCase
   * @param {string} fieldName - Original field name
   * @returns {string} Normalized field name
   */
  normalize(fieldName) {
    if (!this.enabled || !fieldName) {
      return fieldName;
    }
    
    // Check custom mappings first
    if (this.customMappings[fieldName]) {
      return this.customMappings[fieldName];
    }

    // Convert snake_case to camelCase
    return fieldName.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
  }

  /**
   * Convert camelCase back to snake_case for database queries
   * @param {string} fieldName - Normalized field name
   * @param {string} targetCase - Target case format ('snake_case', 'PascalCase')
   * @returns {string} Denormalized field name
   */
  denormalize(fieldName, targetCase = 'snake_case') {
    if (!this.enabled || !fieldName) {
      return fieldName;
    }

    switch (targetCase) {
      case 'snake_case':
        return fieldName.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
      case 'PascalCase':
        return fieldName.charAt(0).toUpperCase() + fieldName.slice(1);
      default:
        return fieldName;
    }
  }

  /**
   * Create bidirectional mapping for field names
   * @param {Object} fields - Field definitions object
   * @returns {Object} Bidirectional field mapping
   */
  createFieldMapping(fields) {
    if (!this.enabled || !fields) {
      return {};
    }

    const mapping = {};
    
    for (const [originalName, fieldDef] of Object.entries(fields)) {
      const normalizedName = this.normalize(originalName);
      
      mapping[normalizedName] = {
        original: originalName,
        normalized: normalizedName,
        fieldDef: fieldDef
      };
      
      // Also map original name to itself for consistency
      if (originalName !== normalizedName) {
        mapping[originalName] = {
          original: originalName,
          normalized: normalizedName,
          fieldDef: fieldDef
        };
      }
    }
    
    return mapping;
  }

  /**
   * Normalize an entire object's keys
   * @param {Object} obj - Object to normalize
   * @returns {Object} Object with normalized keys
   */
  normalizeObject(obj) {
    if (!this.enabled || !obj || typeof obj !== 'object') {
      return obj;
    }
    
    const normalized = {};
    for (const [key, value] of Object.entries(obj)) {
      normalized[this.normalize(key)] = value;
    }
    return normalized;
  }

  /**
   * Check if a field name needs normalization
   * @param {string} fieldName - Field name to check
   * @returns {boolean} True if normalization is needed
   */
  needsNormalization(fieldName) {
    if (!this.enabled || !fieldName) {
      return false;
    }

    // Check if field contains underscores (snake_case)
    return fieldName.includes('_');
  }

  /**
   * Get the original field name from normalized name
   * @param {string} normalizedName - Normalized field name
   * @param {Object} fieldMapping - Field mapping object
   * @returns {string} Original field name
   */
  getOriginalName(normalizedName, fieldMapping) {
    if (!this.enabled || !fieldMapping || !fieldMapping[normalizedName]) {
      return normalizedName;
    }

    return fieldMapping[normalizedName].original || normalizedName;
  }

  /**
   * Validate field name format
   * @param {string} fieldName - Field name to validate
   * @returns {boolean} True if valid field name
   */
  isValidFieldName(fieldName) {
    if (!fieldName || typeof fieldName !== 'string') {
      return false;
    }

    // Valid field name: starts with letter or underscore, contains only letters, numbers, underscores
    return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(fieldName);
  }

  /**
   * Detect naming convention of a field name
   * @param {string} fieldName - Field name to analyze
   * @returns {string} Detected convention ('camelCase', 'snake_case', 'PascalCase', 'unknown')
   */
  detectNamingConvention(fieldName) {
    if (!fieldName || typeof fieldName !== 'string') {
      return 'unknown';
    }

    if (fieldName.includes('_')) {
      return 'snake_case';
    }

    if (/^[A-Z]/.test(fieldName)) {
      return 'PascalCase';
    }

    if (/^[a-z]/.test(fieldName) && /[A-Z]/.test(fieldName)) {
      return 'camelCase';
    }

    return 'unknown';
  }

  /**
   * Batch normalize multiple field names
   * @param {Array<string>} fieldNames - Array of field names
   * @returns {Array<Object>} Array of {original, normalized} objects
   */
  batchNormalize(fieldNames) {
    if (!this.enabled || !Array.isArray(fieldNames)) {
      return fieldNames.map(name => ({ original: name, normalized: name }));
    }

    return fieldNames.map(fieldName => ({
      original: fieldName,
      normalized: this.normalize(fieldName)
    }));
  }
}

module.exports = FieldNameNormalizer;