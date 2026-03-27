# NodeForge Admin Documentation

Welcome to NodeForge Admin! This package provides a Django-like automatic admin panel for Node.js applications.

## 📚 Access Documentation

### Option 1: Built-in API Documentation
When you create a NodeForge Admin API, documentation is automatically available at:

```javascript
const admin = new AdminCore();
const router = admin.createExpressRouter(express);
app.use('/api/admin', router);

// Documentation will be available at:
// GET /api/admin/docs - Documentation index
// GET /api/admin/docs/:filename - Specific documentation files
```

### Option 2: Online Documentation
Visit our complete documentation at: [https://nodeforge.dev](https://nodeforge.dev)

## 🚀 Quick Start

```javascript
const express = require('express');
const { AdminCore, SequelizeAdapter } = require('nodeforge-admin');
const { Sequelize } = require('sequelize');

const app = express();
const sequelize = new Sequelize(/* your config */);

// Initialize admin
const admin = new AdminCore();
const adapter = new SequelizeAdapter(sequelize);
await admin.init(adapter);

// Create API router
const router = admin.createExpressRouter(express);
app.use('/api/admin', router);

// Access documentation at: http://localhost:3000/api/admin/docs
```

## 📖 Available Documentation

- **Setup & Configuration** - Complete setup guide
- **API Reference** - All available endpoints and methods
- **Field System** - Custom field types and widgets
- **Security & Validation** - Authentication and data validation
- **Plugin System** - Extending functionality
- **Examples** - Working code examples

## 🔗 Key Endpoints

- `GET /api/admin/health` - Health check and system status
- `GET /api/admin/schema` - Database schema information
- `GET /api/admin/docs` - Documentation index
- `GET /api/admin/docs/README` - Main documentation
- `GET /api/admin/docs/examples/api-example` - API usage examples

## 💡 Need Help?

1. Check the built-in documentation: `/api/admin/docs`
2. Review examples: `/api/admin/docs/examples/`
3. Visit our GitHub repository for issues and discussions
4. Check the troubleshooting guide: `/api/admin/docs/TROUBLESHOOTING_DEBUG`

## 🏗️ Architecture

NodeForge Admin follows a modular architecture with:

- **Core System** - Main admin functionality
- **ORM Adapters** - Database abstraction layer
- **API Layer** - RESTful API generation
- **Field System** - Dynamic form fields and widgets
- **Plugin System** - Extensible functionality
- **Security Layer** - Authentication and permissions

For detailed architecture information, access: `/api/admin/docs/DETAILED_ARCHITECTURE`

---

**Version**: 1.1.0  
**License**: MIT  
**Repository**: https://github.com/yourusername/nodeforge-admin