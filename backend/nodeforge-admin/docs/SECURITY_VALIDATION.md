# NodeForge Admin - Security & Validation Documentation

## Overview

NodeForge Admin implements comprehensive security and validation systems to protect against common vulnerabilities and ensure data integrity. This includes authentication, authorization, input validation, and audit logging.

## Security Architecture

```
Request → Authentication → Authorization → Validation → 
Business Logic → Audit Logging → Response
```

## 1. Authentication System

### AuthController (`src/auth/AuthController.js`)

#### Purpose
Manages user authentication using JWT tokens with support for login, logout, and token refresh.

#### Key Responsibilities
- User login/logout
- JWT token generation and validation
- Session management
- Password hashing and verification

#### Implementation Details

```javascript
class AuthController {
  constructor(config) {
    this.config = {
      secret: config.secret,
      expiresIn: config.expiresIn || '24h',
      refreshExpiresIn: config.refreshExpiresIn || '7d',
      userModel: config.userModel,
      passwordField: config.passwordField || 'password',
      usernameField: config.usernameField || 'email',
      ...config
    };
    
    this.userModel = this.resolveUserModel();
    this.tokenBlacklist = new Set();
  }

  async login(credentials) {
    const { username, password } = credentials;
    
    try {
      // Find user
      const user = await this.userModel.findOne({
        where: { [this.config.usernameField]: username }
      });
      
      if (!user) {
        throw new AuthenticationError('Invalid credentials');
      }
      
      // Verify password
      const isValidPassword = await this.verifyPassword(password, user[this.config.passwordField]);
      if (!isValidPassword) {
        throw new AuthenticationError('Invalid credentials');
      }
      
      // Check if user is active
      if (user.status && user.status !== 'active') {
        throw new AuthenticationError('Account is not active');
      }
      
      // Generate tokens
      const accessToken = this.generateAccessToken(user);
      const refreshToken = this.generateRefreshToken(user);
      
      // Update last login
      await user.update({ lastLoginAt: new Date() });
      
      // Log successful login
      await this.logAuthEvent('login', user, { success: true });
      
      return {
        user: this.sanitizeUser(user),
        accessToken,
        refreshToken,
        expiresIn: this.config.expiresIn
      };
      
    } catch (error) {
      // Log failed login attempt
      await this.logAuthEvent('login', { username }, { 
        success: false, 
        error: error.message 
      });
      
      throw error;
    }
  }

  async logout(token) {
    try {
      // Decode token to get user info
      const decoded = jwt.verify(token, this.config.secret);
      
      // Add token to blacklist
      this.tokenBlacklist.add(token);
      
      // Log logout
      await this.logAuthEvent('logout', { id: decoded.userId }, { success: true });
      
      return { success: true };
      
    } catch (error) {
      throw new AuthenticationError('Invalid token');
    }
  }

  async refreshToken(refreshToken) {
    try {
      // Verify refresh token
      const decoded = jwt.verify(refreshToken, this.config.secret);
      
      if (decoded.type !== 'refresh') {
        throw new AuthenticationError('Invalid refresh token');
      }
      
      // Find user
      const user = await this.userModel.findByPk(decoded.userId);
      if (!user) {
        throw new AuthenticationError('User not found');
      }
      
      // Generate new access token
      const accessToken = this.generateAccessToken(user);
      
      return {
        accessToken,
        expiresIn: this.config.expiresIn
      };
      
    } catch (error) {
      throw new AuthenticationError('Invalid refresh token');
    }
  }

  generateAccessToken(user) {
    const payload = {
      userId: user.id,
      email: user.email,
      roles: user.roles || [],
      type: 'access'
    };
    
    return jwt.sign(payload, this.config.secret, {
      expiresIn: this.config.expiresIn,
      issuer: 'nodeforge-admin',
      audience: 'nodeforge-admin-client'
    });
  }

  generateRefreshToken(user) {
    const payload = {
      userId: user.id,
      type: 'refresh'
    };
    
    return jwt.sign(payload, this.config.secret, {
      expiresIn: this.config.refreshExpiresIn,
      issuer: 'nodeforge-admin',
      audience: 'nodeforge-admin-client'
    });
  }

  async verifyPassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  async hashPassword(password) {
    const saltRounds = this.config.saltRounds || 12;
    return await bcrypt.hash(password, saltRounds);
  }

  sanitizeUser(user) {
    const sanitized = user.toJSON();
    delete sanitized[this.config.passwordField];
    delete sanitized.resetToken;
    delete sanitized.resetTokenExpiry;
    return sanitized;
  }
}
```

