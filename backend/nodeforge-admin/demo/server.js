/**
 * Demo Server
 * Real-world application demonstrating NodeForge Admin
 */

const express = require('express');
const path = require('path');
const fs = require('fs').promises;
const { createRoutes } = require('../src');
const { initializeAdmin } = require('./admin/admin');
const { sequelize } = require('./models');

// Initialize Express
const app = express();

// Enable CORS for development
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  // Handle preflight
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  
  next();
});

app.use(express.json());

// Documentation endpoints (non-admin dependent)
app.get('/api/docs', async (req, res) => {
  try {
    const docsDir = path.join(__dirname, '..');
    const docFiles = [
      { name: 'Getting Started', file: 'GETTING_STARTED.md', category: 'Getting Started' },
      { name: 'Configuration Guide', file: 'CONFIGURATION_GUIDE.md', category: 'Core Documentation' },
      { name: 'API Reference', file: 'API_REFERENCE.md', category: 'Core Documentation' },
      { name: 'CLI Reference', file: 'CLI_REFERENCE.md', category: 'Core Documentation' },
      { name: 'Complete Documentation', file: 'COMPLETE_DOCUMENTATION.md', category: 'Core Documentation' },
      { name: 'Architecture', file: 'ARCHITECTURE.md', category: 'Architecture' },
      { name: 'Hook API', file: 'HOOK_API.md', category: 'Advanced' },
      { name: 'Testing Guide', file: 'TESTING.md', category: 'Advanced' }
    ];
    
    res.json({
      success: true,
      data: docFiles
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.get('/api/docs/:filename', async (req, res) => {
  try {
    const { filename } = req.params;
    const docsDir = path.join(__dirname, '..');
    
    // Try to load from docs/ subfolder first, then root
    let filePath;
    const docsSubfolder = path.join(docsDir, 'docs', filename);
    const rootPath = path.join(docsDir, filename);
    
    try {
      await fs.access(docsSubfolder);
      filePath = docsSubfolder;
    } catch {
      filePath = rootPath;
    }
    
    // Security: prevent directory traversal
    if (!filePath.startsWith(docsDir)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }
    
    const content = await fs.readFile(filePath, 'utf-8');
    
    res.json({
      success: true,
      data: {
        filename,
        content
      }
    });
  } catch (error) {
    if (error.code === 'ENOENT') {
      return res.status(404).json({
        success: false,
        error: 'Documentation file not found'
      });
    }
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Serve documentation website
app.use('/docs', express.static(path.join(__dirname, '..', 'docs')));

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'NodeForge Admin Demo API',
    version: '1.0.0',
    endpoints: {
      schema: 'GET /api/admin/schema',
      users: {
        list: 'GET /api/admin/User',
        get: 'GET /api/admin/User/:id',
        create: 'POST /api/admin/User',
        update: 'PUT /api/admin/User/:id',
        delete: 'DELETE /api/admin/User/:id',
        bulkDelete: 'POST /api/admin/User/bulk-delete',
        bulkUpdate: 'POST /api/admin/User/bulk-update'
      },
      categories: {
        list: 'GET /api/admin/Category',
        get: 'GET /api/admin/Category/:id',
        create: 'POST /api/admin/Category',
        update: 'PUT /api/admin/Category/:id',
        delete: 'DELETE /api/admin/Category/:id',
        bulkDelete: 'POST /api/admin/Category/bulk-delete',
        bulkUpdate: 'POST /api/admin/Category/bulk-update'
      },
      products: {
        list: 'GET /api/admin/Product',
        get: 'GET /api/admin/Product/:id',
        create: 'POST /api/admin/Product',
        update: 'PUT /api/admin/Product/:id',
        delete: 'DELETE /api/admin/Product/:id',
        bulkDelete: 'POST /api/admin/Product/bulk-delete',
        bulkUpdate: 'POST /api/admin/Product/bulk-update'
      },
      orders: {
        list: 'GET /api/admin/Order',
        get: 'GET /api/admin/Order/:id',
        create: 'POST /api/admin/Order',
        update: 'PUT /api/admin/Order/:id',
        delete: 'DELETE /api/admin/Order/:id',
        bulkDelete: 'POST /api/admin/Order/bulk-delete',
        bulkUpdate: 'POST /api/admin/Order/bulk-update'
      }
    },
    queryParams: {
      pagination: 'limit, offset',
      filtering: 'filter[field]=value',
      search: 'search=term',
      sorting: 'sort=field or sort=-field (descending)',
      relations: 'include=RelatedModel'
    },
    bulkOperations: {
      bulkDelete: {
        method: 'POST',
        path: '/api/admin/:model/bulk-delete',
        body: { ids: [1, 2, 3] }
      },
      bulkUpdate: {
        method: 'POST',
        path: '/api/admin/:model/bulk-update',
        body: { ids: [1, 2, 3], data: { field: 'value' } }
      }
    }
  });
});

// Start server
async function start() {
  try {
    // Sync database
    await sequelize.sync();
    console.log('✓ Database connected');
    
    // Initialize admin
    const admin = await initializeAdmin();

    // Add schema metadata endpoint (BEFORE admin routes to avoid conflict)
    app.get('/api/admin/schema', (req, res) => {
      try {
        const modelRegistry = admin.get('modelRegistry');
        const modelsMap = modelRegistry.getAllModels();
        const schema = {};
        
        for (const [modelName, model] of modelsMap.entries()) {
          const config = admin.get('configManager').getConfig(modelName);
          const sequelizeModel = sequelize.models[modelName];
          
          if (sequelizeModel) {
            schema[modelName] = {
              name: modelName,
              fields: {},
              relations: {},
              listDisplay: config?.listDisplay || [],
              searchFields: config?.searchFields || [],
              sortableFields: config?.sortableFields || [],
              filterFields: config?.filterFields || []
            };
            
            // Extract field information
            for (const [fieldName, field] of Object.entries(sequelizeModel.rawAttributes)) {
              const fieldInfo = {
                type: field.type.constructor.name,
                allowNull: field.allowNull,
                primaryKey: field.primaryKey,
                autoIncrement: field.autoIncrement,
                defaultValue: field.defaultValue,
                widget: config?.fields?.[fieldName]?.widget || 'text',
                validation: config?.fields?.[fieldName]?.validation || {}
              };
              
              // Handle ENUM fields - expose values and options
              if (field.type.constructor.name === 'ENUM' && field.type.values) {
                fieldInfo.enumValues = field.type.values;
                
                // Include options from config if available
                if (config?.fields?.[fieldName]?.options) {
                  fieldInfo.options = config.fields[fieldName].options;
                } else {
                  // Auto-generate options from ENUM values
                  fieldInfo.options = field.type.values.map(v => ({
                    value: v,
                    label: v
                  }));
                }
              }
              
              // Check if field has references (foreign key)
              if (field.references) {
                fieldInfo.isForeignKey = true;
                fieldInfo.references = {
                  model: field.references.model,
                  key: field.references.key
                };
              }
              
              schema[modelName].fields[fieldName] = fieldInfo;
            }
            
            // Extract relationship information from Sequelize associations
            const associations = sequelizeModel.associations || {};
            for (const [assocName, assoc] of Object.entries(associations)) {
              schema[modelName].relations[assocName] = {
                type: assoc.associationType, // 'BelongsTo', 'HasMany', etc.
                model: assoc.target.name,
                foreignKey: assoc.foreignKey,
                as: assoc.as
              };
            }
          }
        }
        
        res.json({
          success: true,
          data: schema
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          error: error.message
        });
      }
    });

    // Create admin routes
    const adminRoutes = createRoutes(admin);

    // Add root admin endpoint (before mounting admin routes)
    app.get('/api/admin', (req, res) => {
      const modelRegistry = admin.get('modelRegistry');
      const modelsMap = modelRegistry.getAllModels();
      const models = Array.from(modelsMap.keys());
      
      res.json({
        message: 'NodeForge Admin API',
        version: '1.0.0',
        models: models,
        endpoints: {
          schema: '/api/admin/schema',
          models: models.reduce((acc, model) => {
            acc[model] = {
              list: `/api/admin/${model}`,
              get: `/api/admin/${model}/:id`,
              create: `POST /api/admin/${model}`,
              update: `PUT /api/admin/${model}/:id`,
              delete: `DELETE /api/admin/${model}/:id`,
              bulkDelete: `POST /api/admin/${model}/bulk-delete`,
              bulkUpdate: `POST /api/admin/${model}/bulk-update`
            };
            return acc;
          }, {})
        },
        queryParams: {
          pagination: 'limit, offset',
          filtering: 'filter[field]=value',
          search: 'search=term',
          sorting: 'sort=field or sort=-field (descending)',
          relations: 'include=RelatedModel'
        },
        examples: [
          `/api/admin/${models[0]}?limit=10`,
          `/api/admin/${models[0]}?search=test`,
          `/api/admin/${models[0]}?filter[active]=true`,
          `/api/admin/${models[0]}?sort=-createdAt`
        ]
      });
    });

    // Mount admin routes
    app.use('/api/admin', adminRoutes);

    // Error handler
    const errorHandler = admin.get('errorHandler');
    app.use(errorHandler.middleware());

    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
      console.log(`\n🚀 NodeForge Admin Demo Server`);
      console.log(`   Running on http://localhost:${PORT}`);
      console.log(`\n📚 Documentation:`);
      console.log(`   Website: http://localhost:${PORT}/docs`);
      console.log(`   API:     http://localhost:${PORT}/api/docs`);
      console.log(`\n📚 API Documentation:`);
      console.log(`   GET  http://localhost:${PORT}/`);
      console.log(`\n� Admin Endpoints:`);
      console.log(`   GET  http://localhost:${PORT}/api/admin/schema`);
      console.log(`   GET  http://localhost:${PORT}/api/admin/User`);
      console.log(`   GET  http://localhost:${PORT}/api/admin/Category`);
      console.log(`   GET  http://localhost:${PORT}/api/admin/Product`);
      console.log(`   GET  http://localhost:${PORT}/api/admin/Order`);
      console.log(`\n� Example Queries:`);
      console.log(`   GET  /api/admin/Product?limit=10&offset=0`);
      console.log(`   GET  /api/admin/Product?search=Product&sort=price:desc`);
      console.log(`   GET  /api/admin/Product?filter[published]=true`);
      console.log(`   GET  /api/admin/Order?include=User,Product`);
      console.log(`\n📊 To seed database with 1000+ records:`);
      console.log(`   npm run seed`);
      console.log('');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();