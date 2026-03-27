/**
 * UploadManager - Coordinates file uploads across storage adapters
 */

const FileField = require('../fields/FileField');
const { ValidationError } = require('../errors');

class UploadManager {
  /**
   * Create an UploadManager
   * @param {Object} config - Configuration
   * @param {string} config.defaultStorage - Default storage adapter name
   */
  constructor(config = {}) {
    this.config = config;
    this.defaultStorage = config.defaultStorage || 'local';
    this.storageAdapters = new Map();
    this.fileFields = new Map(); // modelName:fieldName -> FileField
  }

  /**
   * Register a storage adapter
   * @param {string} name - Adapter name
   * @param {StorageAdapter} adapter - Storage adapter instance
   */
  registerStorage(name, adapter) {
    if (!name) {
      throw new Error('Storage adapter name is required');
    }
    if (!adapter) {
      throw new Error('Storage adapter instance is required');
    }
    
    // Validate adapter has required methods
    if (typeof adapter.upload !== 'function') {
      throw new Error('Storage adapter must have an upload() method');
    }
    if (typeof adapter.delete !== 'function') {
      throw new Error('Storage adapter must have a delete() method');
    }
    if (typeof adapter.getUrl !== 'function') {
      throw new Error('Storage adapter must have a getUrl() method');
    }
    
    this.storageAdapters.set(name, adapter);
  }

  /**
   * Get a storage adapter by name
   * @param {string} name - Adapter name
   * @returns {StorageAdapter} - Storage adapter instance
   * @throws {Error} - If adapter not found
   */
  getStorage(name) {
    const adapter = this.storageAdapters.get(name);
    if (!adapter) {
      throw new Error(`Storage adapter '${name}' not found. Available adapters: ${Array.from(this.storageAdapters.keys()).join(', ')}`);
    }
    return adapter;
  }

  /**
   * Check if a storage adapter exists
   * @param {string} name - Adapter name
   * @returns {boolean}
   */
  hasStorage(name) {
    return this.storageAdapters.has(name);
  }

  /**
   * Register a file field
   * @param {string} modelName - Model name
   * @param {string} fieldName - Field name
   * @param {FileField} fileField - FileField instance
   */
  registerFileField(modelName, fieldName, fileField) {
    const key = `${modelName}:${fieldName}`;
    this.fileFields.set(key, fileField);
  }

  /**
   * Get a file field
   * @param {string} modelName - Model name
   * @param {string} fieldName - Field name
   * @returns {FileField|null} - FileField instance or null
   */
  getFileField(modelName, fieldName) {
    const key = `${modelName}:${fieldName}`;
    return this.fileFields.get(key) || null;
  }

  /**
   * Handle file upload
   * @param {Object} file - File object from multer
   * @param {Object} options - Upload options
   * @param {string} options.modelName - Model name
   * @param {string} options.fieldName - Field name
   * @param {number|string} options.recordId - Record ID
   * @param {string} options.storage - Storage adapter name (optional)
   * @returns {Promise<{url: string, key: string}>}
   */
  async handleUpload(file, options) {
    const { modelName, fieldName, recordId, storage } = options;
    
    // Validate required options
    if (!modelName) {
      throw new ValidationError('modelName is required', { code: 'MISSING_MODEL_NAME' });
    }
    if (!fieldName) {
      throw new ValidationError('fieldName is required', { code: 'MISSING_FIELD_NAME' });
    }
    if (!recordId) {
      throw new ValidationError('recordId is required', { code: 'MISSING_RECORD_ID' });
    }
    if (!file) {
      throw new ValidationError('file is required', { code: 'MISSING_FILE' });
    }
    
    // Get file field configuration
    const fileField = this.getFileField(modelName, fieldName);
    
    // Validate file if field configuration exists
    if (fileField) {
      fileField.validate(file);
    }
    
    // Determine which storage adapter to use
    const storageName = storage || (fileField ? fileField.storage : null) || this.defaultStorage;
    
    // Get storage adapter
    const storageAdapter = this.getStorage(storageName);
    
    // Upload file
    try {
      const result = await storageAdapter.upload(file, {
        modelName,
        fieldName,
        recordId
      });
      
      return result;
    } catch (error) {
      throw new Error(`Upload failed: ${error.message}`);
    }
  }

