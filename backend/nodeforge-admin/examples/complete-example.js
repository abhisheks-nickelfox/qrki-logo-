/**
 * Complete Example
 * Demonstrates all backend features working together:
 * - Audit Logging
 * - Plugin System
 * - Performance Guards
 * - Rate Limiting
 * - Transaction Support
 */

const express = require('express');
const { Sequelize } = require('sequelize');
const { 
  AdminCore, 
  SequelizeAdapter,
  BasePlugin,
  AuditModel,
  createRateLimiter
} = require('../src');

// Initialize Sequelize
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: ':memory:',
  logging: false
});

// Define models
const User = sequelize.define('User', {
  name: Sequelize.STRING,
  email: Sequelize.STRING,
  role: Sequelize.STRING
});

const Post = sequelize.define('Post', {
  title: Sequelize.STRING,
  content: Sequelize.TEXT,
  published: Sequelize.BOOLEAN
});

// Define relations
User.hasMany(Post);
Post.belongsTo(User);

/**
 * Custom Plugin: Auto-publish posts
 */
class AutoPublishPlugin extends BasePlugin {
  constructor() {
    super();
    this.name = 'auto-publish';
    this.version = '1.0.0';
    this.apiVersion = '1.0';
    this.description = 'Automatically publishes posts after creation';
  }

  async install(admin) {
    console.log('📝 Installing Auto-Publish Plugin...');

    // Subscribe to post creation
    admin.on('Post.create', async (data) => {
      if (!data.record.published) {
        console.log(`📝 Auto-publishing post: ${data.record.title}`);
        await data.record.update({ published: true });
      }
    });
  }
}

/**
 * Custom Plugin: Email notifications
 */
class EmailPlugin extends BasePlugin {
  constructor() {
    super();
    this.name = 'email-notifications';
    this.version = '1.0.0';
    this.apiVersion = '1.0';
    this.description = 'Sends email notifications';
  }

  async install(admin) {
    console.log('📧 Installing Email Plugin...');

    admin.on('User.create', async (data) => {
      console.log(`📧 Sending welcome email to ${data.record.email}`);
    });
  }
}

