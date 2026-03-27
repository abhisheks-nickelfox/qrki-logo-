# NodeForge Admin - Setup & Configuration Guide

## Overview

This guide provides detailed instructions for setting up NodeForge Admin in different environments, from basic installation to advanced enterprise configurations.

## Quick Start (5 Minutes)

### 1. Installation

```bash
npm install nodeforge-admin
# or
yarn add nodeforge-admin
```

### 2. Basic Setup

```javascript
const express = require('express');
const { Sequelize } = require('sequelize');
const { AdminCore } = require('nodeforge-admin');

// Initialize Sequelize
const sequelize = new Sequelize('database', 'username', 'password', {
  host: 'localhost',
  dialect: 'postgres'
});

// Define your models
const User = sequelize.define('User', {
  name: DataTypes.STRING,
  email: DataTypes.STRING,
  password: DataTypes.STRING
});

// Initialize NodeForge Admin
const admin = new AdminCore({
  database: {
    sequelize: sequelize,
    models: [User]
  }
});

// Create Express app
const app = express();

// Initialize admin and mount routes
admin.initialize().then(() => {
  app.use('/admin', admin.getRouter());
  
  app.listen(3000, () => {
    console.log('Server running on http://localhost:3000');
    console.log('Admin panel: http://localhost:3000/admin');
  });
});
```

### 3. Access Admin Panel

Navigate to `http://localhost:3000/admin` to access the admin interface.

## Complete Configuration

### 1. Database Configuration

```javascript
const config = {
  database: {
    // Sequelize instance (required)
    sequelize: sequelizeInstance,
    
    // Models to register (required)
    models: [User, Product, Order, Category],
    
    // Auto-sync models (optional)
    sync: false,
    force: false,
    alter: false,
    
    // Connection pool settings
    pool: {
      max: 20,
      min: 5,
      acquire: 30000,
      idle: 10000
    },
    
    // Query settings
    logging: false,
    benchmark: true,
    
    // Transaction settings
    isolationLevel: 'READ_COMMITTED',
    autocommit: true
  }
};
```

### 2. Authentication Configuration

```javascript
const config = {
  auth: {
    // Enable authentication
    enabled: true,
    
    // JWT settings
    secret: process.env.JWT_SECRET,
    expiresIn: '24h',
    refreshExpiresIn: '7d',
    
    // User model configuration
    userModel: 'User',
    usernameField: 'email',
    passwordField: 'password',
    
    // Password security
    saltRounds: 12,
    minPasswordLength: 8,
    requireSpecialChars: true,
    
    // Session management
    sessionTimeout: 3600,
    maxSessions: 5,
    
    // Brute force protection
    enableBruteForceProtection: true,
    maxLoginAttempts: 5,
    lockoutDuration: 900,
    
    // Two-factor authentication
    enable2FA: false,
    totpSecret: process.env.TOTP_SECRET,
    
    // OAuth providers
    oauth: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: '/auth/google/callback'
      },
      github: {
        clientId: process.env.GITHUB_CLIENT_ID,
        clientSecret: process.env.GITHUB_CLIENT_SECRET,
        callbackURL: '/auth/github/callback'
      }
    }
  }
};
```

### 3. API Configuration

```javascript
const config = {
  api: {
    // Basic settings
    prefix: '/api',
    version: 'v1',
    maxBodySize: '10mb',
    timeout: 30000,
    
    // CORS settings
    cors: {
      enabled: true,
      origin: ['http://localhost:3000', 'https://yourdomain.com'],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
      allowedHeaders: ['Content-Type', 'Authorization']
    },
    
    // Rate limiting
    rateLimit: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100, // requests per window
      message: 'Too many requests',
      standardHeaders: true,
      legacyHeaders: false,
      
      // Different limits for different endpoints
      endpoints: {
        '/auth/login': { max: 5, windowMs: 15 * 60 * 1000 },
        '/auth/register': { max: 3, windowMs: 60 * 60 * 1000 }
      }
    },
    
    // Security headers
    helmet: {
      enabled: true,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "https:"]
        }
      }
    },
    
    // Compression
    compression: {
      enabled: true,
      level: 6,
      threshold: 1024
    }
  }
};
```

### 4. UI Configuration

