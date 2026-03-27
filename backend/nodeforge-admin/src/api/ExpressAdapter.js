/**
 * ExpressAdapter - Bind framework-agnostic API to Express
 * Express-specific HTTP adapter
 */

const RequestParser = require('./RequestParser');
const ResponseFormatter = require('./ResponseFormatter');
const RouteBuilder = require('./RouteBuilder');

class ExpressAdapter {
  constructor(adminCore, options = {}) {
    this.adminCore = adminCore;
    this.options = {
      prefix: options.prefix || '',
      cors: options.cors !== false, // Enable CORS by default
      ...options
    };
    
    this.requestParser = new RequestParser();
    this.responseFormatter = new ResponseFormatter();
    this.routeBuilder = new RouteBuilder(adminCore);
    
    // Set upload manager on route builder if available
    try {
      const uploadManager = adminCore.getUploadManager();
      if (uploadManager) {
        this.routeBuilder.setUploadManager(uploadManager);
      }
    } catch (error) {
      // Upload manager not available, skip file upload routes
    }
  }

  /**
   * Create Express router with all routes
   * @param {Object} express - Express instance
   * @returns {Object} Express router
   */
  createRouter(express) {
    const router = express.Router();

    // Add CORS middleware if enabled
    if (this.options.cors) {
      router.use(this.corsMiddleware());
    }

    // Add authentication routes if auth is enabled
    if (this.adminCore.config.auth?.enabled) {
      this.mountAuthRoutes(router);
    }

    // Add health check endpoint (public)
    router.get('/health', this.createHealthCheckHandler());

    // Add schema endpoint (protected if auth enabled)
    const schemaHandler = this.createSchemaHandler();
    if (this.adminCore.config.auth?.enabled) {
      router.get('/schema', this.authMiddleware(), schemaHandler);
    } else {
      router.get('/schema', schemaHandler);
    }

    // Add documentation endpoints (public)
    router.get('/docs', this.createDocsIndexHandler());
    router.get('/docs/:filename', this.createDocsHandler());

    // Build and mount all routes (protected if auth enabled)
    const routes = this.routeBuilder.buildRoutes();
    
    for (const route of routes) {
      this.mountRoute(router, route);
    }

    // Error handling middleware
    router.use(this.errorMiddleware());

    return router;
  }

  /**
   * Mount authentication routes
   * @param {Object} router - Express router
   */
  mountAuthRoutes(router) {
    try {
      const authController = this.adminCore.get('authController');
      const authMiddleware = this.adminCore.get('authMiddleware');

      // Public auth endpoints
      router.post('/auth/login', (req, res) => authController.login(req, res));
      router.post('/auth/logout', (req, res) => authController.logout(req, res));

      // Protected auth endpoints
      router.get('/auth/me', authMiddleware.authenticate(), (req, res) => {
        authController.me(req, res);
      });
      router.post('/auth/change-password', authMiddleware.authenticate(), (req, res) => {
        authController.changePassword(req, res);
      });

      console.log('✅ Authentication routes mounted');
    } catch (error) {
      console.error('❌ Failed to mount authentication routes:', error.message);
      throw error;
    }
  }

  /**
   * Get authentication middleware (conditional)
   * @param {string} path - Route path (optional, for checking public paths)
   * @returns {Function} Express middleware
   */
  authMiddleware(path) {
    if (!this.adminCore.config.auth?.enabled) {
      return (req, res, next) => next(); // No-op if auth disabled
    }

    // Public paths that don't require authentication
    const publicPaths = ['/health', '/auth/login', '/auth/logout', '/docs'];
    if (path && publicPaths.some(p => path.startsWith(p))) {
      return (req, res, next) => next();
    }

    try {
      const authMiddleware = this.adminCore.get('authMiddleware');
      return authMiddleware.authenticate();
    } catch (error) {
      console.error('❌ Failed to get auth middleware:', error.message);
      // Return a middleware that rejects all requests if auth is broken
      return (req, res, next) => {
        res.status(500).json({
          success: false,
          error: 'Authentication system error'
        });
      };
    }
  }

