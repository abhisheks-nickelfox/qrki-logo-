const ServiceContainer = require('./ServiceContainer');
const EventBus = require('./EventBus');
const OperationPipeline = require('./OperationPipeline');
const ModelRegistry = require('./ModelRegistry');
const { QueryBuilder } = require('../query');
const PerformanceGuard = require('../utils/PerformanceGuard');
const { ErrorHandler } = require('../errors');
const { HookManager } = require('../hooks');
const { ModelConfigManager } = require('../config');
const { FieldCustomizer, WidgetRegistry } = require('../fields');
const { BulkActionHandler, BulkActionRegistry } = require('../bulk');
const { ConfigValidator, DataNormalizer } = require('../validation');

/**
 * AdminCore - Main facade for NodeForge Admin
 * Provides initialization and configuration
 */
class AdminCore {
  constructor(config = {}) {
    // Validate configuration
    ConfigValidator.validateAdminConfig(config);

    this.config = {
      basePath: config.basePath || '/admin',
      performance: config.performance || {},
      auth: config.auth || {},
      compatibility: {
        fieldNaming: {
          enabled: true,
          preserveOriginal: true,
          customMappings: {},
          ...config.compatibility?.fieldNaming
        },
        ...config.compatibility
      },
      ...config
    };

    // Initialize service container
    this.container = new ServiceContainer();
    
    // Register core services
    this.registerCoreServices();
  }

  /**
   * Register core services in the container
   */
  registerCoreServices() {
    // Event Bus (singleton)
    this.container.singleton('eventBus', () => new EventBus());

    // Error Handler (singleton)
    this.container.singleton('errorHandler', () => new ErrorHandler());

    // Model Registry (singleton)
    this.container.singleton('modelRegistry', () => new ModelRegistry());

    // Model Config Manager (singleton)
    this.container.singleton('configManager', () => new ModelConfigManager());

    // Permission Engine (singleton)
    this.container.singleton('permissionEngine', () => {
      const PermissionEngine = require('../permissions/PermissionEngine');
      return new PermissionEngine(this.config.permissions || {});
    });

    // Widget Registry (singleton)
    this.container.singleton('widgetRegistry', () => new WidgetRegistry());

    // Field Customizer (singleton)
    this.container.singleton('fieldCustomizer', (container) => {
      const widgetRegistry = container.resolve('widgetRegistry');
      const configManager = container.resolve('configManager');
      return new FieldCustomizer(widgetRegistry, configManager);
    });

    // Bulk Action Registry (singleton)
    this.container.singleton('bulkActionRegistry', () => new BulkActionRegistry());

    // Bulk Action Handler (singleton)
    this.container.singleton('bulkActionHandler', (container) => {
      return new BulkActionHandler(container);
    });

    // Hook Manager (singleton)
    this.container.singleton('hookManager', (container) => {
      return new HookManager(container);
    });

    // Performance Guard (singleton)
    this.container.singleton('performanceGuard', (container) => {
      return new PerformanceGuard(this.config.performance);
    });

    // Plugin Manager (singleton)
    this.container.singleton('pluginManager', (container) => {
      const { PluginManager } = require('../plugins');
      const eventBus = container.resolve('eventBus');
      const apiVersion = this.config.apiVersion || '1.0';
      return new PluginManager(eventBus, apiVersion);
    });

    // Upload Manager (singleton) - for file uploads
    this.container.singleton('uploadManager', () => {
      const { UploadManager } = require('../upload');
      const uploadConfig = this.config.upload || {};
      return new UploadManager(uploadConfig);
    });

    // Audit Logger (singleton) - only if audit model is configured
    if (this.config.audit && this.config.audit.enabled !== false) {
      this.container.singleton('auditLogger', (container) => {
        const { AuditLogger } = require('../audit');
        const auditModel = this.config.audit.model;
        return new AuditLogger(auditModel);
      });

      this.container.singleton('auditMiddleware', (container) => {
        const { AuditMiddleware } = require('../audit');
        const auditLogger = container.resolve('auditLogger');
        return new AuditMiddleware(auditLogger);
      });
    }

    // Operation Pipeline (factory)
    this.container.register('operationPipeline', (container) => {
      return new OperationPipeline(container);
    });

    // Query Builder (factory)
    this.container.register('queryBuilder', (container) => {
      const adapter = container.resolve('ormAdapter');
      const performanceGuard = container.resolve('performanceGuard');
      return new QueryBuilder(adapter, performanceGuard);
    });

    // Authentication Services (conditional on auth.enabled)
    if (this.config.auth?.enabled) {
      this.container.singleton('authController', () => {
        const AuthController = require('../auth/AuthController');
        const userModel = this.config.auth.userModel;
        const jwtSecret = this.config.auth.jwtSecret;
        
        if (!userModel) {
          throw new Error('auth.userModel is required when auth.enabled is true');
        }
        if (!jwtSecret) {
          throw new Error('auth.jwtSecret is required when auth.enabled is true');
        }
        
        return new AuthController(userModel, jwtSecret);
      });
      
      this.container.singleton('authMiddleware', () => {
        const AuthMiddleware = require('../auth/AuthMiddleware');
        const userModel = this.config.auth.userModel;
        const jwtSecret = this.config.auth.jwtSecret;
        
        return new AuthMiddleware(jwtSecret, userModel);
      });
    }
  }

