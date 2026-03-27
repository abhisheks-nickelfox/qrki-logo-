/**
 * CloudinaryService
 * Handles image uploads to Cloudinary
 */

const cloudinary = require('cloudinary').v2;

class CloudinaryService {
  constructor() {
    // Configure Cloudinary
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET
    });

    this.isConfigured = !!(
      process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
    );

    if (!this.isConfigured) {
      console.warn('⚠️  Cloudinary not configured. Set CLOUDINARY_* environment variables.');
    }
  }

  /**
   * Check if Cloudinary is configured
   * @returns {boolean}
   */
  isReady() {
    return this.isConfigured;
  }

  /**
   * Upload college logo to Cloudinary
   * @param {string} filePath - Path to the file to upload
   * @param {number} collegeId - College ID for naming
   * @returns {Promise<Object>} - { url, publicId }
   */
  async uploadLogo(filePath, collegeId) {
    if (!this.isConfigured) {
      throw new Error('Cloudinary is not configured');
    }

    try {
      const result = await cloudinary.uploader.upload(filePath, {
        folder: 'college-logos',
        public_id: `college-${collegeId}`,
        overwrite: true,
        transformation: [
          { width: 500, height: 500, crop: 'limit' },
          { quality: 'auto' },
          { fetch_format: 'auto' }
        ],
        allowed_formats: ['jpg', 'png', 'svg', 'webp']
      });

      return {
        url: result.secure_url,
        publicId: result.public_id,
        format: result.format,
        width: result.width,
        height: result.height,
        bytes: result.bytes
      };
    } catch (error) {
      console.error('Cloudinary upload error:', error);
      throw new Error(`Failed to upload image: ${error.message}`);
    }
  }

  /**
   * Delete logo from Cloudinary
   * @param {string} publicId - Cloudinary public ID
   * @returns {Promise<void>}
   */
  async deleteLogo(publicId) {
    if (!this.isConfigured) {
      console.warn('Cloudinary not configured, skipping delete');
      return;
    }

    try {
      await cloudinary.uploader.destroy(publicId);
      console.log(`✅ Deleted logo from Cloudinary: ${publicId}`);
    } catch (error) {
      console.error('Cloudinary delete error:', error);
      // Don't throw error, just log it
    }
  }

  /**
   * Get optimized logo URL with transformations
   * @param {string} publicId - Cloudinary public ID
   * @param {Object} options - Transformation options
   * @returns {string} - Optimized URL
   */
  getOptimizedUrl(publicId, options = {}) {
    const {
      width = 200,
      height = 200,
      crop = 'fit',
      quality = 'auto',
      format = 'auto'
    } = options;

    return cloudinary.url(publicId, {
      transformation: [
        { width, height, crop },
        { quality },
        { fetch_format: format }
      ],
      secure: true
    });
  }
}

module.exports = CloudinaryService;
