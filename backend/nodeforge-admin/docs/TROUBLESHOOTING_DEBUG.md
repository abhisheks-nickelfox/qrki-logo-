# NodeForge Admin - Troubleshooting & Debugging Guide

## Overview

This guide provides comprehensive troubleshooting steps, debugging techniques, and solutions for common issues encountered when developing with NodeForge Admin.

## Common Issues and Solutions

### 1. Database Connection Issues

#### Problem: "Unable to connect to database"

**Symptoms:**
- Error during admin initialization
- Database connection timeout
- Authentication failed errors

**Solutions:**

```javascript
// Check database configuration
const sequelize = new Sequelize(database, username, password, {
  host: 'localhost',
  dialect: 'postgres',
  logging: console.log, // Enable logging to see SQL queries
  
  // Add connection retry logic
  retry: {
    max: 3,
    timeout: 5000
  },
  
  // Increase connection timeout
  dialectOptions: {
    connectTimeout: 60000,
    acquireTimeout: 60000,
    timeout: 60000
  }
});

// Test connection explicitly
try {
  await sequelize.authenticate();
  console.log('Database connection established successfully');
} catch (error) {
  console.error('Unable to connect to database:', error);
  
  // Check specific error types
  if (error.name === 'ConnectionError') {
    console.error('Connection failed - check host and port');
  } else if (error.name === 'AccessDeniedError') {
    console.error('Authentication failed - check username/password');
  } else if (error.name === 'HostNotFoundError') {
    console.error('Host not found - check database host');
  }
}
```

**Debugging Steps:**
1. Verify database server is running
2. Check connection parameters (host, port, database name)
3. Verify user credentials and permissions
4. Test connection with database client
5. Check firewall and network connectivity

#### Problem: "Model sync failed"

**Symptoms:**
- Tables not created automatically
- Column mismatch errors
- Foreign key constraint errors

**Solutions:**

```javascript
// Force sync in development (WARNING: drops tables)
const admin = new AdminCore({
  database: {
    sequelize: sequelize,
    models: [User, Product, Order],
    sync: true,
    force: process.env.NODE_ENV === 'development', // Only in dev
    alter: true // Alter existing tables
  }
});

// Manual sync with error handling
try {
  await sequelize.sync({ 
    force: false, 
    alter: true,
    logging: console.log 
  });
  console.log('Database synchronized successfully');
} catch (error) {
  console.error('Database sync failed:', error);
  
  // Handle specific sync errors
  if (error.name === 'SequelizeForeignKeyConstraintError') {
    console.error('Foreign key constraint error - check relationships');
  } else if (error.name === 'SequelizeUniqueConstraintError') {
    console.error('Unique constraint error - check unique fields');
  }
}
```

### 2. Authentication Issues

#### Problem: "JWT token invalid or expired"

**Symptoms:**
- 401 Unauthorized errors
- Token validation failures
- Automatic logouts

**Solutions:**

```javascript
// Debug JWT configuration
const authConfig = {
  secret: process.env.JWT_SECRET,
  expiresIn: '24h',
  
  // Add debug logging
  debug: process.env.NODE_ENV === 'development'
};

// Verify JWT secret
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.warn('JWT secret is too short or missing');
}

// Debug token validation
const jwt = require('jsonwebtoken');

function debugToken(token) {
  try {
    const decoded = jwt.decode(token, { complete: true });
    console.log('Token header:', decoded.header);
    console.log('Token payload:', decoded.payload);
    console.log('Token expires:', new Date(decoded.payload.exp * 1000));
    
    // Verify token
    const verified = jwt.verify(token, process.env.JWT_SECRET);
    console.log('Token is valid:', verified);
    
  } catch (error) {
    console.error('Token validation failed:', error.message);
    
    if (error.name === 'TokenExpiredError') {
      console.error('Token has expired');
    } else if (error.name === 'JsonWebTokenError') {
      console.error('Token is malformed');
    } else if (error.name === 'NotBeforeError') {
      console.error('Token not active yet');
    }
  }
}
```

#### Problem: "Permission denied"