#### Configuration Options

```javascript
{
  auth: {
    // JWT Configuration
    secret: 'your-jwt-secret',           // Required: JWT signing secret
    expiresIn: '24h',                    // Access token expiry
    refreshExpiresIn: '7d',              // Refresh token expiry
    
    // User Model Configuration
    userModel: 'User',                   // User model name
    usernameField: 'email',              // Username field (email/username)
    passwordField: 'password',           // Password field name
    
    // Password Security
    saltRounds: 12,                      // bcrypt salt rounds
    minPasswordLength: 8,                // Minimum password length
    requireSpecialChars: true,           // Require special characters
    
    // Session Configuration
    sessionTimeout: 3600,                // Session timeout (seconds)
    maxSessions: 5,                      // Max concurrent sessions
    
    // Security Options
    enableBruteForceProtection: true,    // Enable brute force protection
    maxLoginAttempts: 5,                 // Max failed login attempts
    lockoutDuration: 900,                // Lockout duration (seconds)
    
    // Two-Factor Authentication
    enable2FA: false,                    // Enable 2FA
    totpSecret: 'totp-secret',           // TOTP secret for 2FA
    
    // OAuth Configuration
    oauth: {
      google: {
        clientId: 'google-client-id',
        clientSecret: 'google-client-secret'
      }
    }
  }
}
```

### AuthMiddleware (`src/auth/AuthMiddleware.js`)

#### Purpose
Express middleware that validates JWT tokens and establishes user context for requests.

#### Implementation Details

```javascript
class AuthMiddleware {
  constructor(config) {
    this.config = config;
    this.authController = new AuthController(config);
  }

  authenticate() {
    return async (req, res, next) => {
      try {
        // Extract token from header
        const token = this.extractToken(req);
        
        if (!token) {
          throw new AuthenticationError('No token provided');
        }
        
        // Check if token is blacklisted
        if (this.authController.tokenBlacklist.has(token)) {
          throw new AuthenticationError('Token has been revoked');
        }
        
        // Verify token
        const decoded = jwt.verify(token, this.config.secret);
        
        if (decoded.type !== 'access') {
          throw new AuthenticationError('Invalid token type');
        }
        
        // Load user
        const user = await this.authController.userModel.findByPk(decoded.userId);
        if (!user) {
          throw new AuthenticationError('User not found');
        }
        
        // Check if user is still active
        if (user.status && user.status !== 'active') {
          throw new AuthenticationError('User account is not active');
        }
        
        // Set user context
        req.user = user;
        req.token = token;
        req.tokenPayload = decoded;
        
        next();
        
      } catch (error) {
        if (error.name === 'TokenExpiredError') {
          return res.status(401).json({
            success: false,
            error: {
              code: 'TOKEN_EXPIRED',
              message: 'Token has expired'
            }
          });
        }
        
        if (error.name === 'JsonWebTokenError') {
          return res.status(401).json({
            success: false,
            error: {
              code: 'INVALID_TOKEN',
              message: 'Invalid token'
            }
          });
        }
        
        return res.status(401).json({
          success: false,
          error: {
            code: error.code || 'AUTH_ERROR',
            message: error.message
          }
        });
      }
    };
  }

  extractToken(req) {
    // Check Authorization header
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }
    
    // Check query parameter
    if (req.query.token) {
      return req.query.token;
    }
    
    // Check cookie
    if (req.cookies && req.cookies.token) {
      return req.cookies.token;
    }
    
    return null;
  }
}
```

## 2. Authorization System

### PermissionEngine (`src/permissions/PermissionEngine.js`)

#### Purpose
Implements role-based access control (RBAC) with fine-grained permissions for models and operations.

#### Key Responsibilities
- Permission checking
- Role management
- Resource-based permissions
- Dynamic permission evaluation

