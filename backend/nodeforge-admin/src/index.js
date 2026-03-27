/**
 * NodeForge Admin - Main Entry Point
 * Django-like automatic admin panel for Node.js
 */

const AdminCore = require('./core/AdminCore');
const SequelizeAdapter = require('./adapters/orm/SequelizeAdapter');
const PermissionEngine = require('./permissions/PermissionEngine');
const createRoutes = require('./api/routes');
const { ErrorHandler } = require('./errors');
const { HookManager, HookContext } = require('./hooks');
const { ModelConfigManager } = require('./config');
const { FieldCustomizer, WidgetRegistry, widgets } = require('./fields');
const { BulkActionHandler, BulkActionRegistry } = require('./bulk');
const { RequestParser, ResponseFormatter, RouteBuilder, ExpressAdapter, UploadRoutes } = require('./api');
const { AuditLogger, AuditMiddleware, AuditModel } = require('./audit');
const { BasePlugin, PluginValidator, PluginManager } = require('./plugins');
const { RateLimiter, createRateLimiter, createStrictRateLimiter, createLenientRateLimiter } = require('./middleware');
const PerformanceGuard = require('./utils/PerformanceGuard');
const { ConfigValidator, DataNormalizer } = require('./validation');
const FileField = require('./fields/FileField');
const { StorageAdapter, LocalStorageAdapter, CloudinaryStorageAdapter, S3StorageAdapter } = require('./storage');
const { UploadManager } = require('./upload');

// Export core classes
module.exports = {
  // Main class
  AdminCore,
  
  // Adapters
  SequelizeAdapter,
  
  // Permissions
  PermissionEngine,
  
  // Hooks
  HookManager,
  HookContext,
  
  // Configuration
  ModelConfigManager,
  
  // Field Customization
  FieldCustomizer,
  WidgetRegistry,
  widgets,
  
  // Bulk Actions
  BulkActionHandler,
  BulkActionRegistry,
  
  // API Layer
  RequestParser,
  ResponseFormatter,
  RouteBuilder,
  ExpressAdapter,
  UploadRoutes,
  
  // Audit Logging
  AuditLogger,
  AuditMiddleware,
  AuditModel,
  
  // Plugin System
  BasePlugin,
  PluginValidator,
  PluginManager,
  
  // Middleware
  RateLimiter,
  createRateLimiter,
  createStrictRateLimiter,
  createLenientRateLimiter,
  
  // Performance
  PerformanceGuard,
  
  // Validation
  ConfigValidator,
  DataNormalizer,
  
  // File Upload
  FileField,
  StorageAdapter,
  LocalStorageAdapter,
  CloudinaryStorageAdapter,
  S3StorageAdapter,
  UploadManager,
  
  // Utilities
  createRoutes,
  ErrorHandler,
  
  // Types and constants
  ...require('./core/types'),
  
  // Factory function for easy initialization
  create: (config = {}) => {
    return new AdminCore(config);
  }
};