  /**
   * Create health check endpoint handler
   * @returns {Function} Express route handler
   */
  createHealthCheckHandler() {
    return async (req, res) => {
      try {
        const models = this.adminCore.getModels();
        const adapter = this.adminCore.get('ormAdapter');
        const modelCount = Object.keys(models).length;

        // Check database connection
        let dbConnected = false;
        let dbType = 'unknown';
        try {
          if (adapter.sequelize) {
            await adapter.sequelize.authenticate();
            dbConnected = true;
            dbType = adapter.sequelize.getDialect();
          }
        } catch (error) {
          console.error('[Health Check] Database connection failed:', error.message);
        }

        const health = {
          status: dbConnected && modelCount > 0 ? 'ok' : 'degraded',
          version: require('../../package.json').version,
          adapter: adapter.constructor.name,
          models: modelCount,
          database: {
            connected: dbConnected,
            type: dbType
          },
          config: {
            basePath: this.adminCore.config.basePath,
            authEnabled: this.adminCore.config.auth?.enabled || false,
            permissionsEnabled: this.adminCore.config.permissions?.enabled || false
          },
          issues: []
        };

        // Add compatibility information if available
        if (this.adminCore.compatibilityResults) {
          health.compatibility = {
            score: this.adminCore.compatibilityResults.score,
            warnings: this.adminCore.compatibilityResults.warnings.length,
            relations: this.adminCore.compatibilityResults.relations,
            recommendations: this.adminCore.compatibilityResults.recommendations.length
          };

          // Add detailed diagnostics if requested
          if (req.query.detailed === 'true') {
            health.compatibility.details = {
              warnings: this.adminCore.compatibilityResults.warnings,
              recommendations: this.adminCore.compatibilityResults.recommendations
            };
          }

          // Update overall status based on compatibility score
          if (this.adminCore.compatibilityResults.score < 50) {
            health.status = 'degraded';
            health.issues.push(`Low compatibility score: ${this.adminCore.compatibilityResults.score}/100`);
          }
        }

        if (!dbConnected) {
          health.issues.push('Database connection failed');
        }
        if (modelCount === 0) {
          health.issues.push('No models registered');
        }

        res.json(health);
      } catch (error) {
        res.status(500).json({
          status: 'error',
          message: error.message,
          issues: ['Health check failed']
        });
      }
    };
  }

  /**
   * Create schema endpoint handler
   * @returns {Function} Express route handler
   */
  createSchemaHandler() {
    return async (req, res, next) => {
      try {
        const models = this.adminCore.getModels();
        const schema = {};

        for (const [modelName, modelDef] of Object.entries(models)) {
          const metadata = this.adminCore.getModelMetadata(modelName);
          const config = this.adminCore.getModelConfig(modelName);
          const resourceName = this.routeBuilder.toResourceName(modelName);

          // Merge field configurations with metadata
          const fields = { ...metadata.fields };
          if (config.fields) {
            for (const [fieldName, fieldConfig] of Object.entries(config.fields)) {
              if (fields[fieldName]) {
                // Merge field config with metadata
                fields[fieldName] = {
                  ...fields[fieldName],
                  ...fieldConfig
                };
              }
            }
          }

          schema[modelName] = {
            name: modelName,
            resource: resourceName, // Add the API resource path
            fields: fields,
            primaryKey: metadata.primaryKey || 'id',
            displayField: config.displayField || metadata.displayField || 'id',
            labels: config.labels || {
              singular: modelName,
              plural: resourceName
            },
            listDisplay: config.listDisplay || Object.keys(metadata.fields || {}).slice(0, 5),
            searchFields: config.searchFields || [],
            filterFields: config.filterFields || [],
            sortFields: config.sortFields || [],
            hiddenFields: config.hiddenFields || [],
            readonlyFields: config.readonlyFields || [],
            relations: metadata.relations || {}
          };
        }

        res.json({
          success: true,
          data: schema
        });
      } catch (error) {
        next(error);
      }
    };
  }

  /**
   * Create documentation index handler
   * @returns {Function} Express route handler
   */
  createDocsIndexHandler() {
    return async (req, res) => {
      try {
        const path = require('path');
        const fs = require('fs').promises;
        
        // Try to serve the documentation index.html
        const possiblePaths = [
          path.join(__dirname, '..', '..', 'docs', 'index.html'),
          path.join(process.cwd(), 'node_modules', 'nodeforge-admin', 'docs', 'index.html')
        ];
        
        let content;
        for (const possiblePath of possiblePaths) {
          try {
            content = await fs.readFile(possiblePath, 'utf-8');
            break;
          } catch (error) {
            continue;
          }
        }
        
        if (content) {
          res.setHeader('Content-Type', 'text/html');
          res.send(content);
        } else {
          res.json({
            success: true,
            message: 'NodeForge Admin Documentation',
            version: require('../../package.json').version,
            endpoints: {
              docs: 'GET /docs/:filename - Get documentation file',
              examples: 'GET /docs/examples/:filename - Get example files'
            }
          });
        }
      } catch (error) {
        res.status(500).json({
          success: false,
          error: 'Failed to load documentation'
        });
      }
    };
  }