```javascript
const config = {
  ui: {
    // Enable UI
    enabled: true,
    
    // UI path
    path: '/admin',
    
    // Branding
    title: 'My Admin Panel',
    logo: '/assets/logo.png',
    favicon: '/assets/favicon.ico',
    
    // Theme
    theme: {
      primary: '#3b82f6',
      secondary: '#64748b',
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444',
      dark: '#1e293b'
    },
    
    // Layout
    layout: {
      sidebar: {
        collapsed: false,
        width: 280,
        collapsedWidth: 64
      },
      header: {
        height: 64,
        showUserMenu: true,
        showNotifications: true
      }
    },
    
    // Features
    features: {
      darkMode: true,
      fullscreen: true,
      search: true,
      notifications: true,
      breadcrumbs: true
    },
    
    // Pagination
    pagination: {
      defaultPageSize: 20,
      pageSizeOptions: [10, 20, 50, 100],
      showSizeChanger: true,
      showQuickJumper: true
    }
  }
};
```

### 5. Performance Configuration

```javascript
const config = {
  performance: {
    // Performance monitoring
    enabled: true,
    
    // Query performance
    maxQueryTime: 5000,
    slowQueryThreshold: 1000,
    enableQueryLogging: true,
    
    // Memory monitoring
    maxMemoryUsage: 512, // MB
    memoryCheckInterval: 30000, // 30 seconds
    
    // Cache settings
    cache: {
      enabled: true,
      type: 'redis', // 'memory', 'redis'
      redis: {
        host: 'localhost',
        port: 6379,
        password: process.env.REDIS_PASSWORD,
        db: 0
      },
      ttl: 300, // 5 minutes
      maxSize: 100 // MB for memory cache
    },
    
    // Connection pooling
    connectionPool: {
      max: 20,
      min: 5,
      acquire: 30000,
      idle: 10000,
      evict: 1000
    }
  }
};
```

### 6. Audit Configuration

```javascript
const config = {
  audit: {
    // Enable audit logging
    enabled: true,
    
    // Audit model
    model: 'AuditLog',
    
    // What to log
    operations: ['create', 'update', 'delete', 'login', 'logout'],
    
    // Data inclusion
    includeRequestData: true,
    includeResponseData: false,
    includeUserAgent: true,
    includeIpAddress: true,
    
    // Data exclusion
    excludeFields: ['password', 'token', 'secret'],
    excludeModels: ['Session', 'TempData'],
    
    // Storage settings
    maxDataSize: 10000, // bytes
    retentionDays: 365,
    
    // Performance
    asyncLogging: true,
    batchSize: 100,
    flushInterval: 5000 // 5 seconds
  }
};
```

## Model Configuration

### 1. Basic Model Registration

```javascript
// Register model with default configuration
admin.registerModel(User);

// Register model with custom configuration
admin.registerModel(User, {
  display: {
    name: 'Users',
    singular: 'User',
    icon: 'users',
    description: 'Manage system users'
  },
  
  list: {
    fields: ['id', 'name', 'email', 'status', 'createdAt'],
    searchFields: ['name', 'email'],
    sortFields: ['name', 'email', 'createdAt'],
    filters: ['status', 'role'],
    pageSize: 25,
    defaultSort: '-createdAt'
  },
  
  form: {
    fields: ['name', 'email', 'password', 'role', 'status'],
    layout: 'vertical',
    sections: [
      {
        title: 'Basic Information',
        fields: ['name', 'email']
      },
      {
        title: 'Security',
        fields: ['password', 'role']
      },
      {
        title: 'Status',
        fields: ['status']
      }
    ]
  },
  
  permissions: {
    create: ['admin'],
    read: ['user', 'admin'],
    update: ['admin'],
    delete: ['admin']
  }
});
```

### 2. Field Configuration

```javascript
admin.registerModel(User, {
  fields: {
    name: {
      type: 'string',
      label: 'Full Name',
      required: true,
      widget: 'text',
      validation: {
        minLength: 2,
        maxLength: 100
      },
      display: {
        list: true,
        detail: true,
        form: true
      }
    },
    
    email: {
      type: 'email',
      label: 'Email Address',
      required: true,
      unique: true,
      widget: 'email',
      validation: {
        format: 'email'
      }
    },
    
    password: {
      type: 'string',
      label: 'Password',
      required: true,
      widget: 'password',
      validation: {
        minLength: 8,
        requireSpecialChars: true
      },
      display: {
        list: false,
        detail: false,
        form: true
      }
    },
    
    role: {
      type: 'enum',
      label: 'Role',
      required: true,
      widget: 'select',
      options: [
        { value: 'user', label: 'User' },
        { value: 'admin', label: 'Administrator' },
        { value: 'superadmin', label: 'Super Administrator' }
      ],
      defaultValue: 'user'
    },
    
    status: {
      type: 'enum',
      label: 'Status',
      required: true,
      widget: 'select',
      enum: ['active', 'inactive', 'suspended'],
      defaultValue: 'active'
    },
    
    profile: {
      type: 'relation',
      label: 'Profile',
      widget: 'relation',
      foreignKey: {
        model: 'Profile',
        field: 'id',
        display: 'name'
      }
    },
    
    avatar: {
      type: 'file',
      label: 'Avatar',
      widget: 'upload',
      validation: {
        fileTypes: ['image/jpeg', 'image/png'],
        maxSize: 5242880 // 5MB
      }
    }
  }
});
```

