/**
 * RouteBuilder - Build route definitions for all models
 * Framework-agnostic route configuration
 */

class RouteBuilder {
  constructor(adminCore) {
    this.adminCore = adminCore;
    this.modelRegistry = adminCore.container.resolve('modelRegistry');
    this.uploadManager = null; // Will be set if file uploads are configured
  }

  /**
   * Set upload manager for file upload routes
   * @param {UploadManager} uploadManager - Upload manager instance
   */
  setUploadManager(uploadManager) {
    this.uploadManager = uploadManager;
  }

  /**
   * Build all routes for all models
   * @returns {Array} Array of route definitions
   */
  buildRoutes() {
    const routes = [];
    const modelNames = this.modelRegistry.getModelNames();

    for (const modelName of modelNames) {
      routes.push(...this.buildModelRoutes(modelName));
    }

    return routes;
  }

  /**
   * Build routes for a specific model
   * @param {string} modelName - Model name
   * @returns {Array} Array of route definitions
   */
  buildModelRoutes(modelName) {
    const resourceName = this.toResourceName(modelName);
    
    const routes = [
      // List
      {
        method: 'GET',
        path: `/${resourceName}`,
        handler: 'list',
        modelName,
        description: `List all ${resourceName}`
      },
      
      // Create
      {
        method: 'POST',
        path: `/${resourceName}`,
        handler: 'create',
        modelName,
        description: `Create a new ${modelName}`
      },
      
      // Get by ID
      {
        method: 'GET',
        path: `/${resourceName}/:id`,
        handler: 'get',
        modelName,
        description: `Get ${modelName} by ID`
      },
      
      // Update
      {
        method: 'PUT',
        path: `/${resourceName}/:id`,
        handler: 'update',
        modelName,
        description: `Update ${modelName}`
      },
      
      // Delete
      {
        method: 'DELETE',
        path: `/${resourceName}/:id`,
        handler: 'delete',
        modelName,
        description: `Delete ${modelName}`
      },
      
      // Bulk delete
      {
        method: 'POST',
        path: `/${resourceName}/bulk-delete`,
        handler: 'bulkDelete',
        modelName,
        description: `Bulk delete ${resourceName}`
      },
      
      // Bulk update
      {
        method: 'POST',
        path: `/${resourceName}/bulk-update`,
        handler: 'bulkUpdate',
        modelName,
        description: `Bulk update ${resourceName}`
      },
      
      // Custom actions
      {
        method: 'POST',
        path: `/${resourceName}/actions/:action`,
        handler: 'customAction',
        modelName,
        description: `Execute custom action on ${resourceName}`
      }
    ];

    // Add file upload routes if upload manager is configured
    if (this.uploadManager) {
      const fileFields = this.getFileFieldsForModel(modelName);
      for (const field of fileFields) {
        // Upload route
        routes.push({
          method: 'POST',
          path: `/${resourceName}/:id/upload/${field.name}`,
          handler: 'upload',
          modelName,
          fieldName: field.name,
          description: `Upload file for ${field.name} field`
        });

        // Delete route
        routes.push({
          method: 'DELETE',
          path: `/${resourceName}/:id/upload/${field.name}`,
          handler: 'deleteFile',
          modelName,
          fieldName: field.name,
          description: `Delete file for ${field.name} field`
        });
      }
    }

    return routes;
  }

  /**
   * Get file fields for a model
   * @param {string} modelName - Model name
   * @returns {Array} Array of file field definitions
   */
  getFileFieldsForModel(modelName) {
    if (!this.uploadManager) {
      return [];
    }

    const fields = [];
    const prefix = `${modelName}:`;
    
    // Iterate through all file fields and find ones for this model
    for (const [key] of this.uploadManager.fileFields.entries()) {
      if (key.startsWith(prefix)) {
        const fieldName = key.substring(prefix.length);
        fields.push({
          name: fieldName,
          modelName: modelName
        });
      }
    }

    return fields;
  }

  /**
   * Convert model name to resource name (lowercase, plural)
   * @param {string} modelName - Model name (e.g., "Product")
   * @returns {string} Resource name (e.g., "products")
   */
  toResourceName(modelName) {
    // Simple pluralization (can be enhanced)
    const lowercase = modelName.toLowerCase();
    
    // Handle common cases
    if (lowercase.endsWith('y')) {
      return lowercase.slice(0, -1) + 'ies';
    }
    if (lowercase.endsWith('s')) {
      return lowercase + 'es';
    }
    return lowercase + 's';
  }

  /**
   * Get route metadata for documentation
   * @returns {Object} Route metadata grouped by model
   */
  getRouteMetadata() {
    const routes = this.buildRoutes();
    const metadata = {};

    for (const route of routes) {
      if (!metadata[route.modelName]) {
        metadata[route.modelName] = [];
      }
      
      metadata[route.modelName].push({
        method: route.method,
        path: route.path,
        handler: route.handler,
        description: route.description
      });
    }

    return metadata;
  }
}

module.exports = RouteBuilder;
