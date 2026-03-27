# Configuration Guide

Complete guide to configuring NodeForge Admin for your application.

## Table of Contents

1. [Model Registration](#model-registration)
2. [Display Configuration](#display-configuration)
3. [Field Configuration](#field-configuration)
4. [Search & Filter](#search--filter)
5. [Relationships](#relationships)
6. [Validation](#validation)
7. [Hooks & Lifecycle](#hooks--lifecycle)
8. [Performance](#performance)

## Model Registration

### Basic Registration

```javascript
const admin = new AdminCore();
admin.init(admin.createSequelizeAdapter(sequelize));

// Minimal registration (uses defaults)
admin.registerModel('User');
```

### With Configuration

```javascript
admin.registerModel('User', {
  // Display fields in list view
  listDisplay: ['id', 'name', 'email', 'role', 'createdAt'],
  
  // Fields to search
  searchFields: ['name', 'email'],
  
  // Fields that can be filtered
  filterFields: ['role', 'active'],
  
  // Fields that can be sorted
  sortableFields: ['name', 'email', 'createdAt'],
  
  // Default sort order
  defaultSort: '-createdAt',  // - prefix for descending
  
  // Page size
  pageSize: 20
});
```

## Display Configuration

### List Display

Control which fields appear in the list view:

```javascript
{
  listDisplay: ['id', 'name', 'email', 'role', 'active', 'createdAt']
}
```

### Field Labels

Customize field labels:

```javascript
{
  fields: {
    name: {
      label: 'Full Name'
    },
    email: {
      label: 'Email Address'
    }
  }
}
```

### Read-Only Fields

Make fields read-only:

```javascript
{
  readonlyFields: ['id', 'createdAt', 'updatedAt']
}
```

### Exclude Fields

Hide fields completely:

```javascript
{
  excludeFields: ['password', 'resetToken']
}
```

## Field Configuration

### Field Widgets

Customize how fields are displayed and edited:

```javascript
{
  fields: {
    name: {
      widget: 'text',
      validation: {
        required: true,
        minLength: 3,
        maxLength: 100
      }
    },
    description: {
      widget: 'textarea',
      validation: {
        maxLength: 500
      }
    },
    role: {
      widget: 'select',
      options: [
        { value: 'ADMIN', label: 'Administrator' },
        { value: 'USER', label: 'Regular User' },
        { value: 'VIEWER', label: 'Read Only' }
      ]
    },
    active: {
      widget: 'checkbox'
    },
    birthDate: {
      widget: 'date'
    }
  }
}
```

### Available Widgets

| Widget | Use Case | Example |
|--------|----------|---------|
| `text` | Short text input | Name, email, phone |
| `textarea` | Long text input | Description, notes |
| `select` | Dropdown selection | Role, status, category |
| `checkbox` | Boolean values | Active, published, featured |
| `date` | Date selection | Birth date, start date |
| `number` | Numeric input | Age, price, quantity |

### Validation Rules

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
        max: 120,
        message: 'Age must be between 18 and 120'
      }
    },
    username: {
      validation: {
        required: true,
        minLength: 3,
        maxLength: 20,
        pattern: /^[a-zA-Z0-9_]+$/,
        message: 'Username must be 3-20 characters, alphanumeric and underscore only'
      }
    }
  }
}
```

## Search & Filter

### Search Configuration

Enable search across multiple fields:

```javascript
{
  searchFields: ['name', 'email', 'phone', 'address']
}
```

Usage:
```bash
GET /api/admin/User?search=john
```

### Filter Configuration

Enable filtering by specific fields:

```javascript
{
  filterFields: ['role', 'active', 'department']
}
```

Usage:
```bash
# Simple filter
GET /api/admin/User?filter[active]=true

# Multiple filters
GET /api/admin/User?filter[role]=ADMIN&filter[active]=true

# Operator-based filter
GET /api/admin/Product?filter[price][gte]=100&filter[price][lte]=500
```

### Available Filter Operators

| Operator | Description | Example |
|----------|-------------|---------|
| `eq` | Equals | `filter[status][eq]=active` |
| `ne` | Not equals | `filter[status][ne]=deleted` |
| `gt` | Greater than | `filter[price][gt]=100` |
| `gte` | Greater than or equal | `filter[price][gte]=100` |
| `lt` | Less than | `filter[price][lt]=1000` |
| `lte` | Less than or equal | `filter[price][lte]=1000` |
| `like` | Contains (case-insensitive) | `filter[name][like]=john` |
| `in` | In array | `filter[status][in]=active,pending` |

### Sortable Fields

```javascript
{
  sortableFields: ['name', 'email', 'createdAt', 'price']
}
```

Usage:
```bash
# Ascending
GET /api/admin/Product?sort=price

# Descending
GET /api/admin/Product?sort=-price

# Multiple fields
GET /api/admin/Product?sort=category,-price
```

## Relationships

### BelongsTo (Many-to-One)

```javascript
// Product belongs to Category
const Product = sequelize.define('Product', {
  name: DataTypes.STRING,
  categoryId: DataTypes.INTEGER
});

Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

// Configuration
admin.registerModel('Product', {
  listDisplay: ['id', 'name', 'category.name', 'price'],
  filterFields: ['categoryId']
});
```

Usage:
```bash
# Include related data
GET /api/admin/Product?include=category

# Filter by relation
GET /api/admin/Product?filter[categoryId]=5
```

### HasMany (One-to-Many)

```javascript
// Category has many Products
Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products' });

admin.registerModel('Category', {
  listDisplay: ['id', 'name', 'slug']
});
```

Usage:
```bash
# Include related products
GET /api/admin/Category/1?include=products
```

### BelongsToMany (Many-to-Many)

```javascript
// Product belongs to many Categories through ProductCategory
Product.belongsToMany(Category, {
  through: 'ProductCategory',
  foreignKey: 'productId',
  otherKey: 'categoryId',
  as: 'categories'
});

Category.belongsToMany(Product, {
  through: 'ProductCategory',
  foreignKey: 'categoryId',
  otherKey: 'productId',
  as: 'products'
});
```

Usage:
```bash
# Include all categories for a product
GET /api/admin/Product/1?include=categories
```

## Validation

### Field-Level Validation

```javascript
{
  fields: {
    email: {
      validation: {
        required: true,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        message: 'Please enter a valid email address'
      }
    },
    password: {
      validation: {
        required: true,
        minLength: 8,
        pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        message: 'Password must be at least 8 characters with uppercase, lowercase, and number'
      }
    }
  }
}
```

### Custom Validation in Hooks

```javascript
{
  hooks: {
    beforeCreate: async (ctx) => {
      // Check if email already exists
      const existing = await ctx.model.findOne({
        where: { email: ctx.data.email }
      });
      
      if (existing) {
        throw new Error('Email already exists');
      }
    },
    
    beforeUpdate: async (ctx) => {
      // Validate business rules
      if (ctx.data.role === 'ADMIN' && !ctx.user.isAdmin) {
        throw new Error('Only admins can create admin users');
      }
    }
  }
}
```

## Hooks & Lifecycle

### Available Hooks

```javascript
{
  hooks: {
    // Before operations
    beforeCreate: async (ctx) => { /* ... */ },
    beforeUpdate: async (ctx) => { /* ... */ },
    beforeDelete: async (ctx) => { /* ... */ },
    
    // After operations
    afterCreate: async (ctx) => { /* ... */ },
    afterUpdate: async (ctx) => { /* ... */ },
    afterDelete: async (ctx) => { /* ... */ }
  }
}
```

### Hook Context

Each hook receives a context object:

```javascript
{
  model: SequelizeModel,      // The Sequelize model
  data: Object,                // Data being created/updated
  params: Object,              // Request parameters (id, filters, etc.)
  user: Object,                // Current user (if available)
  result: Object,              // Result of operation (after hooks only)
  adminCore: AdminCore         // Access to admin instance
}
```

### Common Hook Patterns

#### Auto-generate Slug

```javascript
{
  hooks: {
    beforeCreate: async (ctx) => {
      if (!ctx.data.slug && ctx.data.name) {
        ctx.data.slug = ctx.data.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
      }
    }
  }
}
```

#### Hash Password

```javascript
{
  hooks: {
    beforeCreate: async (ctx) => {
      if (ctx.data.password) {
        const bcrypt = require('bcrypt');
        ctx.data.password = await bcrypt.hash(ctx.data.password, 10);
      }
    },
    beforeUpdate: async (ctx) => {
      if (ctx.data.password) {
        const bcrypt = require('bcrypt');
        ctx.data.password = await bcrypt.hash(ctx.data.password, 10);
      }
    }
  }
}
```

#### Audit Logging

```javascript
{
  hooks: {
    afterCreate: async (ctx) => {
      await AuditLog.create({
        action: 'CREATE',
        model: 'User',
        recordId: ctx.result.id,
        userId: ctx.user?.id,
        data: ctx.data
      });
    },
    afterUpdate: async (ctx) => {
      await AuditLog.create({
        action: 'UPDATE',
        model: 'User',
        recordId: ctx.params.id,
        userId: ctx.user?.id,
        changes: ctx.data
      });
    }
  }
}
```

#### Send Notifications

```javascript
{
  hooks: {
    afterCreate: async (ctx) => {
      // Send welcome email
      await sendEmail({
        to: ctx.result.email,
        subject: 'Welcome!',
        body: `Welcome ${ctx.result.name}!`
      });
    }
  }
}
```

## Performance

### Pagination

```javascript
{
  pageSize: 50  // Default page size
}
```

Usage:
```bash
GET /api/admin/User?limit=50&offset=100
```

### Performance Guards

NodeForge Admin includes built-in performance protection:

```javascript
const admin = new AdminCore({
  performance: {
    maxLimit: 1000,           // Maximum records per request
    defaultLimit: 20,         // Default page size
    maxIncludeDepth: 3,       // Maximum relation nesting
    queryTimeout: 30000       // Query timeout (ms)
  }
});
```

### Optimizing Queries

```javascript
// Only load specific fields
GET /api/admin/User?attributes=id,name,email

// Limit relation depth
GET /api/admin/Order?include=user&attributes=id,orderNumber

// Use pagination
GET /api/admin/Product?limit=20&offset=0
```

### Bulk Operations

For better performance with multiple records:

```javascript
// Bulk delete
POST /api/admin/User/bulk-delete
{
  "ids": [1, 2, 3, 4, 5]
}

// Bulk update
POST /api/admin/User/bulk-update
{
  "ids": [1, 2, 3],
  "data": { "active": false }
}
```

## Complete Example

```javascript
admin.registerModel('Product', {
  // Display
  listDisplay: ['id', 'name', 'sku', 'price', 'stock', 'published', 'category.name'],
  readonlyFields: ['id', 'createdAt', 'updatedAt'],
  excludeFields: ['internalNotes'],
  
  // Search & Filter
  searchFields: ['name', 'sku', 'description'],
  filterFields: ['published', 'categoryId'],
  sortableFields: ['name', 'price', 'stock', 'createdAt'],
  defaultSort: '-createdAt',
  
  // Pagination
  pageSize: 20,
  
  // Fields
  fields: {
    name: {
      widget: 'text',
      validation: {
        required: true,
        minLength: 3,
        maxLength: 200
      }
    },
    sku: {
      widget: 'text',
      validation: {
        required: true,
        pattern: /^[A-Z0-9-]+$/,
        message: 'SKU must be uppercase alphanumeric with hyphens'
      }
    },
    description: {
      widget: 'textarea',
      validation: {
        maxLength: 1000
      }
    },
    price: {
      widget: 'number',
      validation: {
        required: true,
        min: 0
      }
    },
    stock: {
      widget: 'number',
      validation: {
        min: 0
      }
    },
    published: {
      widget: 'checkbox'
    },
    categoryId: {
      widget: 'select',
      // Options loaded from Category model
    }
  },
  
  // Hooks
  hooks: {
    beforeCreate: async (ctx) => {
      // Auto-generate SKU if not provided
      if (!ctx.data.sku) {
        ctx.data.sku = `PRD-${Date.now()}`;
      }
      
      // Validate price
      if (ctx.data.price < 0) {
        throw new Error('Price cannot be negative');
      }
    },
    
    afterCreate: async (ctx) => {
      // Log product creation
      console.log(`Product created: ${ctx.result.name} (${ctx.result.sku})`);
      
      // Send notification
      await notifyInventoryTeam({
        action: 'NEW_PRODUCT',
        product: ctx.result
      });
    },
    
    beforeUpdate: async (ctx) => {
      // Log stock changes
      if (ctx.data.stock !== undefined) {
        const current = await ctx.model.findByPk(ctx.params.id);
        console.log(`Stock change: ${current.stock} → ${ctx.data.stock}`);
      }
    },
    
    afterUpdate: async (ctx) => {
      // Clear cache
      await cache.del(`product:${ctx.params.id}`);
    },
    
    beforeDelete: async (ctx) => {
      // Check if product has orders
      const orderCount = await Order.count({
        where: { productId: ctx.params.id }
      });
      
      if (orderCount > 0) {
        throw new Error('Cannot delete product with existing orders');
      }
    }
  }
});
```

## Next Steps

- [API Reference](./API_REFERENCE.md) - Complete API documentation
- [CLI Reference](./CLI_REFERENCE.md) - Code generation commands
- [Hook API](./HOOK_API.md) - Advanced hook patterns
- [Examples](./examples/) - Real-world examples
