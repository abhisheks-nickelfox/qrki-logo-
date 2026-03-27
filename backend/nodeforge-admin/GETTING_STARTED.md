# Getting Started with NodeForge Admin

NodeForge Admin is a powerful, Django-like admin panel framework for Node.js applications. It automatically generates a full-featured admin interface from your Sequelize models with zero configuration required.

## What is NodeForge Admin?

NodeForge Admin is like Django Admin for Node.js - define your models, and get a complete admin panel automatically:

- ✅ Automatic CRUD operations
- ✅ Search, filter, and sort
- ✅ Relationship management
- ✅ Bulk operations
- ✅ Field validation
- ✅ Customizable hooks
- ✅ CLI code generation
- ✅ Production-ready API

## Quick Start (5 Minutes)

### 1. Install NodeForge Admin

```bash
npm install nodeforge-admin
# or
yarn add nodeforge-admin
```

### 2. Create Your First Model

```javascript
// models/User.js
module.exports = (sequelize) => {
  const { DataTypes } = require('sequelize');
  
  const User = sequelize.define('User', {
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    role: {
      type: DataTypes.ENUM('ADMIN', 'USER', 'VIEWER'),
      defaultValue: 'USER'
    },
    active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    }
  });

  return User;
};
```

### 3. Set Up the Admin Panel

```javascript
// server.js
const express = require('express');
const { Sequelize } = require('sequelize');
const { AdminCore, createRoutes } = require('nodeforge-admin');

// Initialize Express
const app = express();
app.use(express.json());

// Initialize Sequelize
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: './database.db'
});

// Import models
const User = require('./models/User')(sequelize);

// Initialize NodeForge Admin
const admin = new AdminCore();
admin.init(admin.createSequelizeAdapter(sequelize));

// Register models with configuration
admin.registerModel('User', {
  listDisplay: ['id', 'name', 'email', 'role', 'active'],
  searchFields: ['name', 'email'],
  filterFields: ['role', 'active'],
  sortableFields: ['name', 'email', 'createdAt']
});

// Create and mount admin routes
const adminRoutes = createRoutes(admin);
app.use('/api/admin', adminRoutes);

// Start server
sequelize.sync().then(() => {
  app.listen(3000, () => {
    console.log('Server running on http://localhost:3000');
    console.log('Admin API: http://localhost:3000/api/admin/User');
  });
});
```

### 4. Test Your Admin API

```bash
# List all users
curl http://localhost:3000/api/admin/User

# Create a user
curl -X POST http://localhost:3000/api/admin/User \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@example.com","role":"USER"}'

# Filter users
curl "http://localhost:3000/api/admin/User?filter[active]=true"

# Search users
curl "http://localhost:3000/api/admin/User?search=john"
```

That's it! You now have a fully functional admin API.

## Next Steps

- [CLI Commands](./CLI_REFERENCE.md) - Learn about code generation
- [Configuration Guide](./CONFIGURATION_GUIDE.md) - Customize your admin panel
- [API Reference](./API_REFERENCE.md) - Complete API documentation
- [Hooks & Lifecycle](./HOOK_API.md) - Add custom business logic
- [Examples](./examples/) - See real-world examples

## Features Overview

### Automatic CRUD Operations
- Create, Read, Update, Delete operations
- Pagination and sorting
- Search across multiple fields
- Advanced filtering

### Relationships
- BelongsTo, HasMany, BelongsToMany
- Automatic relation loading
- Nested data support

### Bulk Operations
- Bulk delete multiple records
- Bulk update multiple records
- Transaction support

### Field Customization
- Custom widgets (text, textarea, select, checkbox, date)
- Field validation
- Read-only fields
- Hidden fields

### Hooks & Lifecycle
- beforeCreate, afterCreate
- beforeUpdate, afterUpdate
- beforeDelete, afterDelete
- Custom business logic

### CLI Code Generation
- Generate models
- Generate configurations
- Generate seed data
- Generate hooks

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Your Application                         │
├─────────────────────────────────────────────────────────────┤
│  Models (Sequelize)  →  NodeForge Admin  →  REST API       │
│                              ↓                               │
│                    Admin UI (Optional)                       │
└─────────────────────────────────────────────────────────────┘
```

NodeForge Admin sits between your Sequelize models and your API, automatically generating:
- REST endpoints for all CRUD operations
- Query parsing (search, filter, sort, pagination)
- Validation and error handling
- Relationship resolution
- Bulk operations

## Comparison with Other Frameworks

| Feature | NodeForge Admin | Django Admin | Rails Admin | AdminJS |
|---------|----------------|--------------|-------------|---------|
| Auto CRUD | ✅ | ✅ | ✅ | ✅ |
| CLI Generation | ✅ | ✅ | ✅ | ❌ |
| Hooks/Lifecycle | ✅ | ✅ | ✅ | ✅ |
| Bulk Operations | ✅ | ✅ | ✅ | ❌ |
| Type Safety | ✅ | ❌ | ❌ | ✅ |
| Zero Config | ✅ | ✅ | ✅ | ❌ |
| Performance | ✅ | ✅ | ✅ | ⚠️ |

## Support

- [GitHub Issues](https://github.com/your-org/nodeforge-admin/issues)
- [Documentation](./README.md)
- [Examples](./examples/)
- [Demo](./demo/)

## License

MIT
