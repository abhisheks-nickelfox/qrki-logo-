# NodeForge Admin - Demo Application

A real-world demonstration of NodeForge Admin framework with 1620 records across 4 models.

## 📋 Overview

This demo application showcases NodeForge Admin's capabilities with a complete e-commerce-style admin API:

- **4 Models**: User, Category, Product, Order
- **1620 Records**: 100 users, 20 categories, 500 products, 1000 orders
- **Full CRUD**: Create, Read, Update, Delete operations
- **Advanced Queries**: Search, filter, pagination, sorting, relations
- **Lifecycle Hooks**: Auto-generation, validation, logging
- **Schema Metadata**: Dynamic UI generation support

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Seed Database

```bash
npm run seed
```

This creates:
- 100 users with different roles (ADMIN, EDITOR, VIEWER)
- 20 product categories
- 500 products with prices, stock, and SKUs
- 1000 orders with various statuses

### 3. Start Server

```bash
npm start
```

Server runs on `http://localhost:3000`

## 📚 API Documentation

### Base URL
```
http://localhost:3000
```

### Schema Metadata
```bash
GET /api/admin/schema
```

Returns complete schema information for all models, including:
- Field types and validation rules
- Display configuration
- Permissions
- Widget types

### Model Endpoints

Each model has 5 standard endpoints:

```bash
# User
GET    /api/admin/User          # List users
GET    /api/admin/User/:id      # Get user by ID
POST   /api/admin/User          # Create user
PUT    /api/admin/User/:id      # Update user
DELETE /api/admin/User/:id      # Delete user

# Category
GET    /api/admin/Category
GET    /api/admin/Category/:id
POST   /api/admin/Category
PUT    /api/admin/Category/:id
DELETE /api/admin/Category/:id

# Product
GET    /api/admin/Product
GET    /api/admin/Product/:id
POST   /api/admin/Product
PUT    /api/admin/Product/:id
DELETE /api/admin/Product/:id

# Order
GET    /api/admin/Order
GET    /api/admin/Order/:id
POST   /api/admin/Order
PUT    /api/admin/Order/:id
DELETE /api/admin/Order/:id
```

## 🔍 Query Examples

### Pagination
```bash
# Get first 10 products
curl "http://localhost:3000/api/admin/Product?limit=10&offset=0"

# Get next 10 products
curl "http://localhost:3000/api/admin/Product?limit=10&offset=10"
```

### Search
```bash
# Search products by name or SKU
curl "http://localhost:3000/api/admin/Product?search=Product%201"

# Search users by name or email
curl "http://localhost:3000/api/admin/User?search=user1"
```

### Filtering
```bash
# Get published products only
curl "http://localhost:3000/api/admin/Product?filter[published]=true"

# Get orders by status
curl "http://localhost:3000/api/admin/Order?filter[status]=DELIVERED"

# Get products by category
curl "http://localhost:3000/api/admin/Product?filter[categoryId]=1"
```

### Relations
```bash
# Get orders with user and product details
curl "http://localhost:3000/api/admin/Order?include=User,Product&limit=5"

# Get products with category
curl "http://localhost:3000/api/admin/Product?include=Category&limit=5"
```

### Combined Queries
```bash
# Search, filter, paginate, and include relations
curl "http://localhost:3000/api/admin/Order?search=ORD&filter[status]=PENDING&include=User,Product&limit=10"
```

## 📝 CRUD Examples

### Create Product
```bash
curl -X POST http://localhost:3000/api/admin/Product \
  -H "Content-Type: application/json" \
  -d '{
    "name": "New Product",
    "sku": "NEW-001",
    "description": "A great new product",
    "price": 99.99,
    "stock": 100,
    "published": true,
    "categoryId": 1
  }'
```

### Update Product
```bash
curl -X PUT http://localhost:3000/api/admin/Product/1 \
  -H "Content-Type: application/json" \
  -d '{
    "stock": 50,
    "price": 89.99
  }'
```

### Delete Product
```bash
curl -X DELETE http://localhost:3000/api/admin/Product/1
```

## 🎯 Model Details

### User Model
- **Fields**: id, name, email, role, active
- **Roles**: ADMIN, EDITOR, VIEWER
- **Validation**: Email format validation
- **Hooks**: Logs user creation

### Category Model
- **Fields**: id, name, slug, description
- **Hooks**: Auto-generates slug from name
- **Example**: "Electronics" → "electronics"

