/**
 * CloudinaryStorageAdapter - Store files on Cloudinary
 */

const StorageAdapter = require('./StorageAdapter');

class CloudinaryStorageAdapter extends StorageAdapter {
  /**
   * Create a CloudinaryStorageAdapter
   * @param {Object} config - Configuration
   * @param {string} config.cloudName - Cloudinary cloud name
   * @param {string} config.apiKey - Cloudinary API key
   * @param {string} config.apiSecret - Cloudinary API secret
   * @param {string} config.folder - Optional folder for uploads
   * @param {Object} config.uploadOptions - Additional upload options
   */
  constructor(config = {}) {
    super(config);
    
    this.cloudName = config.cloudName;
    this.apiKey = config.apiKey;
    this.apiSecret = config.apiSecret;
    this.folder = config.folder || '';
    this.uploadOptions = config.uploadOptions || {};
    
    // Lazy load cloudinary to avoid requiring it if not used
    this._cloudinary = null;
  }

  /**
   * Get cloudinary instance (lazy loaded)
   * @returns {Object} - Cloudinary v2 instance
   */
  getCloudinary() {
    if (!this._cloudinary) {
      try {
        const cloudinary = require('cloudinary').v2;
        
        // Configure cloudinary
        cloudinary.config({
          cloud_name: this.cloudName,
          api_key: this.apiKey,
          api_secret: this.apiSecret
        });
        
        this._cloudinary = cloudinary;
      } catch (error) {
        throw new Error(
          'Cloudinary package is required for CloudinaryStorageAdapter. ' +
          'Install it with: npm install cloudinary'
        );
      }
    }
    
    return this._cloudinary;
  }

  /**
   * Validate configuration
   * @returns {boolean} - True if valid
   * @throws {Error} - If configuration is invalid
   */
  validateConfig() {
    if (!this.cloudName) {
      throw new Error('cloudName is required for CloudinaryStorageAdapter');
    }
    if (!this.apiKey) {
      throw new Error('apiKey is required for CloudinaryStorageAdapter');
    }
    if (!this.apiSecret) {
      throw new Error('apiSecret is required for CloudinaryStorageAdapter');
    }
    return true;
  }

  /**
   * Upload a file to Cloudinary
   * @param {Object} file - File object from multer
   * @param {Object} options - Upload options
   * @returns {Promise<{url: string, key: string}>}
   */
  async upload(file, options) {
    const { modelName, fieldName, recordId } = options;
    
    const cloudinary = this.getCloudinary();
    
    // Generate public_id (Cloudinary's key)
    const filename = this.generateSafeFilename(file.originalname, {
      prefix: `${modelName}-${fieldName}-${recordId}`
    });
    
    // Remove extension for public_id
    const publicId = filename.substring(0, filename.lastIndexOf('.')) || filename;
    
    // Build folder path
    const folderPath = this.folder 
      ? `${this.folder}/${modelName}/${fieldName}`
      : `${modelName}/${fieldName}`;
    
    // Prepare upload options
    const uploadOpts = {
      folder: folderPath,
      public_id: publicId,
      resource_type: 'auto', // Auto-detect resource type
      ...this.uploadOptions
    };
    
    // Upload to Cloudinary using buffer
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        uploadOpts,
        (error, result) => {
          if (error) {
            reject(new Error(`Cloudinary upload failed: ${error.message}`));
          } else {
            resolve({
              url: result.secure_url,
              key: result.public_id
            });
          }
        }
      );
      
      // Write buffer to stream
      uploadStream.end(file.buffer);
    });
  }

  /**
   * Delete a file from Cloudinary
   * @param {string} key - Cloudinary public_id
   * @returns {Promise<boolean>}
   */
  async delete(key) {
    if (!key) {
      return false;
    }
    
    try {
      const cloudinary = this.getCloudinary();
      
      // Determine resource type from key or use auto
      const result = await cloudinary.uploader.destroy(key, {
        resource_type: 'image', // Try image first
        invalidate: true
      });
      
      // If not found as image, try raw
      if (result.result === 'not found') {
        const rawResult = await cloudinary.uploader.destroy(key, {
          resource_type: 'raw',
          invalidate: true
        });
        return rawResult.result === 'ok';
      }
      
      return result.result === 'ok';
    } catch (error) {
      // If file doesn't exist, consider it deleted
      if (error.http_code === 404) {
        return true;
      }
      throw error;
    }
  }

  /**
   * Get public URL for a file
   * @param {string} key - Cloudinary public_id
   * @returns {string} - Public URL
   */
  getUrl(key) {
    if (!key) {
      return '';
    }
    
    const cloudinary = this.getCloudinary();
    
    // Generate secure URL
    return cloudinary.url(key, {
      secure: true,
      resource_type: 'auto'
    });
  }

  /**
   * Get transformation URL for images
   * @param {string} key - Cloudinary public_id
   * @param {Object} transformations - Cloudinary transformation options
   * @returns {string} - Transformed URL
   */
  getTransformedUrl(key, transformations = {}) {
    if (!key) {
      return '';
    }
    
    const cloudinary = this.getCloudinary();
    
    return cloudinary.url(key, {
      secure: true,
      ...transformations
    });
  }

  /**
   * Get thumbnail URL for images
   * @param {string} key - Cloudinary public_id
   * @param {number} width - Thumbnail width
   * @param {number} height - Thumbnail height
   * @returns {string} - Thumbnail URL
   */
  getThumbnailUrl(key, width = 200, height = 200) {
    return this.getTransformedUrl(key, {
      width,
      height,
      crop: 'fill',
      gravity: 'auto'
    });
  }

  /**
   * Check if a file exists on Cloudinary
   * @param {string} key - Cloudinary public_id
   * @returns {Promise<boolean>}
   */
  async exists(key) {
    try {
      const cloudinary = this.getCloudinary();
      await cloudinary.api.resource(key);
      return true;
    } catch (error) {
      if (error.http_code === 404) {
        return false;
      }
      throw error;
    }
  }

  /**
   * Get file metadata from Cloudinary
   * @param {string} key - Cloudinary public_id
   * @returns {Promise<Object>} - File metadata
   */
  async getMetadata(key) {
    const cloudinary = this.getCloudinary();
    return await cloudinary.api.resource(key);
  }
}

module.exports = CloudinaryStorageAdapter;
