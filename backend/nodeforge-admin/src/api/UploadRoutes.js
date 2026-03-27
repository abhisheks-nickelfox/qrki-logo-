/**
 * UploadRoutes - Generates upload/delete routes for file fields
 */

const { ValidationError } = require('../errors');

class UploadRoutes {
  /**
   * Create UploadRoutes
   * @param {Object} options - Configuration
   * @param {UploadManager} options.uploadManager - Upload manager instance
   * @param {Object} options.adapter - ORM adapter instance
   * @param {Function} options.authMiddleware - Authentication middleware (optional)
   */
  constructor(options = {}) {
    this.uploadManager = options.uploadManager;
    this.adapter = options.adapter;
    this.authMiddleware = options.authMiddleware;
    
    if (!this.uploadManager) {
      throw new Error('uploadManager is required for UploadRoutes');
    }
    if (!this.adapter) {
      throw new Error('adapter is required for UploadRoutes');
    }
  }

  /**
   * Generate upload routes for a model
   * @param {Express.Router} router - Express router
   * @param {string} modelName - Model name
   * @param {Array} fileFields - Array of file field names
   */
  generateRoutes(router, modelName, fileFields = []) {
    if (!router) {
      throw new Error('router is required');
    }
    if (!modelName) {
      throw new Error('modelName is required');
    }

    // Generate routes for each file field
    fileFields.forEach(fieldName => {
      this.createUploadRoute(router, modelName, fieldName);
      this.createDeleteRoute(router, modelName, fieldName);
    });
  }

  /**
   * Create upload route for a specific field
   * @param {Express.Router} router - Express router
   * @param {string} modelName - Model name
   * @param {string} fieldName - Field name
   */
  createUploadRoute(router, modelName, fieldName) {
    const path = `/:id/upload/${fieldName}`;
    
    // Create middleware array
    const middlewares = [];
    
    // Add auth middleware if provided
    if (this.authMiddleware) {
      middlewares.push(this.authMiddleware);
    }
    
    // Add multer middleware
    const multerMiddleware = this.uploadManager.createMiddleware({
      modelName,
      fieldName
    });
    middlewares.push(multerMiddleware);
    
    // Add route handler
    middlewares.push(async (req, res, next) => {
      try {
        await this.handleUpload(req, res, modelName, fieldName);
      } catch (error) {
        next(error);
      }
    });
    
    // Register route
    router.post(path, ...middlewares);
  }

  /**
   * Create delete route for a specific field
   * @param {Express.Router} router - Express router
   * @param {string} modelName - Model name
   * @param {string} fieldName - Field name
   */
  createDeleteRoute(router, modelName, fieldName) {
    const path = `/:id/upload/${fieldName}`;
    
    // Create middleware array
    const middlewares = [];
    
    // Add auth middleware if provided
    if (this.authMiddleware) {
      middlewares.push(this.authMiddleware);
    }
    
    // Add route handler
    middlewares.push(async (req, res, next) => {
      try {
        await this.handleDelete(req, res, modelName, fieldName);
      } catch (error) {
        next(error);
      }
    });
    
    // Register route
    router.delete(path, ...middlewares);
  }

  /**
   * Handle file upload
   * @param {Express.Request} req - Express request
   * @param {Express.Response} res - Express response
   * @param {string} modelName - Model name
   * @param {string} fieldName - Field name
   */
  async handleUpload(req, res, modelName, fieldName) {
    const recordId = req.params.id;
    const file = req.file;
    
    // Validate file exists
    if (!file) {
      throw new ValidationError('No file uploaded', {
        code: 'NO_FILE',
        field: fieldName
      });
    }
    
    // Check if record exists
    const record = await this.adapter.findById(modelName, recordId);
    if (!record) {
      throw new ValidationError(`${modelName} with id ${recordId} not found`, {
        code: 'NOT_FOUND',
        modelName,
        recordId
      });
    }
    
    // Get old file key if exists (for cleanup)
    const keyFieldName = `${fieldName}Key`;
    const oldKey = record[keyFieldName];
    
    // Upload file
    const result = await this.uploadManager.handleUpload(file, {
      modelName,
      fieldName,
      recordId
    });
    
    // Update database record
    const updateData = {
      [fieldName]: result.url,
      [keyFieldName]: result.key
    };
    
    await this.adapter.update(modelName, recordId, updateData);
    
    // Delete old file if exists
    if (oldKey) {
      try {
        await this.uploadManager.handleDelete(oldKey, {
          modelName,
          fieldName
        });
      } catch (error) {
        // Log error but don't fail the request
        console.error(`Failed to delete old file: ${error.message}`);
      }
    }
    
    // Return success response
    res.json({
      success: true,
      data: {
        url: result.url,
        key: result.key,
        field: fieldName
      }
    });
  }

  /**
   * Handle file deletion
   * @param {Express.Request} req - Express request
   * @param {Express.Response} res - Express response
   * @param {string} modelName - Model name
   * @param {string} fieldName - Field name
   */
  async handleDelete(req, res, modelName, fieldName) {
    const recordId = req.params.id;
    
    // Check if record exists
    const record = await this.adapter.findById(modelName, recordId);
    if (!record) {
      throw new ValidationError(`${modelName} with id ${recordId} not found`, {
        code: 'NOT_FOUND',
        modelName,
        recordId
      });
    }
    
    // Get file key
    const keyFieldName = `${fieldName}Key`;
    const key = record[keyFieldName];
    
    if (!key) {
      throw new ValidationError(`No file to delete for field ${fieldName}`, {
        code: 'NO_FILE',
        field: fieldName
      });
    }
    
    // Delete file from storage
    await this.uploadManager.handleDelete(key, {
      modelName,
      fieldName
    });
    
    // Update database record
    const updateData = {
      [fieldName]: null,
      [keyFieldName]: null
    };
    
    await this.adapter.update(modelName, recordId, updateData);
    
    // Return success response
    res.json({
      success: true,
      data: {
        field: fieldName,
        deleted: true
      }
    });
  }

  /**
   * Get all file fields for a model
   * @param {string} modelName - Model name
   * @returns {Array<string>} - Array of file field names
   */
  getFileFieldsForModel(modelName) {
    const allFields = this.uploadManager.getFileFields();
    return allFields
      .filter(f => f.modelName === modelName)
      .map(f => f.fieldName);
  }
}

module.exports = UploadRoutes;
