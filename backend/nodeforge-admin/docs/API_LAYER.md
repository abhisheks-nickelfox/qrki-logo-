# NodeForge Admin - API Layer Documentation

## Overview

The API layer provides RESTful endpoints for all admin operations. It handles request parsing, response formatting, routing, and integration with Express.js applications.

## Architecture

```
Request → ExpressAdapter → RouteBuilder → RequestParser → 
Controller → ResponseFormatter → Response
```

## 1. ExpressAdapter (`src/api/ExpressAdapter.js`)

### Purpose
Integrates NodeForge Admin with Express.js applications, providing middleware and route mounting capabilities.

### Key Responsibilities
- Express middleware integration
- Route mounting and management
- Request/response handling
- Error middleware setup

### Implementation Details

```javascript
class ExpressAdapter {
  constructor(adminCore) {
    this.adminCore = adminCore;
    this.router = express.Router();
    this.middleware = [];
    this.errorHandlers = [];
  }

  initialize() {
    // Setup middleware stack
    this.setupCORS();
    this.setupBodyParsing();
    this.setupAuthentication();
    this.setupRateLimit();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  setupCORS() {
    if (this.adminCore.config.api.cors) {
      this.router.use(cors({
        origin: this.adminCore.config.api.corsOrigin || true,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
        allowedHeaders: ['Content-Type', 'Authorization']
      }));
    }
  }

  setupBodyParsing() {
    this.router.use(express.json({ 
      limit: this.adminCore.config.api.maxBodySize || '10mb' 
    }));
    this.router.use(express.urlencoded({ 
      extended: true,
      limit: this.adminCore.config.api.maxBodySize || '10mb'
    }));
  }

  setupAuthentication() {
    if (this.adminCore.config.auth.enabled) {
      const authMiddleware = new AuthMiddleware(this.adminCore.config.auth);
      this.router.use(authMiddleware.authenticate.bind(authMiddleware));
    }
  }

  setupRateLimit() {
    if (this.adminCore.config.api.rateLimit) {
      const rateLimiter = new RateLimiter(this.adminCore.config.api.rateLimit);
      this.router.use(rateLimiter.middleware());
    }
  }

  getRouter() {
    return this.router;
  }
}
```

### Configuration Options

```javascript
{
  api: {
    // Basic configuration
    prefix: '/api',                    // API prefix
    version: 'v1',                     // API version
    maxBodySize: '10mb',               // Max request body size
    
    // CORS configuration
    cors: true,                        // Enable CORS
    corsOrigin: ['http://localhost:3000'], // Allowed origins
    
    // Rate limiting
    rateLimit: {
      windowMs: 15 * 60 * 1000,        // 15 minutes
      max: 100,                        // Max requests per window
      message: 'Too many requests',     // Error message
      standardHeaders: true,           // Return rate limit info in headers
      legacyHeaders: false             // Disable X-RateLimit-* headers
    },
    
    // Request handling
    timeout: 30000,                    // Request timeout (30s)
    keepAlive: true,                   // Keep connections alive
    compression: true,                 // Enable gzip compression
    
    // Security
    helmet: true,                      // Enable helmet security headers
    trustProxy: false                  // Trust proxy headers
  }
}
```

## 2. RouteBuilder (`src/api/RouteBuilder.js`)

### Purpose
Dynamically generates RESTful routes for registered models with customizable endpoints and middleware.

### Key Responsibilities
- Dynamic route generation
- RESTful endpoint creation
- Custom route registration
- Middleware application

### Implementation Details