#### Implementation Details

```javascript
class PermissionEngine {
  constructor(config = {}) {
    this.config = {
      defaultRole: config.defaultRole || 'user',
      adminRole: config.adminRole || 'admin',
      superAdminRole: config.superAdminRole || 'superadmin',
      enableResourcePermissions: config.enableResourcePermissions !== false,
      enableFieldPermissions: config.enableFieldPermissions !== false,
      ...config
    };
    
    this.permissions = new Map();
    this.roles = new Map();
    this.setupDefaultRoles();
  }

  setupDefaultRoles() {
    // Super Admin - full access
    this.roles.set('superadmin', {
      name: 'Super Admin',
      permissions: ['*'],
      priority: 100
    });
    
    // Admin - most access
    this.roles.set('admin', {
      name: 'Administrator',
      permissions: [
        'users:*',
        'roles:*',
        'settings:*',
        '*:read',
        '*:create',
        '*:update'
      ],
      priority: 90
    });
    
    // User - basic access
    this.roles.set('user', {
      name: 'User',
      permissions: [
        'profile:read',
        'profile:update'
      ],
      priority: 10
    });
  }

  async checkPermission(user, resource, action, context = {}) {
    try {
      // Super admin bypass
      if (this.isSuperAdmin(user)) {
        return true;
      }
      
      // Get user roles
      const userRoles = await this.getUserRoles(user);
      
      // Check each role's permissions
      for (const role of userRoles) {
        const hasPermission = await this.checkRolePermission(
          role, 
          resource, 
          action, 
          context
        );
        
        if (hasPermission) {
          return true;
        }
      }
      
      // Check resource-specific permissions
      if (this.config.enableResourcePermissions) {
        const hasResourcePermission = await this.checkResourcePermission(
          user, 
          resource, 
          action, 
          context
        );
        
        if (hasResourcePermission) {
          return true;
        }
      }
      
      return false;
      
    } catch (error) {
      logger.error('Permission check failed', {
        user: user.id,
        resource,
        action,
        error: error.message
      });
      
      return false;
    }
  }

  async checkRolePermission(role, resource, action, context) {
    const roleConfig = this.roles.get(role);
    if (!roleConfig) {
      return false;
    }
    
    const permissions = roleConfig.permissions;
    
    // Check for wildcard permissions
    if (permissions.includes('*')) {
      return true;
    }
    
    // Check for resource wildcard
    if (permissions.includes(`${resource}:*`)) {
      return true;
    }
    
    // Check for action wildcard
    if (permissions.includes(`*:${action}`)) {
      return true;
    }
    
    // Check for exact permission
    if (permissions.includes(`${resource}:${action}`)) {
      return true;
    }
    
    // Check for conditional permissions
    return await this.checkConditionalPermissions(
      role, 
      resource, 
      action, 
      context
    );
  }

  async checkConditionalPermissions(role, resource, action, context) {
    const conditionalPermissions = this.permissions.get(`${role}:${resource}:${action}`);
    
    if (!conditionalPermissions) {
      return false;
    }
    
    // Evaluate conditions
    for (const condition of conditionalPermissions) {
      const result = await this.evaluateCondition(condition, context);
      if (result) {
        return true;
      }
    }
    
    return false;
  }

  async evaluateCondition(condition, context) {
    switch (condition.type) {
      case 'owner':
        return context.record && context.record.userId === context.user.id;
        
      case 'department':
        return context.user.department === condition.value;
        
      case 'time':
        const now = new Date();
        const startTime = new Date(condition.startTime);
        const endTime = new Date(condition.endTime);
        return now >= startTime && now <= endTime;
        
      case 'custom':
        return await condition.evaluator(context);
        
      default:
        return false;
    }
  }

  async getUserRoles(user) {
    if (user.roles && Array.isArray(user.roles)) {
      return user.roles;
    }
    
    if (user.role) {
      return [user.role];
    }
    
    return [this.config.defaultRole];
  }

  isSuperAdmin(user) {
    const roles = user.roles || [user.role];
    return roles.includes(this.config.superAdminRole);
  }

  addPermission(role, resource, action, conditions = []) {
    const key = `${role}:${resource}:${action}`;
    this.permissions.set(key, conditions);
  }

  removePermission(role, resource, action) {
    const key = `${role}:${resource}:${action}`;
    this.permissions.delete(key);
  }
}
```

