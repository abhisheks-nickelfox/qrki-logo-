/**
 * API Layer Example
 * Demonstrates how to use the Express adapter to create a REST API
 */

const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');
const { AdminCore, SequelizeAdapter } = require('../src');

// Initialize Express
const app = express();
app.use(express.json());

// Initialize database
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: ':memory:',
  logging: false
});

// Define models
const Product = sequelize.define('Product', {
  name: DataTypes.STRING,
  price: DataTypes.FLOAT,
  stock: DataTypes.INTEGER,
  status: DataTypes.STRING,
  featured: DataTypes.BOOLEAN
});

const User = sequelize.define('User', {
  name: DataTypes.STRING,
  email: DataTypes.STRING,
  role: DataTypes.STRING,
  active: DataTypes.BOOLEAN
});

// Initialize admin
async function initializeAdmin() {
  await sequelize.sync();

  const admin = new AdminCore();
  const adapter = new SequelizeAdapter(sequelize);
  admin.init(adapter);

  // Configure models
  admin.configureModel('Product', {
    label: 'Products',
    fields: {
      name: {
        widget: 'text',
        required: true
      },
      price: {
        widget: 'number',
        required: true
      },
      status: {
        widget: 'select',
        options: ['draft', 'active', 'archived']
      }
    },
    listFields: ['name', 'price', 'status'],
    searchFields: ['name'],
    sortableFields: ['name', 'price', 'createdAt']
  });

  // Register hooks
  admin.registerHook('Product', {
    beforeCreate: async (ctx) => {
      console.log('Creating product:', ctx.data.name);
    },
    afterCreate: async (ctx) => {
      console.log('Product created:', ctx.result.id);
    }
  });

  // Register bulk action
  const bulkRegistry = admin.get('bulkActionRegistry');
  bulkRegistry.register('Product', 'mark-featured', {
    label: 'Mark as Featured',
    handler: async (ids, context, container) => {
      const bulkHandler = container.resolve('bulkActionHandler');
      await bulkHandler.bulkUpdate('Product', ids, { featured: true }, context);
      return { updated: ids.length };
    },
    permission: 'update'
  });

  return admin;
}

// Start server
async function start() {
  const admin = await initializeAdmin();

  // Create API router
  const apiRouter = admin.createExpressRouter(express, {
    cors: true
  });

  // Mount API routes
  app.use('/api', apiRouter);

  // Root endpoint
  app.get('/', (req, res) => {
    res.json({
      message: 'NodeForge Admin API Example',
      endpoints: {
        products: {
          list: 'GET /api/products',
          create: 'POST /api/products',
          get: 'GET /api/products/:id',
          update: 'PUT /api/products/:id',
          delete: 'DELETE /api/products/:id',
          bulkDelete: 'POST /api/products/bulk-delete',
          bulkUpdate: 'POST /api/products/bulk-update',
          customAction: 'POST /api/products/actions/:action'
        },
        users: {
          list: 'GET /api/users',
          create: 'POST /api/users',
          get: 'GET /api/users/:id',
          update: 'PUT /api/users/:id',
          delete: 'DELETE /api/users/:id'
        }
      }
    });
  });

  // Start server
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`\n🚀 NodeForge Admin API running on http://localhost:${PORT}`);
    console.log(`\n📚 API Endpoints:`);
    console.log(`   GET    http://localhost:${PORT}/api/products`);
    console.log(`   POST   http://localhost:${PORT}/api/products`);
    console.log(`   GET    http://localhost:${PORT}/api/products/:id`);
    console.log(`   PUT    http://localhost:${PORT}/api/products/:id`);
    console.log(`   DELETE http://localhost:${PORT}/api/products/:id`);
    console.log(`\n💡 Try these commands:`);
    console.log(`   curl http://localhost:${PORT}/api/products`);
    console.log(`   curl -X POST http://localhost:${PORT}/api/products -H "Content-Type: application/json" -d '{"name":"Laptop","price":999,"stock":10,"status":"active"}'`);
  });
}

// Handle errors
process.on('unhandledRejection', (error) => {
  console.error('Unhandled rejection:', error);
  process.exit(1);
});

// Start the application
start().catch(console.error);