  /**
   * Initialize with ORM adapter
   */
  async init(ormAdapter) {
    if (!ormAdapter) {
      throw new Error('ORM adapter is required');
    }

    // Validate adapter
    ConfigValidator.validateAdapter(ormAdapter);

    // Register ORM adapter
    this.container.instance('ormAdapter', ormAdapter);

    // Register AdminCore instance for controlled queries in hooks
    this.container.instance('adminCore', this);

    // Auto-discover and register models
    const modelRegistry = this.container.resolve('modelRegistry');
    const models = ormAdapter.getModels();

    // Enhanced Sequelize compatibility validation
    if (ormAdapter.constructor.name === 'SequelizeAdapter' && ormAdapter.sequelize) {
      try {
        const compatibilityResults = await ConfigValidator.validateSequelizeCompatibility(
          ormAdapter.sequelize, 
          models
        );
        
        // Store compatibility results for health check endpoint
        this.compatibilityResults = compatibilityResults;
      } catch (error) {
        // Log the error but don't fail initialization unless it's critical
        console.warn(`[NodeForge Admin] Compatibility validation failed: ${error.message}`);
        
        // Store partial results if available
        if (error.details && error.details.results) {
          this.compatibilityResults = error.details.results;
        }
        
        // Only fail initialization if no models are available
        if (!models || Object.keys(models).length === 0) {
          throw error;
        }
      }
    } else {
      // Basic validation for non-Sequelize adapters
      ConfigValidator.validateModelsBasic(models);
      console.log(`[NodeForge Admin] Discovered ${Object.keys(models).length} models`);
    }

    for (const [modelName, model] of Object.entries(models)) {
      try {
        // Extract metadata using adapter
        const fields = ormAdapter.getFields(model);
        const relations = ormAdapter.getRelations(model);

        // Normalize metadata using DataNormalizer with field naming options
        const fieldNamingOptions = this.config.compatibility?.fieldNaming || {};
        const metadata = {
          modelName: modelName,
          tableName: model.tableName || modelName,
          fields: DataNormalizer.normalizeFields(fields, ormAdapter.constructor.name, { fieldNaming: fieldNamingOptions }),
          relations: DataNormalizer.normalizeRelations(relations, ormAdapter.constructor.name)
        };

        // Register model
        modelRegistry.models.set(modelName, model);
        modelRegistry.setMetadata(modelName, metadata);
        
        console.log(`✅ Registered model: ${modelName} (${Object.keys(metadata.fields).length} fields, ${Object.keys(metadata.relations).length} relations)`);
      } catch (error) {
        console.error(`❌ Failed to register model '${modelName}':`, error.message);
        throw error;
      }
    }

    console.log(`[NodeForge Admin] Initialization complete - ${Object.keys(models).length} models registered`);

    // Initialize file upload system
    await this.initializeFileUpload();

    // Initialize authentication if enabled
    await this.initializeAuth();

    return this;
  }

