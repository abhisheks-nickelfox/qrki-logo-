/**
 * Core Type Definitions for NodeForge Admin
 */

/**
 * @typedef {Object} AdminConfig
 * @property {Object} app - Express app instance
 * @property {Object} orm - Sequelize instance
 * @property {string} basePath - Base path for admin routes (default: '/admin')
 * @property {AuthConfig} auth - Authentication configuration
 * @property {PermissionConfig} [permissions] - Permission configuration
 */

/**
 * @typedef {Object} AuthConfig
 * @property {string} secret - Session secret key
 * @property {string} [sessionName] - Session cookie name (default: 'admin-session')
 * @property {number} [sessionMaxAge] - Session max age in ms (default: 24h)
 */

/**
 * @typedef {Object} PermissionConfig
 * @property {Object} roles - Role definitions
 * @property {Object} defaultPermissions - Default permissions per role
 */

/**
 * @typedef {Object} NormalizedField
 * @property {string} name - Field name
 * @property {string} type - Field type (STRING, INTEGER, BOOLEAN, etc.)
 * @property {boolean} [primaryKey] - Is primary key
 * @property {boolean} [autoIncrement] - Auto increment
 * @property {boolean} [allowNull] - Allow null values
 * @property {boolean} [unique] - Unique constraint
 * @property {*} [defaultValue] - Default value
 * @property {Array<string>} [values] - Enum values (for ENUM type)
 * @property {Object} [validate] - Validation rules
 */

/**
 * @typedef {Object} NormalizedRelation
 * @property {string} type - Relation type (hasOne, hasMany, belongsTo, belongsToMany)
 * @property {string} target - Target model name
 * @property {string} [foreignKey] - Foreign key field
 * @property {string} [through] - Through table (for belongsToMany)
 */

/**
 * @typedef {Object} NormalizedMetadata
 * @property {string} modelName - Model name
 * @property {string} tableName - Database table name
 * @property {Array<NormalizedField>} fields - Field definitions
 * @property {Array<NormalizedRelation>} relations - Relationships
 */

/**
 * @typedef {Object} QueryOptions
 * @property {number} [page] - Page number (1-indexed)
 * @property {number} [limit] - Items per page
 * @property {string} [sort] - Sort field
 * @property {string} [order] - Sort order ('asc' or 'desc')
 * @property {string} [search] - Search query
 * @property {Object} [filters] - Filter conditions
 */

/**
 * @typedef {Object} PaginationResult
 * @property {Array} data - Result data
 * @property {number} total - Total count
 * @property {number} page - Current page
 * @property {number} limit - Items per page
 * @property {number} totalPages - Total pages
 * @property {boolean} hasNext - Has next page
 * @property {boolean} hasPrev - Has previous page
 */

/**
 * @typedef {Object} AuditLogEntry
 * @property {number} userId - User who performed action
 * @property {string} modelName - Model name
 * @property {number} recordId - Record ID
 * @property {string} action - Action type (create, update, delete)
 * @property {Object} [oldData] - Data before change
 * @property {Object} [newData] - Data after change
 * @property {Date} timestamp - When action occurred
 */

/**
 * @typedef {Object} Permission
 * @property {boolean} view - Can view records
 * @property {boolean} create - Can create records
 * @property {boolean} update - Can update records
 * @property {boolean} delete - Can delete records
 */

/**
 * @typedef {Object} Role
 * @property {string} name - Role name
 * @property {Object<string, Permission>} permissions - Permissions per model
 */

/**
 * Field type constants
 */
const FieldTypes = {
  STRING: 'STRING',
  INTEGER: 'INTEGER',
  BIGINT: 'BIGINT',
  FLOAT: 'FLOAT',
  DECIMAL: 'DECIMAL',
  BOOLEAN: 'BOOLEAN',
  DATE: 'DATE',
  DATETIME: 'DATETIME',
  TIME: 'TIME',
  TEXT: 'TEXT',
  ENUM: 'ENUM',
  JSON: 'JSON',
  UUID: 'UUID'
};

/**
 * Relation type constants
 */
const RelationTypes = {
  HAS_ONE: 'hasOne',
  HAS_MANY: 'hasMany',
  BELONGS_TO: 'belongsTo',
  BELONGS_TO_MANY: 'belongsToMany'
};

/**
 * Action type constants
 */
const ActionTypes = {
  VIEW: 'view',
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete'
};

/**
 * Role constants
 */
const Roles = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  EDITOR: 'EDITOR',
  VIEWER: 'VIEWER'
};

module.exports = {
  FieldTypes,
  RelationTypes,
  ActionTypes,
  Roles
};

/**
 * Operation type constants
 *//**
 * Operation type constants
 */
const Operations = {
  FIND_ALL: 'findAll',
  FIND_ONE: 'findOne',
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  COUNT: 'count'
};

/**
 * Event name constants
 */
const Events = {
  BEFORE_CREATE: 'before:create',
  AFTER_CREATE: 'after:create',
  BEFORE_UPDATE: 'before:update',
  AFTER_UPDATE: 'after:update',
  BEFORE_DELETE: 'before:delete',
  AFTER_DELETE: 'after:delete',
  BEFORE_FIND: 'before:findAll',
  AFTER_FIND: 'after:findAll'
};

// Re-export with additional constants
module.exports = {
  FieldTypes,
  RelationTypes,
  ActionTypes,
  Roles,
  Operations,
  Events
};
