/**
 * Example usage of NodeForge Admin
 */

const express = require('express');
const path = require('path');
const fs = require('fs').promises;
const { Sequelize, DataTypes } = require('sequelize');
const { AdminCore, SequelizeAdapter, PermissionEngine, ExpressAdapter } = require('./src');

// Initialize Express
const app = express();
app.use(express.json());

// Initialize Sequelize
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: ':memory:',
  logging: false
});

// Define models with more realistic fields
const User = sequelize.define('User', {
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true
    }
  },
  role: {
    type: DataTypes.ENUM('USER', 'ADMIN', 'EDITOR'),
    defaultValue: 'USER'
  },
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  bio: DataTypes.TEXT
});

const Post = sequelize.define('Post', {
  title: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [3, 200]
    }
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  published: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  publishedAt: DataTypes.DATE,
  views: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  status: {
    type: DataTypes.ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED'),
    defaultValue: 'DRAFT'
  }
});

const Category = sequelize.define('Category', {
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  description: DataTypes.TEXT,
  slug: {
    type: DataTypes.STRING,
    unique: true
  }
});

// Define relations
User.hasMany(Post, { foreignKey: 'userId', as: 'posts' });
Post.belongsTo(User, { foreignKey: 'userId', as: 'author' });

Category.hasMany(Post, { foreignKey: 'categoryId', as: 'posts' });
Post.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