**Symptoms:**
- 403 Forbidden errors
- Access denied to resources
- Role-based access not working

**Solutions:**

```javascript
// Debug permission system
const permissionEngine = admin.permissionEngine;

async function debugPermissions(user, resource, action) {
  console.log('Checking permission:', { user: user.id, resource, action });
  
  // Check user roles
  const roles = await permissionEngine.getUserRoles(user);
  console.log('User roles:', roles);
  
  // Check each role's permissions
  for (const role of roles) {
    const hasPermission = await permissionEngine.checkRolePermission(
      role, resource, action, {}
    );
    console.log(`Role ${role} has permission:`, hasPermission);
  }
  
  // Check final permission
  const finalPermission = await permissionEngine.checkPermission(
    user, resource, action
  );
  console.log('Final permission result:', finalPermission);
}

// Usage
await debugPermissions(currentUser, 'User', 'create');
```

### 3. Model Registration Issues

#### Problem: "Model not found" or "Association not found"

**Symptoms:**
- Models not appearing in admin interface
- Relationship errors
- Schema generation failures

**Solutions:**

```javascript
// Debug model registration
function debugModelRegistration(admin) {
  const models = admin.modelRegistry.getModels();
  console.log('Registered models:', models.map(m => m.name));
  
  models.forEach(model => {
    console.log(`Model: ${model.name}`);
    console.log('  Table:', model.tableName);
    console.log('  Attributes:', Object.keys(model.rawAttributes));
    console.log('  Associations:', Object.keys(model.associations));
    
    // Check associations
    Object.values(model.associations).forEach(assoc => {
      console.log(`  Association: ${assoc.as} -> ${assoc.target.name}`);
      console.log(`    Type: ${assoc.associationType}`);
      console.log(`    Foreign Key: ${assoc.foreignKey}`);
    });
  });
}

// Verify model relationships
function verifyRelationships(models) {
  models.forEach(model => {
    Object.values(model.associations).forEach(assoc => {
      const targetModel = models.find(m => m.name === assoc.target.name);
      if (!targetModel) {
        console.error(`Target model not found: ${assoc.target.name}`);
      }
    });
  });
}
```

### 4. Query Performance Issues

#### Problem: "Slow query performance"

**Symptoms:**
- Long response times
- Database timeouts
- High CPU usage

**Solutions:**

```javascript
// Enable query logging and benchmarking
const sequelize = new Sequelize(database, username, password, {
  logging: (sql, timing) => {
    console.log(`[${timing}ms] ${sql}`);
  },
  benchmark: true,
  
  // Add query timeout
  dialectOptions: {
    statement_timeout: 30000 // 30 seconds
  }
});

// Monitor slow queries
const performanceGuard = new PerformanceGuard({
  slowQueryThreshold: 1000, // 1 second
  onSlowQuery: (query, duration) => {
    console.warn(`Slow query detected (${duration}ms):`, query);
  }
});

// Optimize queries
function optimizeQuery(model, options) {
  // Limit includes depth
  if (options.include && options.include.length > 3) {
    console.warn('Too many includes, consider pagination');
  }
  
  // Add indexes for frequently queried fields
  if (options.where) {
    Object.keys(options.where).forEach(field => {
      const attribute = model.rawAttributes[field];
      if (attribute && !attribute.primaryKey && !attribute.unique) {
        console.warn(`Consider adding index for field: ${field}`);
      }
    });
  }
  
  // Limit result set
  if (!options.limit || options.limit > 1000) {
    console.warn('Large result set, consider adding limit');
    options.limit = Math.min(options.limit || 1000, 1000);
  }
  
  return options;
}
```

### 5. Memory Issues

#### Problem: "Memory leaks" or "Out of memory"

**Symptoms:**
- Increasing memory usage over time
- Application crashes
- Slow performance

**Solutions:**

