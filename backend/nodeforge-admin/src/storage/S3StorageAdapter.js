/**
 * S3StorageAdapter - Store files on Amazon S3
 */

const StorageAdapter = require('./StorageAdapter');

class S3StorageAdapter extends StorageAdapter {
  /**
   * Create an S3StorageAdapter
   * @param {Object} config - Configuration
   * @param {string} config.bucket - S3 bucket name
   * @param {string} config.region - AWS region
   * @param {string} config.accessKeyId - AWS access key ID
   * @param {string} config.secretAccessKey - AWS secret access key
   * @param {string} config.prefix - Optional prefix for all uploads
   * @param {string} config.acl - ACL for uploaded files (default: 'public-read')
   * @param {string} config.endpoint - Optional custom endpoint (for S3-compatible services)
   * @param {Object} config.uploadOptions - Additional upload options
   */
  constructor(config = {}) {
    super(config);
    
    this.bucket = config.bucket;
    this.region = config.region;
    this.accessKeyId = config.accessKeyId;
    this.secretAccessKey = config.secretAccessKey;
    this.prefix = config.prefix || '';
    this.acl = config.acl || 'public-read';
    this.endpoint = config.endpoint;
    this.uploadOptions = config.uploadOptions || {};
    
    // Lazy load S3 client
    this._s3Client = null;
  }

  /**
   * Get S3 client (lazy loaded)
   * @returns {Object} - S3 client instance
   */
  getS3Client() {
    if (!this._s3Client) {
      try {
        const { S3Client } = require('@aws-sdk/client-s3');
        
        const clientConfig = {
          region: this.region,
          credentials: {
            accessKeyId: this.accessKeyId,
            secretAccessKey: this.secretAccessKey
          }
        };
        
        // Add custom endpoint if provided (for S3-compatible services)
        if (this.endpoint) {
          clientConfig.endpoint = this.endpoint;
          clientConfig.forcePathStyle = true;
        }
        
        this._s3Client = new S3Client(clientConfig);
      } catch (error) {
        throw new Error(
          '@aws-sdk/client-s3 package is required for S3StorageAdapter. ' +
          'Install it with: npm install @aws-sdk/client-s3'
        );
      }
    }
    
    return this._s3Client;
  }

  /**
   * Validate configuration
   * @returns {boolean} - True if valid
   * @throws {Error} - If configuration is invalid
   */
  validateConfig() {
    if (!this.bucket) {
      throw new Error('bucket is required for S3StorageAdapter');
    }
    if (!this.region) {
      throw new Error('region is required for S3StorageAdapter');
    }
    if (!this.accessKeyId) {
      throw new Error('accessKeyId is required for S3StorageAdapter');
    }
    if (!this.secretAccessKey) {
      throw new Error('secretAccessKey is required for S3StorageAdapter');
    }
    return true;
  }

  /**
   * Upload a file to S3
   * @param {Object} file - File object from multer
   * @param {Object} options - Upload options
   * @returns {Promise<{url: string, key: string}>}
   */
  async upload(file, options) {
    const { modelName, fieldName, recordId } = options;
    
    const s3Client = this.getS3Client();
    const { PutObjectCommand } = require('@aws-sdk/client-s3');
    
    // Generate safe filename
    const filename = this.generateSafeFilename(file.originalname, {
      prefix: `${modelName}-${fieldName}-${recordId}`
    });
    
    // Build S3 key (path)
    const keyParts = [this.prefix, modelName, fieldName, filename].filter(Boolean);
    const key = keyParts.join('/');
    
    // Prepare upload parameters
    const uploadParams = {
      Bucket: this.bucket,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
      ACL: this.acl,
      ...this.uploadOptions
    };
    
    try {
      // Upload to S3
      const command = new PutObjectCommand(uploadParams);
      await s3Client.send(command);
      
      // Generate public URL
      const url = this.getUrl(key);
      
      return { url, key };
    } catch (error) {
      throw new Error(`S3 upload failed: ${error.message}`);
    }
  }