  /**
   * Initialize file upload system
   * Registers storage adapters and detects file fields
   */
  async initializeFileUpload() {
    const uploadManager = this.container.resolve('uploadManager');
    const uploadConfig = this.config.upload || {};

    // Register default local storage adapter if not disabled
    if (uploadConfig.local !== false) {
      const { LocalStorageAdapter } = require('../storage');
      const localConfig = uploadConfig.local || {};
      const localAdapter = new LocalStorageAdapter({
        uploadDir: localConfig.uploadDir || './uploads',
        baseUrl: localConfig.baseUrl || '/uploads'
      });
      uploadManager.registerStorage('local', localAdapter);
      console.log('✅ Registered local storage adapter');
    }

    // Register Cloudinary adapter if configured
    if (uploadConfig.cloudinary) {
      try {
        const { CloudinaryStorageAdapter } = require('../storage');
        const cloudinaryAdapter = new CloudinaryStorageAdapter(uploadConfig.cloudinary);
        uploadManager.registerStorage('cloudinary', cloudinaryAdapter);
        console.log('✅ Registered Cloudinary storage adapter');
      } catch (error) {
        console.warn('⚠️  Failed to register Cloudinary adapter:', error.message);
      }
    }

    // Register S3 adapter if configured
    if (uploadConfig.s3) {
      try {
        const { S3StorageAdapter } = require('../storage');
        const s3Adapter = new S3StorageAdapter(uploadConfig.s3);
        uploadManager.registerStorage('s3', s3Adapter);
        console.log('✅ Registered S3 storage adapter');
      } catch (error) {
        console.warn('⚠️  Failed to register S3 adapter:', error.message);
      }
    }

    // Detect and register file fields from model configurations
    const modelRegistry = this.container.resolve('modelRegistry');
    const configManager = this.container.resolve('configManager');
    
    for (const modelName of modelRegistry.getModelNames()) {
      const modelConfig = configManager.getConfig(modelName);
      if (modelConfig && modelConfig.fields) {
        for (const [fieldName, fieldConfig] of Object.entries(modelConfig.fields)) {
          if (fieldConfig.widget === 'file' || fieldConfig.type === 'file') {
            const FileField = require('../fields/FileField');
            const fileField = new FileField({
              storage: fieldConfig.storage || uploadConfig.defaultStorage || 'local',
              maxSize: fieldConfig.maxSize,
              accept: fieldConfig.accept,
              label: fieldConfig.label || fieldName
            });
            uploadManager.registerFileField(modelName, fieldName, fileField);
            console.log(`✅ Registered file field: ${modelName}.${fieldName}`);
          }
        }
      }
    }

    return this;
  }

  /**
   * Initialize authentication system
   * Creates initial admin user if configured
   */
  async initializeAuth() {
    if (!this.config.auth?.enabled) {
      return;
    }

    const userModel = this.config.auth.userModel;
    const initialAdmin = this.config.auth.initialAdmin;

    // Auto-create initial admin if configured
    if (initialAdmin && userModel) {
      try {
        const existingAdmin = await userModel.findOne({
          where: { role: 'SUPER_ADMIN' }
        });

        if (!existingAdmin) {
          const bcrypt = require('bcrypt');
          const hashedPassword = await bcrypt.hash(initialAdmin.password, 10);

          await userModel.create({
            username: initialAdmin.username,
            email: initialAdmin.email,
            password: hashedPassword,
            role: initialAdmin.role || 'SUPER_ADMIN',
            active: true
          });

          console.log(`✅ Initial admin user created: ${initialAdmin.username}`);
          console.log(`   Email: ${initialAdmin.email}`);
          console.log(`   Role: ${initialAdmin.role || 'SUPER_ADMIN'}`);
          console.log(`   ⚠️  Please change the password after first login!`);
        } else {
          console.log(`✅ Admin user already exists: ${existingAdmin.username}`);
        }
      } catch (error) {
        console.error(`❌ Failed to create initial admin user:`, error.message);
        // Don't throw - allow server to start even if admin creation fails
      }
    }

    return this;
  }

  /**
   * Normalize fields from ORM-specific format
   */
  normalizeFields(rawFields) {
    const normalized = {};

    for (const [fieldName, fieldDef] of Object.entries(rawFields)) {
      normalized[fieldName] = {
        name: fieldName,
        type: fieldDef.type?.key || fieldDef.type,
        primaryKey: fieldDef.primaryKey || false,
        autoIncrement: fieldDef.autoIncrement || false,
        allowNull: fieldDef.allowNull !== false,
        unique: fieldDef.unique || false,
        defaultValue: fieldDef.defaultValue
      };
    }

    return normalized;
  }

