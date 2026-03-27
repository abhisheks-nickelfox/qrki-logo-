import { FieldSchema } from '../types';

/**
 * Validate a field value against its schema
 * @param value - The field value to validate
 * @param fieldSchema - The field schema containing validation rules
 * @returns Error message string if validation fails, null if valid
 */
export function validateField(value: any, fieldSchema: FieldSchema): string | null {
  // Skip validation if no schema provided
  if (!fieldSchema) {
    return null;
  }

  // Required field validation - be more lenient
  if (!fieldSchema.allowNull && (value === null || value === undefined || value === '')) {
    // Only show required error for explicitly required fields
    if (fieldSchema.allowNull === false) {
      return 'This field is required';
    }
  }

  // Skip further validation if value is empty and field is nullable
  if ((value === null || value === undefined || value === '') && fieldSchema.allowNull !== false) {
    return null;
  }

  // ENUM validation - only if enumValues exist
  if (fieldSchema.enumValues && Array.isArray(fieldSchema.enumValues) && value) {
    if (!fieldSchema.enumValues.includes(value)) {
      return `Value must be one of: ${fieldSchema.enumValues.join(', ')}`;
    }
  }

  // Email validation - only if explicitly configured
  if (fieldSchema.validation?.isEmail && value) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      return 'Invalid email address';
    }
  }

  // String length validation - only if configured
  if (typeof value === 'string' && fieldSchema.validation?.len) {
    // Min length
    if (fieldSchema.validation.len[0] && value.length < fieldSchema.validation.len[0]) {
      return `Must be at least ${fieldSchema.validation.len[0]} characters`;
    }

    // Max length
    if (fieldSchema.validation.len[1] && value.length > fieldSchema.validation.len[1]) {
      return `Must be at most ${fieldSchema.validation.len[1]} characters`;
    }
  }

  // Number validation - only for numeric types
  if ((fieldSchema.type === 'INTEGER' || fieldSchema.type === 'FLOAT' || fieldSchema.type === 'DECIMAL') && value !== null && value !== undefined && value !== '') {
    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    
    if (isNaN(numValue)) {
      return 'Must be a valid number';
    }

    // Min value - only if configured
    if (fieldSchema.validation?.min !== undefined && numValue < fieldSchema.validation.min) {
      return `Must be at least ${fieldSchema.validation.min}`;
    }

    // Max value - only if configured
    if (fieldSchema.validation?.max !== undefined && numValue > fieldSchema.validation.max) {
      return `Must be at most ${fieldSchema.validation.max}`;
    }
  }

  // URL validation - only if explicitly configured
  if (fieldSchema.validation?.isUrl && value) {
    try {
      new URL(value);
    } catch {
      return 'Invalid URL';
    }
  }

  return null;
}

/**
 * Validate all fields in a form
 * @param formData - Object containing all form field values
 * @param schema - Object containing field schemas
 * @returns Object with field names as keys and error messages as values
 */
export function validateForm(
  formData: Record<string, any>,
  schema: Record<string, FieldSchema>
): Record<string, string> {
  const errors: Record<string, string> = {};

  // Only validate fields that are actually in the form data or explicitly required
  Object.keys(schema).forEach((fieldName) => {
    // Skip auto-generated fields
    if (fieldName === 'id' || fieldName === 'createdAt' || fieldName === 'updatedAt' || 
        fieldName === 'created_at' || fieldName === 'updated_at' || fieldName === 'deletedAt' || fieldName === 'deleted_at') {
      return;
    }

    const fieldSchema = schema[fieldName];
    
    // Skip validation if field schema is missing or field is not in form
    if (!fieldSchema) {
      return;
    }

    // Only validate if field is in form data or is explicitly required
    const hasValue = formData.hasOwnProperty(fieldName);
    const isRequired = fieldSchema.allowNull === false;
    
    if (!hasValue && !isRequired) {
      return; // Skip optional fields that aren't in the form
    }

    const value = formData[fieldName];
    const error = validateField(value, fieldSchema);

    if (error) {
      errors[fieldName] = error;
    }
  });

  return errors;
}
