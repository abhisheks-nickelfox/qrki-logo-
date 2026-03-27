/**
 * LocalStorageAdapter - Store files on local filesystem
 */

const StorageAdapter = require('./StorageAdapter');
const fs = require('fs').promises;
const path = require('path');

class LocalStorageAdapter extends StorageAdapter {
  /**
   * Create a LocalStorageAdapter
   * @param {Object} config - Configuration
   * @param {string} config.uploadDir - Upload directory (relative to project root)
   * @param {string} config.baseUrl - Base URL for serving files
   */
  constructor(config = {}) {
    super(config);
    
    this.uploadDir = config.uploadDir || 'uploads';
    this.baseUrl = config.baseUrl || '/uploads';
    
    // Ensure baseUrl doesn't end with slash
    if (this.baseUrl.endsWith('/')) {
      this.baseUrl = this.baseUrl.slice(0, -1);
    }
    
    // Store original config to check if values were explicitly set
    this._explicitConfig = config;
  }

  /**
   * Validate configuration
   * @returns {boolean} - True if valid
   * @throws {Error} - If configuration is invalid
   */
  validateConfig() {
    // Check if explicitly set to empty string
    if (this._explicitConfig.hasOwnProperty('uploadDir') && !this._explicitConfig.uploadDir) {
      throw new Error('uploadDir is required for LocalStorageAdapter');
    }
    if (this._explicitConfig.hasOwnProperty('baseUrl') && !this._explicitConfig.baseUrl) {
      throw new Error('baseUrl is required for LocalStorageAdapter');
    }
    return true;
  }

  /**
   * Upload a file to local filesystem
   * @param {Object} file - File object from multer
   * @param {Object} options - Upload options
   * @returns {Promise<{url: string, key: string}>}
   */
  async upload(file, options) {
    const { modelName, fieldName, recordId } = options;
    
    // Generate safe filename
    const filename = this.generateSafeFilename(file.originalname, {
      prefix: `${modelName}-${fieldName}-${recordId}`
    });
    
    // Create subdirectory structure: uploads/modelName/fieldName/
    const subDir = path.join(this.uploadDir, modelName, fieldName);
    await this.ensureDirectory(subDir);
    
    // Full file path
    const filePath = path.join(subDir, filename);
    
    // Write file to disk
    await fs.writeFile(filePath, file.buffer);
    
    // Generate storage key (relative path from uploadDir)
    const key = path.join(modelName, fieldName, filename);
    
    // Generate public URL
    const url = this.getUrl(key);
    
    return { url, key };
  }

  /**
   * Delete a file from local filesystem
   * @param {string} key - Storage key
   * @returns {Promise<boolean>}
   */
  async delete(key) {
    if (!key) {
      return false;
    }
    
    try {
      const filePath = path.join(this.uploadDir, key);
      await fs.unlink(filePath);
      return true;
    } catch (error) {
      // File doesn't exist or can't be deleted
      if (error.code === 'ENOENT') {
        // File doesn't exist, consider it deleted
        return true;
      }
      throw error;
    }
  }

  /**
   * Get public URL for a file
   * @param {string} key - Storage key
   * @returns {string} - Public URL
   */
  getUrl(key) {
    if (!key) {
      return '';
    }
    
    // Normalize path separators to forward slashes for URLs
    const normalizedKey = key.replace(/\\/g, '/');
    return `${this.baseUrl}/${normalizedKey}`;
  }

  /**
   * Ensure directory exists, create if it doesn't
   * @param {string} dirPath - Directory path
   * @returns {Promise<void>}
   */
  async ensureDirectory(dirPath) {
    try {
      await fs.access(dirPath);
    } catch (error) {
      if (error.code === 'ENOENT') {
        // Directory doesn't exist, create it recursively
        await fs.mkdir(dirPath, { recursive: true });
      } else {
        throw error;
      }
    }
  }

  /**
   * Check if a file exists
   * @param {string} key - Storage key
   * @returns {Promise<boolean>}
   */
  async exists(key) {
    try {
      const filePath = path.join(this.uploadDir, key);
      await fs.access(filePath);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get file stats
   * @param {string} key - Storage key
   * @returns {Promise<Object>} - File stats
   */
  async getStats(key) {
    const filePath = path.join(this.uploadDir, key);
    return await fs.stat(filePath);
  }
}

module.exports = LocalStorageAdapter;