```javascript
class RouteBuilder {
  constructor(adminCore) {
    this.adminCore = adminCore;
    this.routes = new Map();
    this.customRoutes = new Map();
  }

  buildRoutes() {
    const models = this.adminCore.modelRegistry.getModels();
    
    models.forEach(model => {
      this.buildModelRoutes(model);
    });
    
    this.buildCustomRoutes();
    this.buildSystemRoutes();
  }

  buildModelRoutes(model) {
    const modelName = model.name.toLowerCase();
    const pluralName = this.pluralize(modelName);
    
    // Standard CRUD routes
    const routes = [
      {
        method: 'GET',
        path: `/${pluralName}`,
        handler: 'list',
        middleware: ['auth', 'permission:read']
      },
      {
        method: 'GET',
        path: `/${pluralName}/:id`,
        handler: 'show',
        middleware: ['auth', 'permission:read']
      },
      {
        method: 'POST',
        path: `/${pluralName}`,
        handler: 'create',
        middleware: ['auth', 'permission:create', 'validate']
      },
      {
        method: 'PUT',
        path: `/${pluralName}/:id`,
        handler: 'update',
        middleware: ['auth', 'permission:update', 'validate']
      },
      {
        method: 'DELETE',
        path: `/${pluralName}/:id`,
        handler: 'delete',
        middleware: ['auth', 'permission:delete']
      },
      {
        method: 'POST',
        path: `/${pluralName}/bulk`,
        handler: 'bulkCreate',
        middleware: ['auth', 'permission:create', 'validate']
      },
      {
        method: 'PUT',
        path: `/${pluralName}/bulk`,
        handler: 'bulkUpdate',
        middleware: ['auth', 'permission:update', 'validate']
      },
      {
        method: 'DELETE',
        path: `/${pluralName}/bulk`,
        handler: 'bulkDelete',
        middleware: ['auth', 'permission:delete']
      }
    ];

    // Register routes
    routes.forEach(route => {
      this.registerRoute(model, route);
    });
  }

  registerRoute(model, route) {
    const controller = this.adminCore.serviceContainer.resolve('crudController');
    const middlewares = this.resolveMiddleware(route.middleware);
    
    this.adminCore.router[route.method.toLowerCase()](
      route.path,
      ...middlewares,
      async (req, res, next) => {
        try {
          const context = this.createContext(req, res, model);
          const result = await controller[route.handler](context);
          res.json(result);
        } catch (error) {
          next(error);
        }
      }
    );
  }
}
```

### Route Patterns

```javascript
// Standard CRUD routes for each model
GET    /api/users           // List users
GET    /api/users/:id       // Get user by ID
POST   /api/users           // Create user
PUT    /api/users/:id       // Update user
DELETE /api/users/:id       // Delete user

// Bulk operations
POST   /api/users/bulk      // Bulk create
PUT    /api/users/bulk      // Bulk update
DELETE /api/users/bulk      // Bulk delete

// Relationship routes
GET    /api/users/:id/posts // Get user's posts
POST   /api/users/:id/posts // Create post for user

// System routes
GET    /api/schema          // Get schema information
GET    /api/health          // Health check
GET    /api/stats           // System statistics
```

### Custom Route Registration

```javascript
// Register custom routes
admin.addRoute({
  method: 'POST',
  path: '/users/reset-password',
  handler: async (context) => {
    // Custom logic
    return { success: true };
  },
  middleware: ['auth', 'rateLimit:strict']
});

// Register model-specific routes
admin.addModelRoute('User', {
  method: 'GET',
  path: '/export',
  handler: 'exportUsers',
  middleware: ['auth', 'permission:export']
});
```

## 3. RequestParser (`src/api/RequestParser.js`)

### Purpose
Parses and validates incoming HTTP requests, extracting parameters, query strings, and body data.

### Key Responsibilities
- Query parameter parsing
- Request body validation
- File upload handling
- Parameter type conversion

### Implementation Details