```javascript
// Monitor memory usage
function monitorMemory() {
  const used = process.memoryUsage();
  console.log('Memory usage:');
  console.log(`  RSS: ${Math.round(used.rss / 1024 / 1024)} MB`);
  console.log(`  Heap Total: ${Math.round(used.heapTotal / 1024 / 1024)} MB`);
  console.log(`  Heap Used: ${Math.round(used.heapUsed / 1024 / 1024)} MB`);
  console.log(`  External: ${Math.round(used.external / 1024 / 1024)} MB`);
}

// Set up memory monitoring
setInterval(monitorMemory, 30000); // Every 30 seconds

// Implement memory guards
const memoryGuard = {
  maxMemory: 512 * 1024 * 1024, // 512 MB
  
  check() {
    const used = process.memoryUsage();
    if (used.heapUsed > this.maxMemory) {
      console.error('Memory usage too high:', used.heapUsed);
      
      // Force garbage collection if available
      if (global.gc) {
        global.gc();
        console.log('Forced garbage collection');
      }
      
      // Clear caches
      this.clearCaches();
    }
  },
  
  clearCaches() {
    // Clear query cache
    if (admin.queryCache) {
      admin.queryCache.clear();
    }
    
    // Clear model registry cache
    if (admin.modelRegistry.cache) {
      admin.modelRegistry.cache.clear();
    }
  }
};

// Check memory every minute
setInterval(() => memoryGuard.check(), 60000);
```

## Debugging Tools and Techniques

### 1. Logging Configuration

```javascript
// Configure comprehensive logging
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    // Console logging
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    
    // File logging
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error'
    }),
    new winston.transports.File({
      filename: 'logs/combined.log'
    })
  ]
});

// Add request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info('Request completed', {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: duration,
      userAgent: req.get('User-Agent'),
      ip: req.ip
    });
  });
  
  next();
});
```

### 2. Error Tracking

```javascript
// Comprehensive error handling
class ErrorTracker {
  constructor() {
    this.errors = new Map();
    this.errorCounts = new Map();
  }
  
  track(error, context = {}) {
    const errorKey = `${error.name}:${error.message}`;
    
    // Count occurrences
    const count = this.errorCounts.get(errorKey) || 0;
    this.errorCounts.set(errorKey, count + 1);
    
    // Store error details
    this.errors.set(errorKey, {
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack
      },
      context,
      count: count + 1,
      firstSeen: this.errors.get(errorKey)?.firstSeen || new Date(),
      lastSeen: new Date()
    });
    
    // Log error
    logger.error('Error tracked', {
      error: error.message,
      context,
      count: count + 1
    });
    
    // Alert on frequent errors
    if (count > 10) {
      this.alertFrequentError(errorKey, count);
    }
  }
  
  alertFrequentError(errorKey, count) {
    logger.warn('Frequent error detected', {
      error: errorKey,
      count: count
    });
    
    // Send notification (implement based on your needs)
    // notificationService.send({
    //   type: 'frequent_error',
    //   error: errorKey,
    //   count: count
    // });
  }
  
  getErrorSummary() {
    return Array.from(this.errors.entries()).map(([key, data]) => ({
      error: key,
      ...data
    }));
  }
}

const errorTracker = new ErrorTracker();

// Global error handler
process.on('uncaughtException', (error) => {
  errorTracker.track(error, { type: 'uncaughtException' });
  logger.error('Uncaught Exception', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  errorTracker.track(new Error(reason), { 
    type: 'unhandledRejection',
    promise: promise.toString()
  });
  logger.error('Unhandled Rejection', { reason, promise });
});
```

### 3. Performance Profiling