  /**
   * Delete a file from S3
   * @param {string} key - S3 key
   * @returns {Promise<boolean>}
   */
  async delete(key) {
    if (!key) {
      return false;
    }
    
    try {
      const s3Client = this.getS3Client();
      const { DeleteObjectCommand } = require('@aws-sdk/client-s3');
      
      const command = new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key
      });
      
      await s3Client.send(command);
      return true;
    } catch (error) {
      // S3 doesn't return error for non-existent files, but handle just in case
      if (error.name === 'NoSuchKey' || error.$metadata?.httpStatusCode === 404) {
        return true;
      }
      throw error;
    }
  }

  /**
   * Get public URL for a file
   * @param {string} key - S3 key
   * @returns {string} - Public URL
   */
  getUrl(key) {
    if (!key) {
      return '';
    }
    
    // If custom endpoint is provided, use it
    if (this.endpoint) {
      const endpointUrl = this.endpoint.replace(/\/$/, '');
      return `${endpointUrl}/${this.bucket}/${key}`;
    }
    
    // Standard S3 URL format
    return `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;
  }

  /**
   * Get signed URL for private files
   * @param {string} key - S3 key
   * @param {number} expiresIn - Expiration time in seconds (default: 3600)
   * @returns {Promise<string>} - Signed URL
   */
  async getSignedUrl(key, expiresIn = 3600) {
    if (!key) {
      return '';
    }
    
    const s3Client = this.getS3Client();
    const { GetObjectCommand } = require('@aws-sdk/client-s3');
    const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
    
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key
    });
    
    return await getSignedUrl(s3Client, command, { expiresIn });
  }

  /**
   * Check if a file exists on S3
   * @param {string} key - S3 key
   * @returns {Promise<boolean>}
   */
  async exists(key) {
    try {
      const s3Client = this.getS3Client();
      const { HeadObjectCommand } = require('@aws-sdk/client-s3');
      
      const command = new HeadObjectCommand({
        Bucket: this.bucket,
        Key: key
      });
      
      await s3Client.send(command);
      return true;
    } catch (error) {
      if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
        return false;
      }
      throw error;
    }
  }

  /**
   * Get file metadata from S3
   * @param {string} key - S3 key
   * @returns {Promise<Object>} - File metadata
   */
  async getMetadata(key) {
    const s3Client = this.getS3Client();
    const { HeadObjectCommand } = require('@aws-sdk/client-s3');
    
    const command = new HeadObjectCommand({
      Bucket: this.bucket,
      Key: key
    });
    
    const response = await s3Client.send(command);
    
    return {
      contentType: response.ContentType,
      contentLength: response.ContentLength,
      lastModified: response.LastModified,
      etag: response.ETag,
      metadata: response.Metadata
    };
  }

  /**
   * List files in a prefix
   * @param {string} prefix - Prefix to list
   * @param {number} maxKeys - Maximum number of keys to return
   * @returns {Promise<Array>} - Array of file keys
   */
  async listFiles(prefix = '', maxKeys = 1000) {
    const s3Client = this.getS3Client();
    const { ListObjectsV2Command } = require('@aws-sdk/client-s3');
    
    const command = new ListObjectsV2Command({
      Bucket: this.bucket,
      Prefix: prefix,
      MaxKeys: maxKeys
    });
    
    const response = await s3Client.send(command);
    
    return (response.Contents || []).map(item => ({
      key: item.Key,
      size: item.Size,
      lastModified: item.LastModified,
      etag: item.ETag
    }));
  }

  /**
   * Copy a file within S3
   * @param {string} sourceKey - Source key
   * @param {string} destinationKey - Destination key
   * @returns {Promise<boolean>}
   */
  async copy(sourceKey, destinationKey) {
    const s3Client = this.getS3Client();
    const { CopyObjectCommand } = require('@aws-sdk/client-s3');
    
    const command = new CopyObjectCommand({
      Bucket: this.bucket,
      CopySource: `${this.bucket}/${sourceKey}`,
      Key: destinationKey,
      ACL: this.acl
    });
    
    await s3Client.send(command);
    return true;
  }
}

module.exports = S3StorageAdapter;