```javascript
class RequestParser {
  constructor() {
    this.parsers = new Map();
    this.validators = new Map();
    this.setupDefaultParsers();
  }

  setupDefaultParsers() {
    // Query parameter parsers
    this.parsers.set('filter', this.parseFilters.bind(this));
    this.parsers.set('sort', this.parseSort.bind(this));
    this.parsers.set('include', this.parseIncludes.bind(this));
    this.parsers.set('fields', this.parseFields.bind(this));
    this.parsers.set('page', this.parsePagination.bind(this));
  }

  parse(req) {
    const parsed = {
      params: this.parseParams(req.params),
      query: this.parseQuery(req.query),
      body: this.parseBody(req.body),
      files: this.parseFiles(req.files),
      headers: this.parseHeaders(req.headers),
      user: req.user,
      session: req.session
    };

    return this.validate(parsed);
  }

  parseFilters(filterQuery) {
    // Parse filter[field]=value or filter[field][operator]=value
    const filters = {};
    
    Object.keys(filterQuery).forEach(key => {
      const value = filterQuery[key];
      
      if (typeof value === 'object') {
        // Handle operators: filter[age][gte]=18
        filters[key] = {};
        Object.keys(value).forEach(operator => {
          filters[key][this.mapOperator(operator)] = this.convertValue(value[operator]);
        });
      } else {
        // Handle simple filters: filter[status]=active
        filters[key] = this.convertValue(value);
      }
    });
    
    return filters;
  }

  parseSort(sortQuery) {
    // Parse sort=field1,-field2,field3
    if (typeof sortQuery === 'string') {
      return sortQuery.split(',').map(field => {
        if (field.startsWith('-')) {
          return [field.substring(1), 'DESC'];
        }
        return [field, 'ASC'];
      });
    }
    
    return [];
  }

  parseIncludes(includeQuery) {
    // Parse include=profile,posts.comments
    if (typeof includeQuery === 'string') {
      return includeQuery.split(',').map(include => {
        // Handle nested includes
        if (include.includes('.')) {
          return this.parseNestedInclude(include);
        }
        return include;
      });
    }
    
    return [];
  }

  parsePagination(pageQuery) {
    return {
      page: parseInt(pageQuery.number) || 1,
      limit: parseInt(pageQuery.size) || 20,
      offset: ((parseInt(pageQuery.number) || 1) - 1) * (parseInt(pageQuery.size) || 20)
    };
  }

  mapOperator(operator) {
    const operatorMap = {
      'eq': Op.eq,
      'ne': Op.ne,
      'gt': Op.gt,
      'gte': Op.gte,
      'lt': Op.lt,
      'lte': Op.lte,
      'like': Op.like,
      'ilike': Op.iLike,
      'in': Op.in,
      'nin': Op.notIn,
      'between': Op.between,
      'null': Op.is,
      'notnull': Op.not
    };
    
    return operatorMap[operator] || Op.eq;
  }

  convertValue(value) {
    // Convert string values to appropriate types
    if (value === 'null') return null;
    if (value === 'true') return true;
    if (value === 'false') return false;
    if (/^\d+$/.test(value)) return parseInt(value);
    if (/^\d+\.\d+$/.test(value)) return parseFloat(value);
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) return new Date(value);
    
    return value;
  }
}
```

### Query Parameter Examples

```javascript
// Filtering
GET /api/users?filter[status]=active&filter[age][gte]=18
// Result: { status: 'active', age: { [Op.gte]: 18 } }

// Sorting
GET /api/users?sort=name,-createdAt
// Result: [['name', 'ASC'], ['createdAt', 'DESC']]

// Including relationships
GET /api/users?include=profile,posts.comments
// Result: ['profile', { model: 'posts', include: ['comments'] }]

// Field selection
GET /api/users?fields=id,name,email
// Result: ['id', 'name', 'email']

// Pagination
GET /api/users?page[number]=2&page[size]=10
// Result: { page: 2, limit: 10, offset: 10 }

// Search
GET /api/users?search=john&searchFields=name,email
// Result: { search: 'john', fields: ['name', 'email'] }
```

## 4. ResponseFormatter (`src/api/ResponseFormatter.js`)