```javascript
// Performance profiler
class PerformanceProfiler {
  constructor() {
    this.profiles = new Map();
  }
  
  start(name) {
    this.profiles.set(name, {
      startTime: process.hrtime.bigint(),
      startMemory: process.memoryUsage()
    });
  }
  
  end(name) {
    const profile = this.profiles.get(name);
    if (!profile) {
      console.warn(`No profile found for: ${name}`);
      return;
    }
    
    const endTime = process.hrtime.bigint();
    const endMemory = process.memoryUsage();
    
    const duration = Number(endTime - profile.startTime) / 1000000; // Convert to ms
    const memoryDelta = endMemory.heapUsed - profile.startMemory.heapUsed;
    
    const result = {
      name,
      duration: Math.round(duration * 100) / 100, // Round to 2 decimal places
      memoryDelta: Math.round(memoryDelta / 1024), // Convert to KB
      timestamp: new Date()
    };
    
    logger.info('Performance profile', result);
    
    this.profiles.delete(name);
    return result;
  }
  
  profile(name, fn) {
    return async (...args) => {
      this.start(name);
      try {
        const result = await fn(...args);
        this.end(name);
        return result;
      } catch (error) {
        this.end(name);
        throw error;
      }
    };
  }
}

const profiler = new PerformanceProfiler();

// Usage examples
const profiledFunction = profiler.profile('userCreation', async (userData) => {
  return await User.create(userData);
});

// Or manual profiling
profiler.start('complexQuery');
const results = await ComplexModel.findAll({
  include: [/* complex includes */]
});
profiler.end('complexQuery');
```

### 4. Health Checks

```javascript
// Health check system
class HealthChecker {
  constructor(admin) {
    this.admin = admin;
    this.checks = new Map();
    this.setupDefaultChecks();
  }
  
  setupDefaultChecks() {
    // Database health check
    this.addCheck('database', async () => {
      try {
        await this.admin.sequelize.authenticate();
        return { status: 'healthy', message: 'Database connection OK' };
      } catch (error) {
        return { status: 'unhealthy', message: error.message };
      }
    });
    
    // Memory health check
    this.addCheck('memory', async () => {
      const used = process.memoryUsage();
      const heapUsedMB = used.heapUsed / 1024 / 1024;
      
      if (heapUsedMB > 512) {
        return { 
          status: 'warning', 
          message: `High memory usage: ${Math.round(heapUsedMB)}MB` 
        };
      }
      
      return { 
        status: 'healthy', 
        message: `Memory usage: ${Math.round(heapUsedMB)}MB` 
      };
    });
    
    // Cache health check (if enabled)
    if (this.admin.cache) {
      this.addCheck('cache', async () => {
        try {
          await this.admin.cache.ping();
          return { status: 'healthy', message: 'Cache connection OK' };
        } catch (error) {
          return { status: 'unhealthy', message: error.message };
        }
      });
    }
  }
  
  addCheck(name, checkFunction) {
    this.checks.set(name, checkFunction);
  }
  
  async runCheck(name) {
    const check = this.checks.get(name);
    if (!check) {
      return { status: 'unknown', message: 'Check not found' };
    }
    
    try {
      return await check();
    } catch (error) {
      return { status: 'error', message: error.message };
    }
  }
  
  async runAllChecks() {
    const results = {};
    
    for (const [name, check] of this.checks) {
      results[name] = await this.runCheck(name);
    }
    
    return {
      timestamp: new Date(),
      overall: this.calculateOverallHealth(results),
      checks: results
    };
  }
  
  calculateOverallHealth(results) {
    const statuses = Object.values(results).map(r => r.status);
    
    if (statuses.includes('unhealthy') || statuses.includes('error')) {
      return 'unhealthy';
    }
    
    if (statuses.includes('warning')) {
      return 'warning';
    }
    
    return 'healthy';
  }
}

// Add health check endpoint
const healthChecker = new HealthChecker(admin);

admin.addRoute({
  method: 'GET',
  path: '/health',
  handler: async () => {
    return await healthChecker.runAllChecks();
  },
  middleware: [] // No auth required for health checks
});
```

## Debugging Checklist

### Before Deployment
- [ ] Database connection tested
- [ ] All models sync successfully
- [ ] Authentication working
- [ ] Permissions configured correctly
- [ ] Performance benchmarks met
- [ ] Error handling implemented
- [ ] Logging configured
- [ ] Health checks passing

### Production Monitoring
- [ ] Error rates within acceptable limits
- [ ] Response times under thresholds
- [ ] Memory usage stable
- [ ] Database performance optimal
- [ ] Cache hit rates acceptable
- [ ] Audit logs functioning
- [ ] Security alerts configured

This comprehensive troubleshooting guide provides the tools and knowledge needed to debug and maintain NodeForge Admin applications effectively.