  /**
   * Create documentation file handler
   * @returns {Function} Express route handler
   */
  createDocsHandler() {
    return async (req, res) => {
      try {
        const path = require('path');
        const fs = require('fs').promises;
        const filename = req.params.filename;
        
        // Security: Allow .md and .js files, prevent directory traversal
        const allowedExtensions = ['.md', '.js'];
        const hasValidExtension = allowedExtensions.some(ext => filename.endsWith(ext));
        
        if (!hasValidExtension || filename.includes('..')) {
          return res.status(400).json({ 
            success: false, 
            error: 'Invalid filename. Only .md and .js files are allowed.' 
          });
        }

        // Handle examples path (examples/filename.js)
        let searchPaths = [];
        if (filename.startsWith('examples/')) {
          const exampleFile = filename.replace('examples/', '');
          searchPaths = [
            path.join(__dirname, '..', '..', 'examples', exampleFile),
            path.join(process.cwd(), 'node_modules', 'nodeforge-admin', 'examples', exampleFile)
          ];
        } else {
          // Try multiple locations for regular documentation files
          searchPaths = [
            // First try the docs folder in nodeforge-admin
            path.join(__dirname, '..', '..', 'docs', filename),
            path.join(process.cwd(), 'node_modules', 'nodeforge-admin', 'docs', filename),
            // Then try the root nodeforge-admin directory
            path.join(__dirname, '..', '..', filename),
            path.join(process.cwd(), 'node_modules', 'nodeforge-admin', filename)
          ];
        }
        
        let content;
        let filePath;
        
        for (const possiblePath of searchPaths) {
          try {
            content = await fs.readFile(possiblePath, 'utf-8');
            filePath = possiblePath;
            break;
          } catch (error) {
            continue;
          }
        }
        
        if (!content) {
          return res.status(404).json({ 
            success: false, 
            error: `Document '${filename}' not found` 
          });
        }

        // Get file stats safely
        let lastModified;
        try {
          if (filePath) {
            lastModified = (await fs.stat(filePath)).mtime;
          }
        } catch (error) {
          lastModified = new Date();
        }

        res.json({
          success: true,
          data: {
            filename,
            content,
            path: filePath,
            lastModified
          }
        });
      } catch (error) {
        res.status(500).json({ 
          success: false, 
          error: 'Internal server error' 
        });
      }
    };
  }

  /**
   * Mount a single route on the router
   * @param {Object} router - Express router
   * @param {Object} route - Route definition
   */
  mountRoute(router, route) {
    const method = route.method.toLowerCase();
    const middlewares = [];

    // Apply auth middleware if enabled
    if (this.adminCore.config.auth?.enabled) {
      middlewares.push(this.authMiddleware(route.path));
    }

    // For upload routes, add multer middleware
    if (route.handler === 'upload') {
      const uploadManager = this.adminCore.getUploadManager();
      if (uploadManager) {
        const multerMiddleware = uploadManager.createMiddleware({
          modelName: route.modelName,
          fieldName: route.fieldName
        });
        middlewares.push(multerMiddleware);
      }
    }

    // Add route handler
    const handler = this.createHandler(route);
    middlewares.push(handler);

    // Register route
    router[method](route.path, ...middlewares);
  }

  /**
   * Create route handler
   * @param {Object} route - Route definition
   * @returns {Function} Express route handler
   */
  createHandler(route) {
    return async (req, res, next) => {
      try {
        const result = await this.handleRequest(req, route);
        this.sendResponse(res, result);
      } catch (error) {
        next(error);
      }
    };
  }

