# NodeForge Admin - Complete Documentation

**The Django-like Admin Panel for Node.js**

Version 1.0.0 | Production Ready

---

## Table of Contents

1. [Introduction](#introduction)
2. [Quick Start](#quick-start)
3. [Installation](#installation)
4. [Core Concepts](#core-concepts)
5. [CLI Commands](#cli-commands)
6. [Configuration](#configuration)
7. [API Reference](#api-reference)
8. [Advanced Features](#advanced-features)
9. [Best Practices](#best-practices)
10. [Troubleshooting](#troubleshooting)

---

## Introduction

### What is NodeForge Admin?

NodeForge Admin is a powerful, production-ready admin panel framework for Node.js that automatically generates a complete admin interface from your Sequelize models - just like Django Admin, but for Node.js.

### Key Features

✅ **Zero Configuration** - Works out of the box with sensible defaults
✅ **Automatic CRUD** - Full Create, Read, Update, Delete operations
✅ **Advanced Filtering** - Search, filter, sort with multiple operators
✅ **Relationship Support** - BelongsTo, HasMany, BelongsToMany
✅ **Bulk Operations** - Update or delete multiple records at once
✅ **Field Validation** - Built-in and custom validation rules
✅ **Lifecycle Hooks** - Add custom business logic at any point
✅ **CLI Code Generation** - Scaffold models, configs, and hooks instantly
✅ **Performance Optimized** - Built-in guards and query optimization
✅ **Type Safe** - Full TypeScript support
✅ **Production Ready** - Battle-tested with comprehensive error handling

### When to Use NodeForge Admin

✅ Internal admin panels
✅ Content management systems
✅ E-commerce backends
✅ CRM systems
✅ Inventory management
✅ User management
✅ Any CRUD-heavy application

### Comparison

| Feature | NodeForge | Django Admin | Rails Admin | AdminJS |
|---------|-----------|--------------|-------------|---------|
| Auto CRUD | ✅ | ✅ | ✅ | ✅ |
| Zero Config | ✅ | ✅ | ✅ | ❌ |
| CLI Generation | ✅ | ✅ | ✅ | ❌ |
| Bulk Operations | ✅ | ✅ | ✅ | ❌ |
| Hooks/Lifecycle | ✅ | ✅ | ✅ | ✅ |
| Performance | ⚡ Fast | ⚡ Fast | ⚡ Fast | ⚠️ Slow |
| Learning Curve | 📚 Easy | 📚 Easy | 📚 Medium | 📚 Hard |

---

## Quick Start

### 5-Minute Setup

```bash
# 1. Install
npm install nodeforge-admin sequelize sqlite3 express

# 2. Create a model
// models/User.js
module.exports = (sequelize) => {
  const { DataTypes } = require('sequelize');
  return sequelize.define('User', {
    name: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    role: { type: DataTypes.ENUM('ADMIN', 'USER'), defaultValue: 'USER' },
    active: { type: DataTypes.BOOLEAN, defaultValue: true }
  });
};

# 3. Set up admin
// server.js
const express = require('express');
const { Sequelize } = require('sequelize');
const { AdminCore, createRoutes } = require('nodeforge-admin');

const app = express();
app.use(express.json());

const sequelize = new Sequelize({ dialect: 'sqlite', storage: './db.sqlite' });
const User = require('./models/User')(sequelize);

const admin = new AdminCore();
admin.init(admin.createSequelizeAdapter(sequelize));
admin.registerModel('User', {
  listDisplay: ['id', 'name', 'email', 'role', 'active'],
  searchFields: ['name', 'email'],
  filterFields: ['role', 'active']
});

app.use('/api/admin', createRoutes(admin));

sequelize.sync().then(() => {
  app.listen(3000, () => console.log('Admin running on http://localhost:3000'));
});

# 4. Test it
curl http://localhost:3000/api/admin/User
```

That's it! You now have a fully functional admin API.

---

## Installation

### NPM

```bash
npm install nodeforge-admin
```

### Yarn

```bash
yarn add nodeforge-admin
```

### Required Dependencies

```bash
npm install sequelize express
# Plus your database driver:
npm install sqlite3  # or pg, mysql2, mariadb, tedious
```

### Optional Dependencies

```bash
npm install bcrypt      # For password hashing
npm install joi         # For advanced validation
npm install winston     # For logging
```

---

## Core Concepts

### 1. Models

Models are Sequelize definitions that represent your database tables:

```javascript
// models/Product.js
module.exports = (sequelize) => {
  const { DataTypes } = require('sequelize');
  
  return sequelize.define('Product', {
    name: { type: DataTypes.STRING, allowNull: false },
    sku: { type: DataTypes.STRING, unique: true },
    price: { type: DataTypes.DECIMAL(10, 2) },
    stock: { type: DataTypes.INTEGER, defaultValue: 0 },
    published: { type: DataTypes.BOOLEAN, defaultValue: false }
  });
};
```

### 2. Admin Configuration

Configuration controls how models appear and behave in the admin:

```javascript
admin.registerModel('Product', {
  // What fields to show in list view
  listDisplay: ['id', 'name', 'sku', 'price', 'stock', 'published'],
  
  // Which fields can be searched
  searchFields: ['name', 'sku'],
  
  // Which fields can be filtered
  filterFields: ['published'],
  
  // Which fields can be sorted
  sortableFields: ['name', 'price', 'createdAt'],
  
  // Field-specific configuration
  fields: {
    price: {
      widget: 'number',
      validation: { required: true, min: 0 }
    },
    published: {
      widget: 'checkbox'
    }
  }
});
```

### 3. Hooks

Hooks let you add custom logic at different points in the lifecycle:

```javascript
admin.registerModel('Product', {
  hooks: {
    beforeCreate: async (ctx) => {
      // Auto-generate SKU
      if (!ctx.data.sku) {
        ctx.data.sku = `PRD-${Date.now()}`;
      }
    },
    afterCreate: async (ctx) => {
      // Send notification
      await notifyTeam(`New product: ${ctx.result.name}`);
    }
  }
});
```

### 4. Relationships

NodeForge automatically handles Sequelize relationships:

```javascript
// Define relationships
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });
Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products' });

// Use in queries
GET /api/admin/Product?include=category
GET /api/admin/Category/1?include=products
```

---

## CLI Commands

### Initialize Project

```bash
nodeforge init my-project
```

Creates a complete project structure with models, configs, and server.

### Generate Model

```bash
nodeforge generate model User
```

Creates:
- `models/User.js` - Sequelize model
- `admin/configs/user.config.js` - Admin configuration

### Generate Resource

```bash
nodeforge generate resource Product
```

Creates:
- `models/Product.js` - Sequelize model
- `admin/configs/product.config.js` - Admin configuration
- `seed/product.seed.js` - Seed data

### Generate Hook

```bash
nodeforge generate hook auditLog
```

Creates:
- `hooks/auditLog.js` - Hook implementation with before/after methods

### Options

```bash
--force, -f    # Overwrite existing files
--help, -h     # Show help
--version, -v  # Show version
```

**See [CLI_REFERENCE.md](./CLI_REFERENCE.md) for complete CLI documentation.**

---

## Configuration

### Display Configuration

```javascript
{
  listDisplay: ['id', 'name', 'email', 'role'],  // Fields in list view
  readonlyFields: ['id', 'createdAt'],           // Read-only fields
  excludeFields: ['password', 'resetToken']      // Hidden fields
}
```

### Search & Filter

```javascript
{
  searchFields: ['name', 'email', 'phone'],      // Searchable fields
  filterFields: ['role', 'active', 'department'], // Filterable fields
  sortableFields: ['name', 'email', 'createdAt'] // Sortable fields
}
```

### Field Widgets

```javascript
{
  fields: {
    name: { widget: 'text' },
    description: { widget: 'textarea' },
    role: { widget: 'select', options: [...] },
    active: { widget: 'checkbox' },
    birthDate: { widget: 'date' }
  }
}
```

### Validation

```javascript
{
  fields: {
    email: {
      validation: {
        required: true,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        message: 'Invalid email format'
      }
    },
    age: {
      validation: {
        required: true,
        min: 18,
        max: 120
      }
    }
  }
}
```

**See [CONFIGURATION_GUIDE.md](./CONFIGURATION_GUIDE.md) for complete configuration options.**

---

## API Reference

### List Records

```http
GET /api/admin/:model?limit=20&offset=0&search=term&sort=-createdAt&filter[field]=value
```

### Get Record

```http
GET /api/admin/:model/:id?include=relations
```

### Create Record

```http
POST /api/admin/:model
Content-Type: application/json

{ "name": "John", "email": "john@example.com" }
```

### Update Record

```http
PUT /api/admin/:model/:id
Content-Type: application/json

{ "name": "Jane" }
```

### Delete Record

```http
DELETE /api/admin/:model/:id
```

### Bulk Delete

```http
POST /api/admin/:model/bulk-delete
Content-Type: application/json

{ "ids": [1, 2, 3] }
```

### Bulk Update

```http
POST /api/admin/:model/bulk-update
Content-Type: application/json

{ "ids": [1, 2, 3], "data": { "active": false } }
```

**See [API_REFERENCE.md](./API_REFERENCE.md) for complete API documentation.**

---

## Advanced Features

### Custom Hooks

```javascript
{
  hooks: {
    beforeCreate: async (ctx) => {
      // Validate
      if (ctx.data.price < 0) throw new Error('Invalid price');
      
      // Transform
      ctx.data.slug = generateSlug(ctx.data.name);
      
      // Check permissions
      if (!ctx.user.isAdmin) throw new Error('Unauthorized');
    },
    
    afterCreate: async (ctx) => {
      // Log
      await AuditLog.create({ action: 'CREATE', model: 'Product', id: ctx.result.id });
      
      // Notify
      await sendEmail({ to: 'team@example.com', subject: 'New Product' });
      
      // Update cache
      await cache.del('products:list');
    }
  }
}
```

### Complex Filters

```bash
# Multiple filters
GET /api/admin/Product?filter[price][gte]=100&filter[price][lte]=500&filter[published]=true

# Array filters
GET /api/admin/User?filter[role][in]=ADMIN,USER

# Pattern matching
GET /api/admin/Product?filter[name][like]=laptop

# Null checks
GET /api/admin/User?filter[deletedAt][isNull]=true
```

### Relationship Loading

```bash
# Single relation
GET /api/admin/Order?include=user

# Multiple relations
GET /api/admin/Order?include=user,product,shipping

# Nested relations
GET /api/admin/Order?include=user.profile,product.category
```

### Performance Optimization

```javascript
const admin = new AdminCore({
  performance: {
    maxLimit: 1000,           // Max records per request
    defaultLimit: 20,         // Default page size
    maxIncludeDepth: 3,       // Max relation nesting
    queryTimeout: 30000       // Query timeout (ms)
  }
});
```

---

## Best Practices

### 1. Model Organization

```
models/
├── index.js          # Model registry
├── User.js           # User model
├── Product.js        # Product model
└── Category.js       # Category model
```

### 2. Configuration Organization

```
admin/
├── admin.js          # Admin initialization
└── configs/
    ├── user.config.js
    ├── product.config.js
    └── category.config.js
```

### 3. Hook Organization

```
hooks/
├── auditLog.js       # Audit logging
├── emailNotification.js  # Email notifications
└── cacheInvalidation.js  # Cache management
```

### 4. Security

```javascript
// Add authentication middleware
const authMiddleware = (req, res, next) => {
  if (!req.headers.authorization) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  // Verify token and set req.user
  next();
};

app.use('/api/admin', authMiddleware, adminRoutes);

// Use hooks for authorization
{
  hooks: {
    beforeCreate: async (ctx) => {
      if (!ctx.user.isAdmin) {
        throw new Error('Only admins can create users');
      }
    }
  }
}
```

### 5. Validation

```javascript
// Use field validation
{
  fields: {
    email: {
      validation: {
        required: true,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      }
    }
  }
}

// Use hooks for complex validation
{
  hooks: {
    beforeCreate: async (ctx) => {
      const existing = await User.findOne({ where: { email: ctx.data.email } });
      if (existing) throw new Error('Email already exists');
    }
  }
}
```

---

## Troubleshooting

### Common Issues

#### 1. Model Not Found

```
Error: Model 'User' not found
```

**Solution:** Ensure model is registered:
```javascript
admin.registerModel('User', config);
```

#### 2. Invalid Filter Field

```
Error: Invalid filter field: invalidField
```

**Solution:** Add field to `filterFields`:
```javascript
{ filterFields: ['role', 'active'] }
```

#### 3. Relationship Not Loading

```
Error: Association 'category' not found
```

**Solution:** Define relationship in Sequelize:
```javascript
Product.belongsTo(Category, { as: 'category' });
```

#### 4. Validation Error

```
Error: Validation failed
```

**Solution:** Check field validation rules and ensure data matches.

### Debug Mode

Enable debug logging:

```javascript
const admin = new AdminCore({
  debug: true
});
```

### Performance Issues

1. **Add pagination**: Use `limit` and `offset`
2. **Limit relations**: Only include needed relations
3. **Add indexes**: Add database indexes on filtered/sorted fields
4. **Use bulk operations**: For multiple records

---

## Documentation Index

### Getting Started
- [GETTING_STARTED.md](./GETTING_STARTED.md) - Quick start guide
- [README.md](./README.md) - Framework overview

### Configuration
- [CONFIGURATION_GUIDE.md](./CONFIGURATION_GUIDE.md) - Complete configuration reference
- [HOOK_API.md](./HOOK_API.md) - Lifecycle hooks documentation

### API & CLI
- [API_REFERENCE.md](./API_REFERENCE.md) - Complete API documentation
- [CLI_REFERENCE.md](./CLI_REFERENCE.md) - CLI commands reference

### Architecture
- [ARCHITECTURE.md](./ARCHITECTURE.md) - Technical architecture
- [TESTING.md](./TESTING.md) - Testing guide

### Examples
- [examples/](./examples/) - Real-world examples
- [demo/](./demo/) - Demo application

---

## Support & Community

- **GitHub**: [github.com/your-org/nodeforge-admin](https://github.com/your-org/nodeforge-admin)
- **Documentation**: [nodeforge-admin.dev](https://nodeforge-admin.dev)
- **Issues**: [github.com/your-org/nodeforge-admin/issues](https://github.com/your-org/nodeforge-admin/issues)
- **Discord**: [discord.gg/nodeforge](https://discord.gg/nodeforge)

---

## License

MIT License - see [LICENSE](./LICENSE) for details

---

## Credits

Built with ❤️ by the NodeForge team

Inspired by Django Admin, Rails Admin, and the Node.js community