### Purpose
Standardizes API responses with consistent structure, error handling, and metadata inclusion.

### Key Responsibilities
- Response structure standardization
- Error response formatting
- Metadata inclusion
- Content negotiation

### Implementation Details

```javascript
class ResponseFormatter {
  constructor(config = {}) {
    this.config = {
      includeMetadata: config.includeMetadata !== false,
      includeTimestamp: config.includeTimestamp !== false,
      includeRequestId: config.includeRequestId !== false,
      errorDetails: config.errorDetails !== false
    };
  }

  success(data, metadata = {}) {
    const response = {
      success: true,
      data: this.formatData(data),
      metadata: this.formatMetadata(metadata)
    };

    if (this.config.includeTimestamp) {
      response.timestamp = new Date().toISOString();
    }

    return response;
  }

  error(error, context = {}) {
    const response = {
      success: false,
      error: {
        code: error.code || 'UNKNOWN_ERROR',
        message: error.message || 'An error occurred',
        type: error.constructor.name
      }
    };

    if (this.config.errorDetails && error.details) {
      response.error.details = error.details;
    }

    if (this.config.includeRequestId && context.requestId) {
      response.requestId = context.requestId;
    }

    if (this.config.includeTimestamp) {
      response.timestamp = new Date().toISOString();
    }

    return response;
  }

  list(items, pagination = {}, metadata = {}) {
    return this.success(items, {
      pagination: {
        page: pagination.page || 1,
        limit: pagination.limit || 20,
        total: pagination.total || items.length,
        pages: Math.ceil((pagination.total || items.length) / (pagination.limit || 20))
      },
      ...metadata
    });
  }

  formatData(data) {
    if (Array.isArray(data)) {
      return data.map(item => this.formatItem(item));
    }
    
    return this.formatItem(data);
  }

  formatItem(item) {
    if (item && typeof item.toJSON === 'function') {
      // Sequelize model instance
      return item.toJSON();
    }
    
    if (item && typeof item === 'object') {
      // Plain object
      return { ...item };
    }
    
    return item;
  }

  formatMetadata(metadata) {
    const formatted = { ...metadata };
    
    if (this.config.includeTimestamp) {
      formatted.timestamp = new Date().toISOString();
    }
    
    return formatted;
  }
}
```

### Response Formats

#### Success Response
```javascript
{
  "success": true,
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com"
  },
  "metadata": {
    "timestamp": "2024-01-01T00:00:00Z",
    "requestId": "req-123"
  }
}
```

#### List Response
```javascript
{
  "success": true,
  "data": [
    { "id": 1, "name": "John" },
    { "id": 2, "name": "Jane" }
  ],
  "metadata": {
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 2,
      "pages": 1
    },
    "timestamp": "2024-01-01T00:00:00Z"
  }
}
```

#### Error Response
```javascript
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "type": "ValidationError",
    "details": {
      "field": "email",
      "value": "invalid-email",
      "rule": "format"
    }
  },
  "requestId": "req-123",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

## 5. Routes (`src/api/routes.js`)

### Purpose
Defines and organizes all API routes with their handlers and middleware.

### Implementation Details

```javascript
const routes = {
  // System routes
  system: [
    {
      method: 'GET',
      path: '/health',
      handler: 'healthCheck',
      middleware: []
    },
    {
      method: 'GET',
      path: '/schema',
      handler: 'getSchema',
      middleware: ['auth']
    },
    {
      method: 'GET',
      path: '/stats',
      handler: 'getStats',
      middleware: ['auth', 'permission:admin']
    }
  ],

  // Authentication routes
  auth: [
    {
      method: 'POST',
      path: '/auth/login',
      handler: 'login',
      middleware: ['rateLimit:auth']
    },
    {
      method: 'POST',
      path: '/auth/logout',
      handler: 'logout',
      middleware: ['auth']
    },
    {
      method: 'POST',
      path: '/auth/refresh',
      handler: 'refresh',
      middleware: ['auth']
    }
  ],

  // File upload routes
  upload: [
    {
      method: 'POST',
      path: '/upload',
      handler: 'uploadFile',
      middleware: ['auth', 'upload:single']
    },
    {
      method: 'POST',
      path: '/upload/multiple',
      handler: 'uploadFiles',
      middleware: ['auth', 'upload:multiple']
    }
  ]
};
```

## Middleware System

### Built-in Middleware

```javascript
// Authentication middleware
'auth': AuthMiddleware,