  /**
   * Handle request based on route type
   * @param {Object} req - Express request
   * @param {Object} route - Route definition
   * @returns {Promise<Object>} Response object
   */
  async handleRequest(req, route) {
    const user = this.requestParser.extractUser(req);
    const modelName = route.modelName;

    switch (route.handler) {
      case 'list':
        return await this.handleList(req, modelName, user);
      
      case 'create':
        return await this.handleCreate(req, modelName, user);
      
      case 'get':
        return await this.handleGet(req, modelName, user);
      
      case 'update':
        return await this.handleUpdate(req, modelName, user);
      
      case 'delete':
        return await this.handleDelete(req, modelName, user);
      
      case 'bulkDelete':
        return await this.handleBulkDelete(req, modelName, user);
      
      case 'bulkUpdate':
        return await this.handleBulkUpdate(req, modelName, user);
      
      case 'customAction':
        return await this.handleCustomAction(req, modelName, user);
      
      case 'upload':
        return await this.handleFileUpload(req, route, user);
      
      case 'deleteFile':
        return await this.handleFileDelete(req, route, user);
      
      default:
        throw new Error(`Unknown handler: ${route.handler}`);
    }
  }

  /**
   * Handle list request
   */
  async handleList(req, modelName, user) {
    const options = this.requestParser.parseListRequest(req);
    const result = await this.adminCore.findAll(modelName, options);
    return this.responseFormatter.list(result);
  }

  /**
   * Handle create request
   */
  async handleCreate(req, modelName, user) {
    const data = this.requestParser.parseCreateRequest(req);
    const record = await this.adminCore.create(modelName, data, { user });
    return this.responseFormatter.create(record);
  }

  /**
   * Handle get request
   */
  async handleGet(req, modelName, user) {
    const id = this.requestParser.extractId(req);
    const record = await this.adminCore.findById(modelName, id);
    
    if (!record) {
      return this.responseFormatter.notFound(modelName);
    }
    
    return this.responseFormatter.single(record);
  }

  /**
   * Handle update request
   */
  async handleUpdate(req, modelName, user) {
    const id = this.requestParser.extractId(req);
    const data = this.requestParser.parseUpdateRequest(req);
    const record = await this.adminCore.update(modelName, id, data, { user });
    return this.responseFormatter.update(record);
  }

  /**
   * Handle delete request
   */
  async handleDelete(req, modelName, user) {
    const id = this.requestParser.extractId(req);
    await this.adminCore.delete(modelName, id, { user });
    return this.responseFormatter.delete();
  }

  /**
   * Handle bulk delete request
   */
  async handleBulkDelete(req, modelName, user) {
    const ids = this.requestParser.parseBulkDeleteRequest(req);
    const result = await this.adminCore.bulkDelete(modelName, ids, { user });
    return this.responseFormatter.bulk(result);
  }

  /**
   * Handle bulk update request
   */
  async handleBulkUpdate(req, modelName, user) {
    const { ids, data } = this.requestParser.parseBulkUpdateRequest(req);
    const result = await this.adminCore.bulkUpdate(modelName, ids, data, { user });
    return this.responseFormatter.bulk(result);
  }

  /**
   * Handle custom action request
   */
  async handleCustomAction(req, modelName, user) {
    const actionName = this.requestParser.extractActionName(req);
    const { ids, params } = this.requestParser.parseCustomActionRequest(req);
    
    const result = await this.adminCore.executeCustomAction(
      modelName,
      actionName,
      ids,
      { user, ...params }
    );
    
    return this.responseFormatter.action(result);
  }