// Documentation endpoints
app.get('/api/docs/:filename', async (req, res) => {
  try {
    const { filename } = req.params;
    const docsDir = __dirname;
    
    // Try to load from docs/ subfolder, then examples/, then root
    let filePath;
    const docsSubfolder = path.join(docsDir, 'docs', filename);
    const examplesFolder = path.join(docsDir, 'examples', filename);
    const rootPath = path.join(docsDir, filename);
    
    try {
      await fs.access(docsSubfolder);
      filePath = docsSubfolder;
    } catch {
      try {
        await fs.access(examplesFolder);
        filePath = examplesFolder;
      } catch {
        filePath = rootPath;
      }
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
app.use('/docs', express.static(path.join(__dirname, 'docs')));

// Start server
async function start() {
  try {
    console.log('Starting application...');
    await sequelize.sync();
    console.log('Database synced successfully');
  
    // Create sample data
    console.log('Creating sample data...');
    const adminUser = await User.create({
    name: 'Admin User',
    email: 'admin@example.com',
    role: 'ADMIN',
    active: true,
    bio: 'System administrator with full access'
  });

  const editorUser = await User.create({
    name: 'Jane Editor',
    email: 'jane@example.com',
    role: 'EDITOR',
    active: true,
    bio: 'Content editor and writer'
  });

  const regularUser = await User.create({
    name: 'Bob Reader',
    email: 'bob@example.com',
    role: 'USER',
    active: true,
    bio: 'Regular user account'
  });

  // Create categories
  const techCategory = await Category.create({
    name: 'Technology',
    description: 'Tech news and tutorials',
    slug: 'technology'
  });

  const lifestyleCategory = await Category.create({
    name: 'Lifestyle',
    description: 'Lifestyle and wellness content',
    slug: 'lifestyle'
  });

  // Create posts
  await Post.create({
    title: 'Getting Started with NodeForge Admin',
    content: 'NodeForge Admin is a powerful Django-like admin panel for Node.js applications. It automatically generates CRUD interfaces for your Sequelize models.',
    published: true,
    publishedAt: new Date(),
    views: 150,
    status: 'PUBLISHED',
    userId: adminUser.id,
    categoryId: techCategory.id
  });

  await Post.create({
    title: 'Building REST APIs with Express',
    content: 'Learn how to build scalable REST APIs using Express.js and Sequelize ORM.',
    published: true,
    publishedAt: new Date(),
    views: 89,
    status: 'PUBLISHED',
    userId: editorUser.id,
    categoryId: techCategory.id
  });

  await Post.create({
    title: 'Draft Post - Work in Progress',
    content: 'This is a draft post that is not yet published.',
    published: false,
    views: 0,
    status: 'DRAFT',
    userId: editorUser.id,
    categoryId: lifestyleCategory.id
  });

  await Post.create({
    title: 'Healthy Living Tips',
    content: 'Discover simple tips for maintaining a healthy lifestyle.',
    published: true,
    publishedAt: new Date(),
    views: 234,
    status: 'PUBLISHED',
    userId: regularUser.id,
    categoryId: lifestyleCategory.id
  });

  console.log('Sample data created successfully');
  console.log(`Created ${4} posts, ${3} users, ${2} categories`);

  // Initialize NodeForge Admin
  console.log('Initializing NodeForge Admin...');
  const admin = new AdminCore({
    basePath: '/admin',
    performance: {
      maxPageSize: 100,
      defaultPageSize: 20
    }
  });

  // Initialize with Sequelize adapter
  console.log('Creating Sequelize adapter...');
  const adapter = new SequelizeAdapter(sequelize);
  
  console.log('Initializing admin with adapter...');
  await admin.init(adapter);

  // Configure models for better UI experience
  admin.configureModel('User', {
    listDisplay: ['name', 'email', 'role', 'active'],
    searchFields: ['name', 'email'],
    filterFields: ['role', 'active'],
    sortableFields: ['name', 'email', 'createdAt'],
    labels: {
      singular: 'User',
      plural: 'Users',
      fields: {
        name: 'Full Name',
        email: 'Email Address',
        role: 'User Role',
        active: 'Active Status',
        bio: 'Biography'
      }
    }
  });

  admin.configureModel('Post', {
    listDisplay: ['title', 'status', 'published', 'views'],
    searchFields: ['title', 'content'],
    filterFields: ['status', 'published', 'categoryId', 'userId'],
    sortableFields: ['title', 'views', 'publishedAt', 'createdAt'],
    labels: {
      singular: 'Post',
      plural: 'Posts',
      fields: {
        title: 'Post Title',
        content: 'Content',
        published: 'Published',
        publishedAt: 'Published Date',
        views: 'View Count',
        status: 'Status',
        userId: 'Author',
        categoryId: 'Category'
      }
    }
  });

  admin.configureModel('Category', {
    listDisplay: ['name', 'slug', 'description'],
    searchFields: ['name', 'description'],
    sortableFields: ['name', 'createdAt'],
    labels: {
      singular: 'Category',
      plural: 'Categories',
      fields: {
        name: 'Category Name',
        slug: 'URL Slug',
        description: 'Description'
      }
    }
  });

  // Get registered models
  const modelRegistry = admin.get('modelRegistry');
  const modelsMap = modelRegistry.getAllModels();
  const modelNames = Array.from(modelsMap.keys());

  // Register permission engine
  const permissionEngine = new PermissionEngine();
  admin.container.instance('permissionEngine', permissionEngine);

  // Register event listeners
  admin.on('after:create', async (ctx) => {
    console.log(`Created ${ctx.model}:`, ctx.result.id);
  });

  admin.on('after:update', async (ctx) => {
    console.log(`Updated ${ctx.model}:`, ctx.params.id);
  });

  // Create and mount admin routes using ExpressAdapter (includes /schema endpoint)
  console.log('Creating ExpressAdapter...');
  const expressAdapter = new ExpressAdapter(admin, { cors: true });
  
  console.log('Creating admin router...');
  const adminRouter = expressAdapter.createRouter(express);
  
  console.log('Mounting admin router at /api/admin...');
  app.use('/api/admin', adminRouter);
  console.log('Admin router mounted successfully');

  // Root endpoint
  app.get('/', (req, res) => {
    res.json({
      message: 'NodeForge Admin Example API',
      version: '1.0.0',
      endpoints: {
        admin: '/api/admin',
        schema: '/api/admin/schema',
        health: '/api/admin/health',
        docs: '/docs',
        models: {
          users: 'GET /api/admin/users',
          posts: 'GET /api/admin/posts',
          categories: 'GET /api/admin/categories'
        }
      },
      examples: [
        'GET /api/admin/users',
        'GET /api/admin/posts?include=author,category',
        'GET /api/admin/posts?search=NodeForge&limit=10',
        'POST /api/admin/users',
        'GET /api/admin/categories'
      ]
    });
  });

  // Admin root endpoint - list available models
  app.get('/api/admin', (req, res) => {
    res.json({
      message: 'NodeForge Admin API',
      version: require('./package.json').version,
      models: modelNames.map(name => ({
        name,
        resource: expressAdapter.routeBuilder.toResourceName(name),
        endpoint: `/api/admin/${expressAdapter.routeBuilder.toResourceName(name)}`
      })),
      endpoints: {
        schema: '/api/admin/schema',
        health: '/api/admin/health'
      }
    });
  });

  // Error handler
  console.log('Setting up error handler...');
  const errorHandler = admin.get('errorHandler');
  app.use(errorHandler.middleware());
  console.log('Error handler set up successfully');

  console.log('Starting Express server...');
  app.listen(3000, () => {
    console.log('\n🚀 NodeForge Admin Example Server');
    console.log('   Running on http://localhost:3000');
    console.log(`\n✓ Loaded ${modelNames.length} models: ${modelNames.join(', ')}`);
    console.log('\n📚 Documentation:');
    console.log('   Website: http://localhost:3000/docs');
    console.log('   API:     http://localhost:3000/api/docs/:filename');
    console.log('\n📊 Admin API:');
    console.log('   Info:    http://localhost:3000/api/admin');
    console.log('   Schema:  http://localhost:3000/api/admin/schema');
    console.log('   Health:  http://localhost:3000/api/admin/health');
    console.log('\n📋 Models:');
    console.log('   Users:      http://localhost:3000/api/admin/users');
    console.log('   Posts:      http://localhost:3000/api/admin/posts');
    console.log('   Categories: http://localhost:3000/api/admin/categories');
    console.log('\n💡 Example Queries:');
    console.log('   GET  /api/admin/posts?include=author,category');
    console.log('   GET  /api/admin/posts?search=NodeForge&limit=10');
    console.log('   GET  /api/admin/users?filter[role]=ADMIN');
  });
  } catch (error) {
    console.error('\n❌ Failed to start server:');
    console.error('   Error:', error.message);
    console.error('   Stack:', error.stack);
    process.exit(1);
  }
}

start().catch((error) => {
  console.error('\n❌ Unhandled error in start():');
  console.error('   Error:', error.message);
  console.error('   Stack:', error.stack);
  process.exit(1);
});