  /**
   * Register a model manually
   */
  register(modelName, model, config = {}) {
    const modelRegistry = this.container.resolve('modelRegistry');
    
    // Register model with ModelRegistry (it extracts modelName from model.name)
    modelRegistry.register(model, config);
    
    // Store configuration
    const configManager = this.container.resolve('configManager');
    const metadata = modelRegistry.getMetadata(modelName);
    configManager.setConfig(modelName, config, metadata);
    
    // Register hooks if provided
    if (config.hooks) {
      const hookManager = this.container.resolve('hookManager');
      hookManager.register(modelName, config.hooks);
    }
    
    return this;
  }

  /**
   * Configure storage adapter for file uploads
   * @param {string} name - Storage adapter name
   * @param {StorageAdapter} adapter - Storage adapter instance
   */
  configureStorage(name, adapter) {
    const uploadManager = this.container.resolve('uploadManager');
    uploadManager.registerStorage(name, adapter);
    console.log(`✅ Configured storage adapter: ${name}`);
    return this;
  }

  /**
   * Configure file field for a model
   * @param {string} modelName - Model name
   * @param {string} fieldName - Field name
   * @param {Object} options - File field options
   */
  configureFileField(modelName, fieldName, options = {}) {
    const uploadManager = this.container.resolve('uploadManager');
    const FileField = require('../fields/FileField');
    
    const fileField = new FileField({
      storage: options.storage || this.config.upload?.defaultStorage || 'local',
      maxSize: options.maxSize,
      accept: options.accept,
      label: options.label || fieldName,
      required: options.required
    });
    
    uploadManager.registerFileField(modelName, fieldName, fileField);
    console.log(`✅ Configured file field: ${modelName}.${fieldName}`);
    return this;
  }

  /**
   * Get upload manager instance
   */
  getUploadManager() {
    return this.container.resolve('uploadManager');
  }

  /**
   * Get service from container
   */
  get(serviceName) {
    return this.container.resolve(serviceName);
  }

  /**
   * Execute an operation through the pipeline
   */
  async execute(operation, model, context = {}) {
    const pipeline = this.container.resolve('operationPipeline');
    const modelRegistry = this.container.resolve('modelRegistry');

    const ctx = {
      operation,
      model,
      modelRegistry,
      container: this.container,
      ...context
    };

    return await pipeline.execute(ctx);
  }

  /**
   * Subscribe to events
   */
  on(event, handler, priority = 0) {
    const eventBus = this.container.resolve('eventBus');
    return eventBus.on(event, handler, priority);
  }

  /**
   * Emit an event
   */
  async emit(event, data) {
    const eventBus = this.container.resolve('eventBus');
    return await eventBus.emit(event, data);
  }

  /**
   * Get all registered models
   */
  getModels() {
    const modelRegistry = this.container.resolve('modelRegistry');
    return modelRegistry.getAll();
  }

  /**
   * Get model metadata
   */
  getModelMetadata(modelName) {
    const modelRegistry = this.container.resolve('modelRegistry');
    return modelRegistry.getMetadata(modelName);
  }

  /**
   * Get model configuration
   */
  getModelConfig(modelName) {
    const configManager = this.container.resolve('configManager');
    return configManager.getConfig(modelName);
  }

  /**
   * Configure a model
   * @param {string} modelName - Model name
   * @param {Object} config - Model configuration
   * @returns {AdminCore} this for chaining
   */
  configureModel(modelName, config = {}) {
    const configManager = this.container.resolve('configManager');
    const modelRegistry = this.container.resolve('modelRegistry');
    const metadata = modelRegistry.getMetadata(modelName);
    
    if (!metadata) {
      throw new Error(`Model "${modelName}" is not registered`);
    }
    
    // Validate model configuration
    ConfigValidator.validateModelConfig(modelName, config, metadata);
    
    configManager.setConfig(modelName, config, metadata);
    
    // Register hooks if provided
    if (config.hooks) {
      const hookManager = this.container.resolve('hookManager');
      hookManager.register(modelName, config.hooks);
    }
    
    return this;
  }

  /**
   * Register a hook for a model
   * @param {string} modelName - Model name
   * @param {Object} hooks - Hook definitions
   * @returns {AdminCore} this for chaining
   */
  registerHook(modelName, hooks) {
    const hookManager = this.container.resolve('hookManager');
    hookManager.register(modelName, hooks);
    return this;
  }

  /**
   * Get configuration
   */
  getConfig() {
    return this.config;
  }

  /**
   * Create Express router with API routes
   * @param {Object} express - Express instance
   * @param {Object} options - Adapter options
   * @returns {Object} Express router
   */
  createExpressRouter(express, options = {}) {
    const ExpressAdapter = require('../api/ExpressAdapter');
    const adapter = new ExpressAdapter(this, options);
    return adapter.createRouter(express);
  }