## Environment-Specific Configurations

### 1. Development Environment

```javascript
// config/development.js
module.exports = {
  database: {
    sequelize: new Sequelize('dev_db', 'user', 'pass', {
      host: 'localhost',
      dialect: 'postgres',
      logging: console.log
    }),
    sync: true,
    alter: true
  },
  
  auth: {
    secret: 'dev-secret-key',
    expiresIn: '7d' // Longer expiry for development
  },
  
  api: {
    cors: {
      origin: true // Allow all origins in development
    },
    rateLimit: {
      max: 1000 // Higher limit for development
    }
  },
  
  performance: {
    enableQueryLogging: true,
    slowQueryThreshold: 500
  },
  
  audit: {
    enabled: false // Disable audit in development
  }
};
```

### 2. Production Environment

```javascript
// config/production.js
module.exports = {
  database: {
    sequelize: new Sequelize(process.env.DATABASE_URL, {
      dialect: 'postgres',
      logging: false,
      pool: {
        max: 20,
        min: 5,
        acquire: 30000,
        idle: 10000
      }
    }),
    sync: false // Never sync in production
  },
  
  auth: {
    secret: process.env.JWT_SECRET,
    expiresIn: '1h',
    enableBruteForceProtection: true
  },
  
  api: {
    cors: {
      origin: [process.env.FRONTEND_URL],
      credentials: true
    },
    rateLimit: {
      max: 100,
      windowMs: 15 * 60 * 1000
    },
    helmet: {
      enabled: true
    }
  },
  
  performance: {
    cache: {
      enabled: true,
      type: 'redis',
      redis: {
        host: process.env.REDIS_HOST,
        port: process.env.REDIS_PORT,
        password: process.env.REDIS_PASSWORD
      }
    }
  },
  
  audit: {
    enabled: true,
    asyncLogging: true
  }
};
```

### 3. Testing Environment

```javascript
// config/test.js
module.exports = {
  database: {
    sequelize: new Sequelize('sqlite::memory:', {
      logging: false
    }),
    sync: true,
    force: true // Reset database for each test
  },
  
  auth: {
    secret: 'test-secret',
    expiresIn: '1h'
  },
  
  api: {
    rateLimit: {
      enabled: false // Disable rate limiting in tests
    }
  },
  
  performance: {
    enabled: false // Disable performance monitoring in tests
  },
  
  audit: {
    enabled: false // Disable audit in tests
  }
};
```

## Advanced Configuration

### 1. Custom Middleware

```javascript
// Add custom middleware
admin.addMiddleware('customAuth', (req, res, next) => {
  // Custom authentication logic
  if (req.headers['x-api-key'] === process.env.API_KEY) {
    next();
  } else {
    res.status(401).json({ error: 'Invalid API key' });
  }
});

// Use middleware in routes
admin.addRoute({
  method: 'GET',
  path: '/custom-endpoint',
  handler: customHandler,
  middleware: ['customAuth', 'permission:read']
});
```

### 2. Custom Validators

```javascript
// Add custom field validator
admin.addValidator('uniqueEmail', async (value, field, context) => {
  const existing = await User.findOne({ 
    where: { email: value },
    paranoid: false 
  });
  
  if (existing && existing.id !== context.recordId) {
    return 'Email address is already in use';
  }
  
  return null;
});

// Use in field configuration
admin.registerModel(User, {
  fields: {
    email: {
      type: 'email',
      validation: {
        custom: ['uniqueEmail']
      }
    }
  }
});
```

### 3. Custom Hooks

```javascript
// Global hooks
admin.addHook('beforeCreate', async (context) => {
  // Add timestamp
  context.data.createdBy = context.user.id;
  context.data.createdAt = new Date();
});

admin.addHook('afterUpdate', async (context) => {
  // Send notification
  await notificationService.send({
    type: 'record_updated',
    model: context.model,
    recordId: context.result.id,
    userId: context.user.id
  });
});

// Model-specific hooks
admin.registerModel(User, {
  hooks: {
    beforeCreate: async (context) => {
      // Hash password
      if (context.data.password) {
        context.data.password = await bcrypt.hash(context.data.password, 12);
      }
    },
    
    afterCreate: async (context) => {
      // Send welcome email
      await emailService.sendWelcomeEmail(context.result.email);
    }
  }
});
```

This comprehensive setup and configuration guide provides everything needed to deploy NodeForge Admin in any environment.