async function main() {
  // Create audit log model
  const AuditLog = AuditModel(sequelize);
  
  // Sync database
  await sequelize.sync();

  console.log('\n=== Initializing NodeForge Admin ===\n');

  // Initialize AdminCore with all features enabled
  const admin = new AdminCore({
    basePath: '/admin',
    apiVersion: '1.0',
    performance: {
      maxPageSize: 50,
      defaultPageSize: 10,
      maxQueryTimeout: 5000,
      maxRelationDepth: 2,
      warnThreshold: 500
    },
    audit: {
      enabled: true,
      model: AuditLog
    }
  });

  // Initialize with ORM adapter
  const adapter = new SequelizeAdapter(sequelize);
  admin.init(adapter);

  // Register plugins
  console.log('\n=== Registering Plugins ===\n');
  await admin.use(new AutoPublishPlugin());
  await admin.use(new EmailPlugin());
  await admin.initializePlugins();

  // Configure models
  console.log('\n=== Configuring Models ===\n');
  admin.configureModel('User', {
    label: 'Users',
    icon: 'user',
    searchFields: ['name', 'email'],
    listFields: ['id', 'name', 'email', 'role'],
    hooks: {
      beforeCreate: async (data) => {
        console.log('🔒 Validating user data...');
        if (!data.email.includes('@')) {
          throw new Error('Invalid email format');
        }
        return data;
      }
    }
  });

  admin.configureModel('Post', {
    label: 'Posts',
    icon: 'document',
    searchFields: ['title', 'content'],
    listFields: ['id', 'title', 'published']
  });

  // Create Express app
  const app = express();
  app.use(express.json());

  // Apply rate limiting
  console.log('\n=== Applying Rate Limiting ===\n');
  const apiLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 100,
    message: 'Too many requests, please try again later.'
  });

  app.use('/admin/api', apiLimiter);

  // Create admin routes
  const router = admin.createExpressRouter(express);
  app.use('/admin', router);

  // Test endpoints
  app.get('/test/create-user', async (req, res) => {
    try {
      console.log('\n=== Creating User ===');
      
      const user = await admin.create('User', {
        name: 'John Doe',
        email: 'john@example.com',
        role: 'admin'
      }, {
        user: { id: 1, username: 'system', role: 'SUPER_ADMIN' }
      });

      // Emit event to trigger plugins
      await admin.emit('User.create', {
        record: user,
        user: { username: 'system' }
      });

      res.json({ success: true, user });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/test/create-post', async (req, res) => {
    try {
      console.log('\n=== Creating Post ===');
      
      const post = await admin.create('Post', {
        title: 'My First Post',
        content: 'This is the content',
        published: false,
        UserId: 1
      }, {
        user: { id: 1, username: 'system', role: 'SUPER_ADMIN' }
      });

      // Emit event to trigger plugins
      await admin.emit('Post.create', {
        record: post,
        user: { username: 'system' }
      });

      res.json({ success: true, post });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/test/bulk-update', async (req, res) => {
    try {
      console.log('\n=== Bulk Update ===');
      
      // Create some users first
      await User.bulkCreate([
        { name: 'User 1', email: 'user1@example.com', role: 'viewer' },
        { name: 'User 2', email: 'user2@example.com', role: 'viewer' },
        { name: 'User 3', email: 'user3@example.com', role: 'viewer' }
      ]);

      const result = await admin.bulkUpdate('User', [1, 2, 3], {
        role: 'editor'
      }, {
        user: { id: 1, username: 'admin', role: 'SUPER_ADMIN' }
      });

      res.json({ success: true, result });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/test/audit-logs', async (req, res) => {
    try {
      console.log('\n=== Fetching Audit Logs ===');
      
      const auditLogger = admin.getAuditLogger();
      if (!auditLogger) {
        return res.json({ message: 'Audit logging not enabled' });
      }

      const logs = await auditLogger.getRecentLogs({ limit: 20 });
      
      res.json({ 
        success: true, 
        count: logs.length,
        logs: logs.map(log => ({
          action: log.action,
          modelName: log.modelName,
          recordId: log.recordId,
          username: log.username,
          timestamp: log.timestamp
        }))
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/test/plugins', async (req, res) => {
    try {
      console.log('\n=== Listing Plugins ===');
      
      const pluginManager = admin.getPluginManager();
      const plugins = pluginManager.list();
      
      res.json({ 
        success: true, 
        count: plugins.length,
        plugins
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/test/performance', async (req, res) => {
    try {
      console.log('\n=== Testing Performance Guards ===');
      
      const performanceGuard = admin.get('performanceGuard');
      
      // Test pagination enforcement
      const query = { limit: 200 };
      try {
        performanceGuard.enforcePagination(query);
      } catch (error) {
        return res.json({
          success: true,
          message: 'Performance guard working',
          error: error.message
        });
      }
      
      res.json({ success: true, message: 'Performance guards active' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Start server
  const PORT = 3000;
  app.listen(PORT, () => {
    console.log(`\n✅ Server running on http://localhost:${PORT}\n`);
    console.log('Test endpoints:');
    console.log(`  - GET http://localhost:${PORT}/test/create-user`);
    console.log(`  - GET http://localhost:${PORT}/test/create-post`);
    console.log(`  - GET http://localhost:${PORT}/test/bulk-update`);
    console.log(`  - GET http://localhost:${PORT}/test/audit-logs`);
    console.log(`  - GET http://localhost:${PORT}/test/plugins`);
    console.log(`  - GET http://localhost:${PORT}/test/performance`);
    console.log('\nAdmin API:');
    console.log(`  - GET http://localhost:${PORT}/admin/api/models`);
    console.log(`  - GET http://localhost:${PORT}/admin/api/models/User`);
    console.log('\nFeatures enabled:');
    console.log('  ✅ Audit Logging');
    console.log('  ✅ Plugin System');
    console.log('  ✅ Performance Guards');
    console.log('  ✅ Rate Limiting');
    console.log('  ✅ Transaction Support');
  });
}

main().catch(console.error);