#### Permission Examples

```javascript
// Basic permission check
const canRead = await permissionEngine.checkPermission(
  user, 
  'User', 
  'read'
);

// Permission with context
const canUpdate = await permissionEngine.checkPermission(
  user, 
  'Post', 
  'update', 
  { record: post }
);

// Field-level permission
const canViewEmail = await permissionEngine.checkFieldPermission(
  user, 
  'User', 
  'email', 
  'read'
);
```

## 3. Validation System

### DataNormalizer (`src/validation/DataNormalizer.js`)

#### Purpose
Validates and normalizes input data according to model schemas and custom validation rules.

#### Key Responsibilities
- Input data validation
- Type conversion and normalization
- Custom validation rules
- Error aggregation and reporting

#### Implementation Details

```javascript
class DataNormalizer {
  constructor() {
    this.validators = new Map();
    this.normalizers = new Map();
    this.setupDefaultValidators();
    this.setupDefaultNormalizers();
  }

  setupDefaultValidators() {
    // String validators
    this.validators.set('string', {
      validate: (value, options = {}) => {
        if (typeof value !== 'string') {
          return 'Must be a string';
        }
        
        if (options.minLength && value.length < options.minLength) {
          return `Must be at least ${options.minLength} characters`;
        }
        
        if (options.maxLength && value.length > options.maxLength) {
          return `Must be no more than ${options.maxLength} characters`;
        }
        
        if (options.pattern && !options.pattern.test(value)) {
          return 'Invalid format';
        }
        
        return null;
      }
    });
    
    // Email validator
    this.validators.set('email', {
      validate: (value) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) {
          return 'Invalid email format';
        }
        return null;
      }
    });
    
    // Number validators
    this.validators.set('number', {
      validate: (value, options = {}) => {
        const num = Number(value);
        if (isNaN(num)) {
          return 'Must be a number';
        }
        
        if (options.min !== undefined && num < options.min) {
          return `Must be at least ${options.min}`;
        }
        
        if (options.max !== undefined && num > options.max) {
          return `Must be no more than ${options.max}`;
        }
        
        if (options.integer && !Number.isInteger(num)) {
          return 'Must be an integer';
        }
        
        return null;
      }
    });
    
    // Date validator
    this.validators.set('date', {
      validate: (value, options = {}) => {
        const date = new Date(value);
        if (isNaN(date.getTime())) {
          return 'Invalid date';
        }
        
        if (options.minDate && date < new Date(options.minDate)) {
          return `Date must be after ${options.minDate}`;
        }
        
        if (options.maxDate && date > new Date(options.maxDate)) {
          return `Date must be before ${options.maxDate}`;
        }
        
        return null;
      }
    });
    
    // Boolean validator
    this.validators.set('boolean', {
      validate: (value) => {
        if (typeof value !== 'boolean') {
          return 'Must be true or false';
        }
        return null;
      }
    });
  }

  setupDefaultNormalizers() {
    // String normalizer
    this.normalizers.set('string', {
      normalize: (value, options = {}) => {
        if (value === null || value === undefined) {
          return value;
        }
        
        let normalized = String(value);
        
        if (options.trim) {
          normalized = normalized.trim();
        }
        
        if (options.lowercase) {
          normalized = normalized.toLowerCase();
        }
        
        if (options.uppercase) {
          normalized = normalized.toUpperCase();
        }
        
        return normalized;
      }
    });
    
    // Number normalizer
    this.normalizers.set('number', {
      normalize: (value, options = {}) => {
        if (value === null || value === undefined || value === '') {
          return value;
        }
        
        const num = Number(value);
        if (isNaN(num)) {
          return value; // Let validator handle the error
        }
        
        if (options.integer) {
          return Math.floor(num);
        }
        
        if (options.precision) {
          return Number(num.toFixed(options.precision));
        }
        
        return num;
      }
    });
    
    // Date normalizer
    this.normalizers.set('date', {
      normalize: (value) => {
        if (value === null || value === undefined || value === '') {
          return value;
        }
        
        const date = new Date(value);
        if (isNaN(date.getTime())) {
          return value; // Let validator handle the error
        }
        
        return date;
      }
    });
    
    // Boolean normalizer
    this.normalizers.set('boolean', {
      normalize: (value) => {
        if (value === null || value === undefined) {
          return value;
        }
        
        if (typeof value === 'boolean') {
          return value;
        }
        
        if (typeof value === 'string') {
          const lower = value.toLowerCase();
          if (lower === 'true' || lower === '1' || lower === 'yes') {
            return true;
          }
          if (lower === 'false' || lower === '0' || lower === 'no') {
            return false;
          }
        }
        
        if (typeof value === 'number') {
          return value !== 0;
        }
        
        return Boolean(value);
      }
    });
  }

  async validate(data, schema, options = {}) {
    const errors = {};
    const normalized = {};
    
    // Process each field in the schema
    for (const [fieldName, fieldSchema] of Object.entries(schema)) {
      const value = data[fieldName];
      
      try {
        // Check if field is required
        if (fieldSchema.required && (value === null || value === undefined || value === '')) {
          errors[fieldName] = 'This field is required';
          continue;
        }
        
        // Skip validation if value is null/undefined and not required
        if (value === null || value === undefined) {
          normalized[fieldName] = value;
          continue;
        }
        
        // Normalize value
        const normalizedValue = await this.normalizeValue(
          value, 
          fieldSchema.type, 
          fieldSchema.normalize || {}
        );
        
        // Validate normalized value
        const validationError = await this.validateValue(
          normalizedValue, 
          fieldSchema.type, 
          fieldSchema.validate || {}
        );
        
        if (validationError) {
          errors[fieldName] = validationError;
        } else {
          normalized[fieldName] = normalizedValue;
        }
        
      } catch (error) {
        errors[fieldName] = `Validation error: ${error.message}`;
      }
    }
    
    // Run custom validators
    if (options.customValidators) {
      for (const validator of options.customValidators) {
        const customErrors = await validator(normalized, data);
        Object.assign(errors, customErrors);
      }
    }
    
    return {
      isValid: Object.keys(errors).length === 0,
      errors,
      data: normalized
    };
  }

  async normalizeValue(value, type, options) {
    const normalizer = this.normalizers.get(type);
    if (normalizer) {
      return normalizer.normalize(value, options);
    }
    
    return value;
  }

  async validateValue(value, type, options) {
    const validator = this.validators.get(type);
    if (validator) {
      return validator.validate(value, options);
    }
    
    return null;
  }

  addValidator(type, validator) {
    this.validators.set(type, validator);
  }

  addNormalizer(type, normalizer) {
    this.normalizers.set(type, normalizer);
  }
}
```