  /**
   * Execute custom bulk action
   * @param {string} modelName - Model name
   * @param {string} actionName - Action name
   * @param {Array} ids - Record IDs
   * @param {Object} context - Request context
   * @returns {Promise<any>} Action result
   */
  async executeCustomAction(modelName, actionName, ids, context = {}) {
    const bulkHandler = this.container.resolve('bulkActionHandler');
    return await bulkHandler.executeCustomAction(modelName, actionName, ids, context);
  }

  /**
   * Convenience method: Find all records
   * @param {string} modelName - Model name
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Result with rows and pagination
   */
  async findAll(modelName, options = {}) {
    const result = await this.execute('findAll', modelName, { params: options });
    // Return the full response with data and meta for proper formatting
    return {
      data: result.response.data || [],
      total: result.response.meta?.total || 0,
      page: result.response.meta?.page || 1,
      limit: result.response.meta?.limit || 20
    };
  }

  /**
   * Convenience method: Find record by ID
   * @param {string} modelName - Model name
   * @param {number|string} id - Record ID
   * @returns {Promise<Object>} Record
   */
  async findById(modelName, id) {
    const result = await this.execute('findOne', modelName, { params: { id } });
    return result.response.data || null;
  }

  /**
   * Convenience method: Create record
   * @param {string} modelName - Model name
   * @param {Object} data - Record data
   * @param {Object} context - Request context
   * @returns {Promise<Object>} Created record
   */
  async create(modelName, data, context = {}) {
    const result = await this.execute('create', modelName, { data, ...context });
    return result.response.data;
  }

  /**
   * Convenience method: Update record
   * @param {string} modelName - Model name
   * @param {number|string} id - Record ID
   * @param {Object} data - Update data
   * @param {Object} context - Request context
   * @returns {Promise<Object>} Updated record
   */
  async update(modelName, id, data, context = {}) {
    const result = await this.execute('update', modelName, { params: { id }, data, ...context });
    return result.response.data;
  }

  /**
   * Convenience method: Delete record
   * @param {string} modelName - Model name
   * @param {number|string} id - Record ID
   * @param {Object} context - Request context
   * @returns {Promise<boolean>} Success
   */
  async delete(modelName, id, context = {}) {
    const result = await this.execute('delete', modelName, { params: { id }, ...context });
    return result.response.success;
  }

  /**
   * Convenience method: Bulk delete records
   * @param {string} modelName - Model name
   * @param {Array} ids - Record IDs
   * @param {Object} context - Request context
   * @returns {Promise<Object>} Bulk operation result
   */
  async bulkDelete(modelName, ids, context = {}) {
    const bulkHandler = this.container.resolve('bulkActionHandler');
    return await bulkHandler.bulkDelete(modelName, ids, context);
  }

  /**
   * Convenience method: Bulk update records
   * @param {string} modelName - Model name
   * @param {Array} ids - Record IDs
   * @param {Object} data - Update data
   * @param {Object} context - Request context
   * @returns {Promise<Object>} Bulk operation result
   */
  async bulkUpdate(modelName, ids, data, context = {}) {
    const bulkHandler = this.container.resolve('bulkActionHandler');
    return await bulkHandler.bulkUpdate(modelName, ids, data, context);
  }

  /**
   * Register a plugin
   * @param {BasePlugin} plugin - Plugin instance
   * @returns {Promise<AdminCore>} this for chaining
   */
  async use(plugin) {
    const pluginManager = this.container.resolve('pluginManager');
    pluginManager.setAdmin(this);
    await pluginManager.use(plugin);
    return this;
  }

  /**
   * Initialize all plugins
   * @returns {Promise<AdminCore>} this for chaining
   */
  async initializePlugins() {
    const pluginManager = this.container.resolve('pluginManager');
    await pluginManager.initializeAll(this);
    return this;
  }

  /**
   * Get audit logger
   * @returns {AuditLogger|null} Audit logger instance or null if not configured
   */
  getAuditLogger() {
    try {
      return this.container.resolve('auditLogger');
    } catch (error) {
      return null;
    }
  }

  /**
   * Get plugin manager
   * @returns {PluginManager} Plugin manager instance
   */
  getPluginManager() {
    return this.container.resolve('pluginManager');
  }
}

module.exports = AdminCore;
