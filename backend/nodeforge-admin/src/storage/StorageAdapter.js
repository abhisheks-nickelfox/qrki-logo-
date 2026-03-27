/**
 * StorageAdapter - Abstract base class for file storage backends
 * All storage adapters must extend this class and implement the required methods
 */

class StorageAdapter {
  /**
   * Create a StorageAdapter
   * @param {Object} config - Storage configuration
   */
  constructor(config = {}) {
    if (this.constructor === StorageAdapter) {
      throw new Error('StorageAdapter is abstract and cannot be instantiated directly');
    }
    this.config = config;
  }

  /**
   * Upload a file to storage
   * @abstract
   * @param {Object} file - File object from multer
   * @param {Buffer} file.buffer - File buffer
   * @param {string} file.originalname - Original filename
   * @param {string} file.mimetype - MIME type
   * @param {number} file.size - File size in bytes
   * @param {Object} options - Upload options
   * @param {string} options.modelName - Model name
   * @param {string} options.fieldName - Field name
   * @param {number|string} options.recordId - Record ID
   * @returns {Promise<{url: string, key: string}>} - Public URL and storage key
   */
  async upload(file, options) {
    throw new Error('upload() must be implemented by subclass');
  }

  /**
   * Delete a file from storage
   * @abstract
   * @param {string} key - Storage key (returned from upload)
   * @returns {Promise<boolean>} - True if deleted successfully
   */
  async delete(key) {
    throw new Error('delete() must be implemented by subclass');
  }

  /**
   * Get public URL for a file
   * @abstract
   * @param {string} key - Storage key
   * @returns {string} - Public URL
   */
  getUrl(key) {
    throw new Error('getUrl() must be implemented by subclass');
  }

  /**
   * Validate storage configuration
   * Override this method to add custom validation
   * @returns {boolean} - True if configuration is valid
   * @throws {Error} - If configuration is invalid
   */
  validateConfig() {
    return true;
  }

  /**
   * Generate a safe filename
   * @param {string} originalName - Original filename
   * @param {Object} options - Options for filename generation
   * @returns {string} - Safe filename
   */
  generateSafeFilename(originalName, options = {}) {
    const { prefix = '', suffix = '' } = options;
    
    // Extract extension
    const lastDot = originalName.lastIndexOf('.');
    const ext = lastDot > 0 ? originalName.substring(lastDot).toLowerCase() : '';
    const nameWithoutExt = lastDot > 0 ? originalName.substring(0, lastDot) : originalName;
    
    // Sanitize filename: remove dangerous characters, keep alphanumeric, dash, underscore
    const safeName = nameWithoutExt
      .replace(/[^a-zA-Z0-9-_]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase();
    
    // Add timestamp to ensure uniqueness
    const timestamp = Date.now();
    
    // Construct final filename
    const parts = [prefix, safeName, timestamp, suffix].filter(Boolean);
    return parts.join('-') + ext;
  }

  /**
   * Get file extension from filename
   * @param {string} filename - Filename
   * @returns {string} - Extension (including dot) or empty string
   */
  getExtension(filename) {
    const lastDot = filename.lastIndexOf('.');
    return lastDot > 0 ? filename.substring(lastDot) : '';
  }

  /**
   * Get MIME type category
   * @param {string} mimeType - MIME type
   * @returns {string} - Category (image, video, document, other)
   */
  getMimeCategory(mimeType) {
    if (!mimeType) return 'other';
    
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.startsWith('audio/')) return 'audio';
    
    const documentTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument',
      'application/vnd.ms-excel',
      'text/plain',
      'text/csv'
    ];
    
    if (documentTypes.some(type => mimeType.startsWith(type))) {
      return 'document';
    }
    
    return 'other';
  }
}

module.exports = StorageAdapter;