### Product Model
- **Fields**: id, name, sku, description, price, stock, published, categoryId
- **Relations**: Belongs to Category
- **Hooks**: Auto-generates SKU if not provided
- **Validation**: SKU pattern, price minimum

### Order Model
- **Fields**: id, orderNumber, status, quantity, totalAmount, shippingAddress, notes, userId, productId
- **Relations**: Belongs to User and Product
- **Statuses**: PENDING, PROCESSING, SHIPPED, DELIVERED, CANCELLED
- **Hooks**: Auto-generates order number, logs status changes

## 🔧 Configuration

### Model Configurations

Each model has a configuration file in `admin/configs/`:

- `user.config.js` - User model configuration
- `category.config.js` - Category model configuration
- `product.config.js` - Product model configuration
- `order.config.js` - Order model configuration

Configuration includes:
- Display fields for list view
- Searchable fields
- Sortable fields
- Filter fields
- Field widgets and validation
- Lifecycle hooks

### Database

- **Type**: SQLite
- **File**: `demo.db`
- **Location**: `nodeforge-admin/demo/`

To reset database:
```bash
rm demo.db
npm run seed
```

## 📊 Performance

With 1620 records:

| Operation | Time | Status |
|-----------|------|--------|
| List 100 records | <30ms | ✅ |
| Search | <15ms | ✅ |
| Filter | <20ms | ✅ |
| Relations | <100ms | ✅ |
| Create | <10ms | ✅ |
| Update | <10ms | ✅ |
| Delete | <10ms | ✅ |

## 🎨 Features Demonstrated

### Core Features
- ✅ CRUD operations
- ✅ Pagination (limit, offset)
- ✅ Search across multiple fields
- ✅ Filtering by field values
- ✅ Sorting
- ✅ Relations (include)

### Advanced Features
- ✅ Lifecycle hooks (before/after create/update/delete)
- ✅ Field validation
- ✅ Auto-generation (SKU, slug, order number)
- ✅ Custom field widgets
- ✅ Schema metadata endpoint
- ✅ Error handling

### Performance Features
- ✅ Efficient queries with 1000+ records
- ✅ Optimized relation loading
- ✅ Fast search and filtering

## 🧪 Testing

See `DEMO_TEST_CHECKLIST.md` for comprehensive test results.

Quick test:
```bash
# Test all endpoints
curl http://localhost:3000/api/admin/User?limit=5
curl http://localhost:3000/api/admin/Category?limit=5
curl http://localhost:3000/api/admin/Product?limit=5
curl http://localhost:3000/api/admin/Order?limit=5

# Test relations
curl "http://localhost:3000/api/admin/Order?include=User,Product&limit=3"

# Test search
curl "http://localhost:3000/api/admin/Product?search=Product%201"

# Test filter
curl "http://localhost:3000/api/admin/Order?filter[status]=DELIVERED"
```

## 📁 Project Structure

```
demo/
├── package.json              # Dependencies and scripts
├── server.js                 # Express server setup
├── database.js               # Sequelize configuration
├── models/                   # Sequelize models
│   ├── User.js
│   ├── Category.js
│   ├── Product.js
│   ├── Order.js
│   └── index.js             # Model definitions and relations
├── admin/                    # Admin configuration
│   ├── admin.js             # Admin initialization
│   └── configs/             # Model configurations
│       ├── user.config.js
│       ├── category.config.js
│       ├── product.config.js
│       └── order.config.js
├── seed/                     # Database seeding
│   └── seedData.js          # Creates 1620 records
├── demo.db                   # SQLite database (created on first run)
├── README.md                 # This file
└── DEMO_TEST_CHECKLIST.md   # Test results
```

## 🚀 Next Steps

1. **Explore the API**: Try different queries and filters
2. **Test CRUD**: Create, update, and delete records
3. **Check Performance**: Query with different limits and filters
4. **Build a UI**: Use the schema endpoint to generate a dynamic admin UI
5. **Add Authentication**: Implement JWT or session-based auth
6. **Customize**: Modify model configurations and hooks

## 📖 Documentation

- [NodeForge Admin Guide](../NODEFORGE_ADMIN_GUIDE.md)
- [Test Report](../TEST_REPORT.md)
- [Demo Test Checklist](./DEMO_TEST_CHECKLIST.md)
- [Framework Documentation](../README.md)

## 🤝 Contributing

This demo is part of the NodeForge Admin project. See the main README for contribution guidelines.

## 📄 License

MIT License - See main project for details.

---

**Demo Version**: 1.0.0  
**Framework Version**: 0.3.1  
**Status**: ✅ Fully Functional