  /**
   * Handle file upload request
   */
  async handleFileUpload(req, route, user) {
    const recordId = req.params.id;
    const file = req.file;
    const modelName = route.modelName;
    const fieldName = route.fieldName;
    
    // Validate file exists
    if (!file) {
      throw new Error('No file uploaded');
    }
    
    // Get upload manager
    const uploadManager = this.adminCore.getUploadManager();
    if (!uploadManager) {
      throw new Error('Upload manager not configured');
    }
    
    // Get ORM adapter
    const adapter = this.adminCore.get('ormAdapter');
    
    // Get the model
    const models = adapter.getModels();
    const model = models[modelName];
    if (!model) {
      throw new Error(`Model ${modelName} not found`);
    }
    
    // Check if record exists
    const record = await adapter.findById(model, recordId);
    if (!record) {
      throw new Error(`${modelName} with id ${recordId} not found`);
    }
    
    // Get old file key if exists (for cleanup)
    const keyFieldName = `${fieldName}Key`;
    const oldKey = record[keyFieldName];
    
    // Upload file
    const result = await uploadManager.handleUpload(file, {
      modelName,
      fieldName,
      recordId
    });
    
    // Update database record
    const updateData = {
      [fieldName]: result.url,
      [keyFieldName]: result.key
    };
    
    // Also update status field if it exists - set to 'manual' for admin uploads
    const statusFieldName = `${fieldName.replace(/Url$/, '')}Status`;
    const modelFields = Object.keys(model.rawAttributes || model.fields || {});
    if (modelFields.includes(statusFieldName)) {
      updateData[statusFieldName] = 'manual';
    }
    
    // Track who uploaded it
    const uploadedByFieldName = `${fieldName.replace(/Url$/, '')}UploadedBy`;
    if (modelFields.includes(uploadedByFieldName) && user && user.id) {
      updateData[uploadedByFieldName] = user.id;
    }
    
    await adapter.update(model, recordId, updateData);
    
    // Delete old file if exists
    if (oldKey) {
      try {
        await uploadManager.handleDelete(oldKey, {
          modelName,
          fieldName
        });
      } catch (error) {
        // Log error but don't fail the request
        console.error(`Failed to delete old file: ${error.message}`);
      }
    }
    
    // Fetch updated record to return complete data
    const updatedRecord = await adapter.findById(model, recordId);
    
    // Return success response with full record
    return {
      statusCode: 200,
      body: {
        data: updatedRecord
      }
    };
  }

  /**
   * Handle file deletion request
   */
  async handleFileDelete(req, route, user) {
    const recordId = req.params.id;
    const modelName = route.modelName;
    const fieldName = route.fieldName;
    
    // Get upload manager
    const uploadManager = this.adminCore.getUploadManager();
    if (!uploadManager) {
      throw new Error('Upload manager not configured');
    }
    
    // Get ORM adapter
    const adapter = this.adminCore.get('ormAdapter');
    
    // Get the model
    const models = adapter.getModels();
    const model = models[modelName];
    if (!model) {
      throw new Error(`Model ${modelName} not found`);
    }
    
    // Check if record exists
    const record = await adapter.findById(model, recordId);
    if (!record) {
      throw new Error(`${modelName} with id ${recordId} not found`);
    }
    
    // Get file key
    const keyFieldName = `${fieldName}Key`;
    const key = record[keyFieldName];
    
    // Only try to delete from storage if key exists
    if (key) {
      try {
        await uploadManager.handleDelete(key, {
          modelName,
          fieldName
        });
      } catch (error) {
        // Log error but continue - file might already be deleted
        console.error(`Failed to delete file from storage: ${error.message}`);
      }
    }
    
    // Update database record (clear fields regardless of storage deletion)
    const updateData = {
      [fieldName]: null,
      [keyFieldName]: null
    };
    
    // Also update status field if it exists
    const statusFieldName = `${fieldName.replace(/Url$/, '')}Status`;
    const modelFields = Object.keys(model.rawAttributes || model.fields || {});
    if (modelFields.includes(statusFieldName)) {
      updateData[statusFieldName] = 'pending';
    }
    
    await adapter.update(model, recordId, updateData);
    
    // Fetch updated record to return complete data
    const updatedRecord = await adapter.findById(model, recordId);
    
    // Return success response with full record
    return {
      statusCode: 200,
      body: {
        data: updatedRecord
      }
    };
  }

  /**
   * Send response to client
   * @param {Object} res - Express response
   * @param {Object} result - Formatted response
   */
  sendResponse(res, result) {
    // Wrap successful responses with success: true
    if (result.statusCode >= 200 && result.statusCode < 300) {
      res.status(result.statusCode).json({
        success: true,
        ...result.body
      });
    } else {
      // Error responses already have proper structure
      res.status(result.statusCode).json(result.body);
    }
  }

  /**
   * CORS middleware
   * @returns {Function} Express middleware
   */
  corsMiddleware() {
    return (req, res, next) => {
      res.header('Access-Control-Allow-Origin', '*');
      res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      
      if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
      }
      
      next();
    };
  }

  /**
   * Error handling middleware
   * @returns {Function} Express middleware
   */
  errorMiddleware() {
    return (err, req, res, next) => {
      const result = this.responseFormatter.error(err);
      this.sendResponse(res, result);
    };
  }
}

module.exports = ExpressAdapter;