  /**
   * Handle file deletion
   * @param {string} key - Storage key
   * @param {Object} options - Delete options
   * @param {string} options.storage - Storage adapter name (optional)
   * @param {string} options.modelName - Model name (for field lookup)
   * @param {string} options.fieldName - Field name (for field lookup)
   * @returns {Promise<boolean>}
   */
  async handleDelete(key, options = {}) {
    if (!key) {
      return false;
    }
    
    const { storage, modelName, fieldName } = options;
    
    // Determine which storage adapter to use
    let storageName = storage;
    
    // Try to get storage from file field if not provided
    if (!storageName && modelName && fieldName) {
      const fileField = this.getFileField(modelName, fieldName);
      if (fileField) {
        storageName = fileField.storage;
      }
    }
    
    // Fall back to default storage
    if (!storageName) {
      storageName = this.defaultStorage;
    }
    
    // Get storage adapter
    const storageAdapter = this.getStorage(storageName);
    
    // Delete file
    try {
      return await storageAdapter.delete(key);
    } catch (error) {
      throw new Error(`Delete failed: ${error.message}`);
    }
  }

  /**
   * Create multer middleware for file uploads
   * @param {Object} options - Middleware options
   * @param {string} options.modelName - Model name
   * @param {string} options.fieldName - Field name
   * @param {number} options.maxSize - Max file size (optional, from field config)
   * @param {string[]} options.accept - Accepted MIME types (optional, from field config)
   * @returns {Function} - Multer middleware
   */
  createMiddleware(options = {}) {
    const { modelName, fieldName } = options;
    
    // Try to load multer
    let multer;
    try {
      multer = require('multer');
    } catch (error) {
      throw new Error(
        'multer package is required for file uploads. ' +
        'Install it with: npm install multer'
      );
    }
    
    // Get file field configuration
    const fileField = modelName && fieldName ? this.getFileField(modelName, fieldName) : null;
    
    // Determine max file size
    const maxSize = options.maxSize || (fileField ? fileField.maxSize : 5 * 1024 * 1024);
    
    // Determine accepted MIME types
    const accept = options.accept || (fileField ? fileField.accept : ['*/*']);
    
    // Configure multer with memory storage
    const upload = multer({
      storage: multer.memoryStorage(),
      limits: {
        fileSize: maxSize
      },
      fileFilter: (req, file, cb) => {
        // Check MIME type if not wildcard
        if (!accept.includes('*/*')) {
          const mimeType = file.mimetype;
          const isValid = accept.some(acceptType => {
            // Handle wildcard patterns like 'image/*'
            if (acceptType.endsWith('/*')) {
              const prefix = acceptType.replace('/*', '');
              return mimeType.startsWith(prefix + '/');
            }
            // Exact match
            return mimeType === acceptType;
          });
          
          if (!isValid) {
            return cb(new ValidationError(
              `File type '${mimeType}' is not allowed. Accepted types: ${accept.join(', ')}`,
              {
                code: 'INVALID_FILE_TYPE',
                accept,
                actualType: mimeType
              }
            ));
          }
        }
        
        cb(null, true);
      }
    });
    
    return upload.single('file');
  }

  /**
   * Get all registered storage adapter names
   * @returns {string[]}
   */
  getStorageNames() {
    return Array.from(this.storageAdapters.keys());
  }

  /**
   * Get all registered file fields
   * @returns {Array<{modelName: string, fieldName: string, fileField: FileField}>}
   */
  getFileFields() {
    const fields = [];
    for (const [key, fileField] of this.fileFields.entries()) {
      const [modelName, fieldName] = key.split(':');
      fields.push({ modelName, fieldName, fileField });
    }
    return fields;
  }

  /**
   * Clear all registered storage adapters
   */
  clearStorage() {
    this.storageAdapters.clear();
  }

  /**
   * Clear all registered file fields
   */
  clearFileFields() {
    this.fileFields.clear();
  }
}

module.exports = UploadManager;
