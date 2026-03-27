/**
 * FileField - Represents a file upload field
 * Handles validation and configuration for file uploads
 */

const { ValidationError } = require('../errors');

class FileField {
  /**
   * Create a FileField
   * @param {Object} options - Field configuration
   * @param {string} options.storage - Storage adapter name (default: 'local')
   * @param {number} options.maxSize - Maximum file size in bytes (default: 5MB)
   * @param {string[]} options.accept - Allowed MIME types (default: ['*\/*'])
   * @param {boolean} options.multiple - Allow multiple files (default: false)
   * @param {boolean} options.preview - Show preview in UI (default: true)
   * @param {string} options.label - Field label
   */
  constructor(options = {}) {
    this.type = 'file';
    this.storage = options.storage || 'local';
    this.maxSize = options.maxSize || 5 * 1024 * 1024; // 5MB default
    this.accept = options.accept || ['*/*'];
    this.multiple = options.multiple || false;
    this.preview = options.preview !== false; // true by default
    this.label = options.label || 'File';
    this.required = options.required || false;
  }

  /**
   * Validate a file against field configuration
   * @param {Object} file - File object with size and mimetype
   * @param {number} file.size - File size in bytes
   * @param {string} file.mimetype - File MIME type
   * @param {string} file.originalname - Original filename
   * @returns {boolean} - True if valid
   * @throws {ValidationError} - If validation fails
   */
  validate(file) {
    if (!file) {
      if (this.required) {
        throw new ValidationError('File is required', {
          field: this.label,
          code: 'FILE_REQUIRED'
        });
      }
      return true;
    }

    // Validate file size
    if (file.size > this.maxSize) {
      throw new ValidationError(
        `File size exceeds maximum allowed size of ${this.formatBytes(this.maxSize)}`,
        {
          field: this.label,
          code: 'FILE_TOO_LARGE',
          maxSize: this.maxSize,
          actualSize: file.size
        }
      );
    }

    // Validate MIME type
    if (!this.accept.includes('*/*')) {
      const mimeType = file.mimetype;
      const isValid = this.accept.some(acceptType => {
        // Handle wildcard patterns like 'image/*'
        if (acceptType.endsWith('/*')) {
          const prefix = acceptType.replace('/*', '');
          return mimeType.startsWith(prefix + '/');
        }
        // Exact match
        return mimeType === acceptType;
      });

      if (!isValid) {
        throw new ValidationError(
          `File type '${mimeType}' is not allowed. Accepted types: ${this.accept.join(', ')}`,
          {
            field: this.label,
            code: 'INVALID_FILE_TYPE',
            accept: this.accept,
            actualType: mimeType
          }
        );
      }
    }

    // Validate filename (basic sanitization check)
    if (file.originalname) {
      const dangerousChars = /[<>:"|?*\x00-\x1f]/;
      if (dangerousChars.test(file.originalname)) {
        throw new ValidationError(
          'Filename contains invalid characters',
          {
            field: this.label,
            code: 'INVALID_FILENAME',
            filename: file.originalname
          }
        );
      }
    }

    return true;
  }

  /**
   * Get field configuration
   * @returns {Object} - Field configuration
   */
  getConfig() {
    return {
      type: this.type,
      storage: this.storage,
      maxSize: this.maxSize,
      accept: this.accept,
      multiple: this.multiple,
      preview: this.preview,
      label: this.label,
      required: this.required
    };
  }

  /**
   * Format bytes to human-readable string
   * @param {number} bytes - Number of bytes
   * @returns {string} - Formatted string (e.g., "5 MB")
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }

  /**
   * Check if file type is an image
   * @param {string} mimeType - MIME type
   * @returns {boolean} - True if image
   */
  static isImage(mimeType) {
    if (!mimeType) return false;
    return mimeType.startsWith('image/');
  }

  /**
   * Check if file type is a video
   * @param {string} mimeType - MIME type
   * @returns {boolean} - True if video
   */
  static isVideo(mimeType) {
    if (!mimeType) return false;
    return mimeType.startsWith('video/');
  }

  /**
   * Check if file type is a document
   * @param {string} mimeType - MIME type
   * @returns {boolean} - True if document
   */
  static isDocument(mimeType) {
    if (!mimeType) return false;
    const documentTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'text/csv'
    ];
    return documentTypes.includes(mimeType);
  }
}

module.exports = FileField;