#### Validation Schema Examples

```javascript
// User validation schema
const userSchema = {
  name: {
    type: 'string',
    required: true,
    validate: {
      minLength: 2,
      maxLength: 50
    },
    normalize: {
      trim: true
    }
  },
  email: {
    type: 'email',
    required: true,
    normalize: {
      lowercase: true,
      trim: true
    }
  },
  age: {
    type: 'number',
    validate: {
      min: 0,
      max: 120,
      integer: true
    }
  },
  birthDate: {
    type: 'date',
    validate: {
      maxDate: new Date()
    }
  },
  isActive: {
    type: 'boolean',
    required: false
  }
};

// Validate user data
const result = await normalizer.validate(userData, userSchema);
if (!result.isValid) {
  throw new ValidationError(result.errors);
}
```

## 4. Audit Logging System

### AuditLogger (`src/audit/AuditLogger.js`)

#### Purpose
Tracks all system operations for compliance, security monitoring, and debugging purposes.

#### Implementation Details

```javascript
class AuditLogger {
  constructor(config = {}) {
    this.config = {
      enabled: config.enabled !== false,
      model: config.model || 'AuditLog',
      excludeFields: config.excludeFields || ['password', 'token'],
      includeRequestData: config.includeRequestData !== false,
      includeResponseData: config.includeResponseData || false,
      maxDataSize: config.maxDataSize || 10000,
      ...config
    };
    
    this.auditModel = null;
    this.queue = [];
    this.processing = false;
  }

  async initialize(sequelize) {
    if (!this.config.enabled) {
      return;
    }
    
    // Get or create audit model
    this.auditModel = sequelize.models[this.config.model];
    if (!this.auditModel) {
      this.auditModel = this.createAuditModel(sequelize);
    }
    
    // Start processing queue
    this.startQueueProcessor();
  }

  async log(operation, context) {
    if (!this.config.enabled) {
      return;
    }
    
    const auditEntry = {
      id: this.generateId(),
      timestamp: new Date(),
      operation: operation,
      userId: context.user?.id || null,
      userEmail: context.user?.email || null,
      model: context.model || null,
      recordId: context.recordId || null,
      changes: this.sanitizeData(context.changes || {}),
      originalData: this.sanitizeData(context.originalData || {}),
      requestData: this.config.includeRequestData ? 
        this.sanitizeRequestData(context.request) : null,
      responseData: this.config.includeResponseData ? 
        this.sanitizeData(context.response) : null,
      ipAddress: context.request?.ip || null,
      userAgent: context.request?.get('User-Agent') || null,
      sessionId: context.sessionId || null,
      success: context.success !== false,
      error: context.error || null,
      duration: context.duration || null,
      metadata: context.metadata || {}
    };
    
    // Add to queue for async processing
    this.queue.push(auditEntry);
    
    // Emit event for real-time monitoring
    this.emit('audit:logged', auditEntry);
  }

  sanitizeData(data) {
    if (!data || typeof data !== 'object') {
      return data;
    }
    
    const sanitized = { ...data };
    
    // Remove sensitive fields
    this.config.excludeFields.forEach(field => {
      delete sanitized[field];
    });
    
    // Limit data size
    const dataString = JSON.stringify(sanitized);
    if (dataString.length > this.config.maxDataSize) {
      return {
        _truncated: true,
        _originalSize: dataString.length,
        data: JSON.parse(dataString.substring(0, this.config.maxDataSize))
      };
    }
    
    return sanitized;
  }

  sanitizeRequestData(request) {
    if (!request) {
      return null;
    }
    
    return {
      method: request.method,
      url: request.url,
      query: request.query,
      body: this.sanitizeData(request.body),
      headers: this.sanitizeHeaders(request.headers)
    };
  }

  sanitizeHeaders(headers) {
    const sanitized = { ...headers };
    
    // Remove sensitive headers
    delete sanitized.authorization;
    delete sanitized.cookie;
    delete sanitized['x-api-key'];
    
    return sanitized;
  }

  async startQueueProcessor() {
    if (this.processing) {
      return;
    }
    
    this.processing = true;
    
    while (this.processing) {
      if (this.queue.length > 0) {
        const batch = this.queue.splice(0, 100); // Process in batches
        
        try {
          await this.processBatch(batch);
        } catch (error) {
          logger.error('Audit log batch processing failed', error);
          
          // Re-queue failed entries
          this.queue.unshift(...batch);
        }
      }
      
      // Wait before next processing cycle
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  async processBatch(entries) {
    if (!this.auditModel) {
      return;
    }
    
    await this.auditModel.bulkCreate(entries, {
      validate: false, // Skip validation for performance
      ignoreDuplicates: true
    });
  }

  generateId() {
    return `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
```

## Security Best Practices

### 1. Input Sanitization
```javascript
// Sanitize all user inputs
const sanitized = validator.escape(userInput);
const cleaned = DOMPurify.sanitize(htmlContent);
```

### 2. SQL Injection Prevention
```javascript
// Always use parameterized queries
const users = await User.findAll({
  where: {
    email: userEmail // Sequelize handles parameterization
  }
});
```

### 3. XSS Prevention
```javascript
// Escape output data
const safeOutput = escapeHtml(userContent);
```

### 4. CSRF Protection
```javascript
// Use CSRF tokens
app.use(csrf({
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production'
  }
}));
```

### 5. Rate Limiting
```javascript
// Implement rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
```

This comprehensive security and validation documentation provides the foundation for understanding, implementing, and maintaining secure NodeForge Admin applications.