// Permission checking
'permission:read': PermissionMiddleware('read'),
'permission:create': PermissionMiddleware('create'),
'permission:update': PermissionMiddleware('update'),
'permission:delete': PermissionMiddleware('delete'),

// Rate limiting
'rateLimit': RateLimitMiddleware(),
'rateLimit:strict': RateLimitMiddleware({ max: 10 }),
'rateLimit:auth': RateLimitMiddleware({ max: 5 }),

// Validation
'validate': ValidationMiddleware,
'validate:strict': ValidationMiddleware({ strict: true }),

// File upload
'upload:single': UploadMiddleware.single('file'),
'upload:multiple': UploadMiddleware.array('files', 10),

// Caching
'cache': CacheMiddleware(),
'cache:5m': CacheMiddleware({ ttl: 300 }),

// Logging
'log': LoggingMiddleware,
'audit': AuditMiddleware
```

### Custom Middleware Registration

```javascript
// Register custom middleware
admin.addMiddleware('customAuth', (req, res, next) => {
  // Custom authentication logic
  next();
});

// Use in routes
admin.addRoute({
  method: 'GET',
  path: '/custom',
  handler: customHandler,
  middleware: ['customAuth', 'permission:read']
});
```

## Error Handling

### Error Types

```javascript
// API-specific errors
class APIError extends FrameworkError {
  constructor(message, statusCode = 500, code = 'API_ERROR') {
    super(message, code);
    this.statusCode = statusCode;
  }
}

class ValidationError extends APIError {
  constructor(details) {
    super('Validation failed', 400, 'VALIDATION_ERROR');
    this.details = details;
  }
}

class AuthenticationError extends APIError {
  constructor() {
    super('Authentication required', 401, 'AUTH_REQUIRED');
  }
}

class AuthorizationError extends APIError {
  constructor() {
    super('Insufficient permissions', 403, 'INSUFFICIENT_PERMISSIONS');
  }
}

class NotFoundError extends APIError {
  constructor(resource) {
    super(`${resource} not found`, 404, 'NOT_FOUND');
    this.resource = resource;
  }
}
```

### Error Middleware

```javascript
function errorHandler(error, req, res, next) {
  const formatter = new ResponseFormatter();
  
  // Log error
  logger.error('API Error', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    user: req.user?.id
  });

  // Format error response
  const response = formatter.error(error, {
    requestId: req.requestId,
    url: req.url,
    method: req.method
  });

  // Send response
  res.status(error.statusCode || 500).json(response);
}
```

## Performance Optimization

### 1. Response Caching
```javascript
// Cache responses for GET requests
app.use('/api', cache('5 minutes'));

// Model-specific caching
admin.addModelRoute('User', {
  method: 'GET',
  path: '/stats',
  handler: 'getUserStats',
  middleware: ['auth', 'cache:1h']
});
```

### 2. Query Optimization
```javascript
// Automatic query optimization
const optimizedQuery = queryOptimizer.optimize(query, {
  includeCount: false,    // Skip COUNT queries when not needed
  selectFields: ['id', 'name'], // Select only needed fields
  maxIncludes: 3         // Limit relationship depth
});
```

### 3. Compression
```javascript
// Enable response compression
app.use(compression({
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  }
}));
```

This comprehensive API layer documentation provides the foundation for understanding, debugging, and extending the API functionality of NodeForge Admin.