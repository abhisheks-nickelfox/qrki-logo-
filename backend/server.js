/**
 * NodeForge Admin Test Server with Automatic Authentication
 * Clean setup using framework's built-in authentication system
 */

require('dotenv').config();
const express = require('express');
const { AdminCore, SequelizeAdapter, PermissionEngine, ExpressAdapter } = require('./nodeforge-admin/src');

const sequelize = require('./src/database');

// Load models to ensure they're registered with Sequelize
const { AdminUser } = require('./src/models');

// Load services
const { collegeService, userService } = require('./src/services');

// Initialize Express
const app = express();
app.use(express.json());

// JWT Secret (change this in production!)
const JWT_SECRET = process.env.JWT_SECRET || 'nodeforge-admin-secret-change-in-production';

// Initialize admin with automatic authentication
async function initializeAdmin() {
  const admin = new AdminCore({
    basePath: '/admin',
    performance: {
      maxPageSize: 200,
      defaultPageSize: 100  // Increased from 20 to 100 to show more items per page
    },
    auth: {
      enabled: true,
      jwtSecret: JWT_SECRET,
      userModel: AdminUser,
      initialAdmin: {
        username: 'admin',
        password: 'admin123',
        email: 'admin@example.com',
        role: 'SUPER_ADMIN'
      }
    }
  });

  // Initialize with Sequelize adapter - framework auto-discovers all models
  const adapter = new SequelizeAdapter(sequelize);
  await admin.init(adapter);

  // Register Cloudinary storage adapter
  const { CloudinaryStorageAdapter } = require('./nodeforge-admin/src/storage');
  const cloudinaryAdapter = new CloudinaryStorageAdapter({
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
    folder: 'college-logos'
  });
  admin.configureStorage('cloudinary', cloudinaryAdapter);

  // Add password hashing hook for AdminUser
  const bcrypt = require('bcrypt');
  console.log('🔧 Registering password hashing hooks for AdminUser...');
  admin.registerHook('AdminUser', {
    beforeCreate: async (ctx) => {
      console.log('🪝 beforeCreate hook called for AdminUser');
      console.log('   Data received:', JSON.stringify(ctx.data));
      // Hash password if it's being set
      if (ctx.data.password) {
        console.log('   Hashing password...');
        ctx.data.password = await bcrypt.hash(ctx.data.password, 10);
        console.log('   Password hashed successfully');
      }
      return ctx.data;
    },
    beforeUpdate: async (ctx) => {
      console.log('🪝 beforeUpdate hook called for AdminUser');
      console.log('   Data received:', JSON.stringify(ctx.data));
      // Hash password if it's being changed
      if (ctx.data.password) {
        console.log('   Hashing password...');
        ctx.data.password = await bcrypt.hash(ctx.data.password, 10);
        console.log('   Password hashed successfully');
      }
      return ctx.data;
    }
  });
  console.log('✓ Password hashing hooks registered');

  // Add auto-approval hook for College logo uploads
  console.log('🔧 Registering logo auto-approval hooks for College...');
  admin.registerHook('College', {
    beforeCreate: async (ctx) => {
      console.log('🪝 beforeCreate hook called for College');
      // If logo is being uploaded, auto-approve it
      if (ctx.data.logoUrl) {
        console.log('   Logo detected, auto-approving...');
        ctx.data.logoApproved = true;
        ctx.data.logoApprovedAt = new Date();
        ctx.data.logoApprovedBy = ctx.user?.id || 1; // Get from auth context
        ctx.data.logoStatus = 'manual';
        console.log('   Logo auto-approved');
      }
      return ctx.data;
    },
    beforeUpdate: async (ctx) => {
      console.log('🪝 beforeUpdate hook called for College');
      // If logo is being uploaded/changed, auto-approve it
      if (ctx.data.logoUrl && ctx.data.logoUrl !== ctx.instance?.logoUrl) {
        console.log('   Logo changed, auto-approving...');
        ctx.data.logoApproved = true;
        ctx.data.logoApprovedAt = new Date();
        ctx.data.logoApprovedBy = ctx.user?.id || 1; // Get from auth context
        ctx.data.logoStatus = 'manual';
        console.log('   Logo auto-approved');
      }
      return ctx.data;
    }
  });
  console.log('✓ Logo auto-approval hooks registered');

  // Configure AdminUser model for better admin experience
  admin.configureModel('AdminUser', {
    listDisplay: ['username', 'email', 'role', 'active', 'lastLogin'],
    searchFields: ['username', 'email'],
    filterFields: ['role', 'active'],
    sortableFields: ['username', 'email', 'lastLogin', 'createdAt'],
    labels: {
      singular: 'Admin User',
      plural: 'Admin Users',
      fields: {
        username: 'Username',
        email: 'Email Address',
        role: 'Role',
        active: 'Active Status',
        lastLogin: 'Last Login'
      }
    }
  });

  // Configure User model (website users)
  admin.configureModel('User', {
    listDisplay: ['name', 'email', 'createdAt'],
    searchFields: ['name', 'email'],
    sortableFields: ['name', 'email', 'createdAt'],
    labels: {
      singular: 'User',
      plural: 'Users',
      fields: {
        name: 'Name',
        email: 'Email Address'
      }
    }
  });

  // Configure College model with logo upload support using Cloudinary
  admin.configureModel('College', {
    // Show important fields including approval status in list view
    listDisplay: ['name', 'domain', 'logoUrl', 'logoStatus', 'logoApproved', 'isActive'],
    searchFields: ['name', 'domain', 'fullDomain'],
    filterFields: ['logoStatus', 'logoApproved', 'isActive'],
    sortableFields: ['name', 'domain', 'logoApprovedAt', 'createdAt'],
    
    // Hide internal technical fields (auto-managed by system)
    hiddenFields: ['logoUploadedBy', 'logoLastChecked', 'fullDomain'],
    
    // Make internal fields and approval fields readonly (auto-managed by system)
    readonlyFields: ['logoUploadedBy', 'logoLastChecked', 'logoStatus', 'logoUrlKey', 'logoApproved', 'logoApprovedAt', 'logoApprovedBy'],
    
    // Configure logo field as file upload with Cloudinary
    fields: {
      logoUrl: {
        widget: 'file',
        type: 'file',
        storage: 'cloudinary',
        maxSize: 5 * 1024 * 1024, // 5MB
        accept: ['image/jpeg', 'image/png', 'image/svg+xml', 'image/webp'],
        label: 'College Logo',
        helpText: 'Upload college logo (will be automatically approved as "manual" status)'
      }
    },
    
    labels: {
      singular: 'College',
      plural: 'Colleges',
      fields: {
        name: 'Collage Name',
        domain: 'Domain',
        fullDomain: 'Full Domain',
        logoUrl: 'Logo',
        logoStatus: 'Logo Status',
        logoApproved: 'Logo Approved',
        logoApprovedAt: 'Approved At',
        logoApprovedBy: 'Approved By',
        isActive: 'Active'
      }
    }
  });

  // Manually register the file field for College.logoUrl with Cloudinary
  admin.configureFileField('College', 'logoUrl', {
    storage: 'cloudinary',
    maxSize: 5 * 1024 * 1024,
    accept: ['image/jpeg', 'image/png', 'image/svg+xml', 'image/webp'],
    label: 'College Logo',
    cloudinary: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
      apiSecret: process.env.CLOUDINARY_API_SECRET,
      folder: 'college-logos'
    }
  });

  // Enable role-based permissions with special rules for AdminUser
  const permissionEngine = new PermissionEngine({ 
    enabled: true,
    roles: {
      SUPER_ADMIN: {
        permissions: ['view', 'create', 'update', 'delete'],
        models: '*' // All models including AdminUser
      },
      ADMIN: {
        permissions: ['view', 'create', 'update', 'delete'],
        models: '*', // All models EXCEPT AdminUser
        excludeModels: ['AdminUser'] // Cannot manage admin users
      },
      EDITOR: {
        permissions: ['view', 'create', 'update'],
        models: '*',
        excludeModels: ['AdminUser'] // Cannot manage admin users
      },
      VIEWER: {
        permissions: ['view'],
        models: '*',
        excludeModels: ['AdminUser'] // Cannot view admin users
      }
    }
  });
  admin.container.instance('permissionEngine', permissionEngine);

  return admin;
}

// Start server
async function start() {
  try {
    console.log('🚀 Starting NodeForge Admin Server with Automatic Authentication...');
    
    // Test database connection first
    const { testConnection } = require('./src/database');
    const connected = await testConnection();
    if (!connected) {
      console.error('❌ Database connection failed. Please check your configuration.');
      process.exit(1);
    }
    
    // Sync database
    await sequelize.sync();
    console.log('✓ Database synced successfully');
    
    // Initialize admin - framework handles auth automatically!
    const admin = await initializeAdmin();
    console.log('✓ Admin initialized with automatic authentication');
    
    // User login endpoint (creates user if doesn't exist)
    app.post('/api/users/login', async (req, res) => {
      try {
        const { name, email } = req.body;
        
        if (!email || !name) {
          return res.status(400).json({
            success: false,
            error: 'Name and email are required'
          });
        }
        
        // Create or get user (with college association)
        const user = await userService.createOrGetUser({ name, email });
        
        // Get user with college info
        const userWithCollege = await userService.getUserWithCollege(user.id);
        
        res.json({
          success: true,
          message: 'Login successful',
          user: userWithCollege
        });
      } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
          success: false,
          error: error.message || 'Login failed'
        });
      }
    });
    
    // Get user by email
    app.get('/api/users/by-email/:email', async (req, res) => {
      try {
        const user = await userService.getUserByEmail(req.params.email);
        
        if (!user) {
          return res.status(404).json({
            success: false,
            error: 'User not found'
          });
        }
        
        const userWithCollege = await userService.getUserWithCollege(user.id);
        
        res.json({
          success: true,
          user: userWithCollege
        });
      } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to get user information'
        });
      }
    });
    
    // College endpoints
    const collegeRoutes = require('./src/routes/collegeRoutes')(collegeService);
    app.use('/api/colleges', collegeRoutes);
    
    // Webhook endpoints
    const webhookRoutes = require('./src/routes/webhookRoutes')(userService, collegeService, require('./src/services').domainExtractorService);
    app.use('/api/webhook', webhookRoutes);
    
    // Legacy endpoint for backward compatibility
    app.get('/api/colleges/by-domain/:domain', async (req, res) => {
      try {
        const college = await collegeService.getCollegeByDomain(req.params.domain);
        
        if (!college) {
          return res.status(404).json({
            success: false,
            error: 'College not found'
          });
        }
        
        res.json({
          success: true,
          college: {
            id: college.id,
            name: college.name,
            domain: college.domain,
            fullDomain: college.fullDomain,
            logoUrl: college.logoUrl,
            logoStatus: college.logoStatus
          }
        });
      } catch (error) {
        console.error('Get college error:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to get college information'
        });
      }
    });
    
    // Create custom admin endpoints router (must be mounted BEFORE framework routes)
    const customAdminRouter = express.Router();
    
    // Add CORS middleware to custom router
    customAdminRouter.use((req, res, next) => {
      res.header('Access-Control-Allow-Origin', '*');
      res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      
      if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
      }
      
      next();
    });
    
    // Get auth middleware from admin
    const authMiddleware = admin.get('authMiddleware');
    
    // Custom endpoint: Get pending approval colleges (MUST come before /:id routes)
    customAdminRouter.get('/colleges/pending-approval', authMiddleware.authenticate(), async (req, res) => {
      try {
        const colleges = await collegeService.getPendingApprovalColleges();
        
        res.json({
          success: true,
          data: colleges,
          count: colleges.length
        });
      } catch (error) {
        console.error('Get pending approval error:', error);
        res.status(500).json({
          success: false,
          error: error.message
        });
      }
    });
    
    // Custom endpoint: Approve college logo
    customAdminRouter.post('/colleges/:id/approve-logo', authMiddleware.authenticate(), async (req, res) => {
      try {
        const collegeId = parseInt(req.params.id);
        const adminUserId = req.user?.id || 1; // Get from auth token
        
        const college = await collegeService.approveCollegeLogo(collegeId, adminUserId);
        
        res.json({
          success: true,
          message: 'Logo approved successfully',
          data: college
        });
      } catch (error) {
        console.error('Approve logo error:', error);
        res.status(500).json({
          success: false,
          error: error.message
        });
      }
    });
    
    // Custom endpoint: Reject college logo
    customAdminRouter.post('/colleges/:id/reject-logo', authMiddleware.authenticate(), async (req, res) => {
      try {
        const collegeId = parseInt(req.params.id);
        const adminUserId = req.user?.id || 1; // Get from auth token
        
        const college = await collegeService.rejectCollegeLogo(collegeId, adminUserId);
        
        res.json({
          success: true,
          message: 'Logo rejected successfully',
          data: college
        });
      } catch (error) {
        console.error('Reject logo error:', error);
        res.status(500).json({
          success: false,
          error: error.message
        });
      }
    });
    
    // Mount custom admin routes FIRST (so they match before framework's /:id routes)
    app.use('/api/admin', customAdminRouter);
    
    // Create Express adapter and routes - framework handles all API endpoints AND auth!
    const expressAdapter = new ExpressAdapter(admin, { cors: true });
    const adminRouter = expressAdapter.createRouter(express);
    
    // Mount framework admin routes AFTER custom routes
    app.use('/api/admin', adminRouter);
    
    // Optional: Seed data endpoint
    app.post('/seed', async (req, res) => {
      try {
        const { seedData } = require('./src/seed/seedData');
        await seedData();
        res.json({ message: 'Database seeded successfully' });
      } catch (error) {
        console.error('Seed error:', error);
        res.status(500).json({ error: 'Failed to seed database', details: error.message });
      }
    });
    
    // UI Configuration endpoint - provides frontend config
    app.get('/api/admin/config', (req, res) => {
      res.json({
        ui: {
          showDashboard: process.env.SHOW_DASHBOARD !== 'false', // Default: true
          defaultRoute: process.env.SHOW_DASHBOARD === 'false' ? '/models' : '/'
        }
      });
    });
    
    // Root endpoint with authentication info
    app.get('/', (req, res) => {
      res.json({
        message: 'NodeForge Admin Server with Automatic Authentication',
        version: '1.0.0',
        authentication: {
          enabled: true,
          automatic: true,
          endpoints: {
            login: 'POST /api/admin/auth/login',
            logout: 'POST /api/admin/auth/logout',
            me: 'GET /api/admin/auth/me',
            changePassword: 'POST /api/admin/auth/change-password'
          }
        },
        ui: {
          url: 'http://localhost:5173',
          note: 'Start the UI server with: cd nodeforge-admin/packages/nodeforge-admin-ui && npm run dev',
          showDashboard: process.env.SHOW_DASHBOARD !== 'false'
        },
        endpoints: {
          admin: '/api/admin',
          schema: '/api/admin/schema',
          health: '/api/admin/health',
          config: '/api/admin/config'
        },
        defaultCredentials: {
          username: 'admin',
          password: 'admin123',
          note: 'Use these credentials in the UI login page'
        }
      });
    });
    
    // Framework error handler
    const errorHandler = admin.get('errorHandler');
    app.use(errorHandler.middleware());
    
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`\n✅ NodeForge Admin Backend Server Running!`);
      console.log(`📍 Backend API: http://localhost:${PORT}`);
      console.log(`🌐 Network Access: http://YOUR_IP:${PORT} (replace YOUR_IP with your computer's IP)`);
      console.log(`📚 Admin API: http://localhost:${PORT}/api/admin`);
      console.log(`📊 Schema: http://localhost:${PORT}/api/admin/schema`);
      console.log(`🏥 Health: http://localhost:${PORT}/api/admin/health`);
      console.log(`\n🔑 Authentication: AUTOMATIC (Framework-managed)`);
      console.log(`   • Admin Login:  POST http://localhost:${PORT}/api/admin/auth/login`);
      console.log(`   • Admin Logout: POST http://localhost:${PORT}/api/admin/auth/logout`);
      console.log(`   • Admin Me:     GET  http://localhost:${PORT}/api/admin/auth/me`);
      console.log(`\n👤 User Endpoints:`);
      console.log(`   • Login:        POST http://localhost:${PORT}/api/users/login`);
      console.log(`   • By Email:     GET  http://localhost:${PORT}/api/users/by-email/:email`);
      console.log(`\n🏫 College Endpoints:`);
      console.log(`   • By Domain:    GET  http://localhost:${PORT}/api/colleges/by-domain/:domain`);
      console.log(`\n🎨 Admin UI (Start separately):`);
      console.log(`   cd nodeforge-admin/packages/nodeforge-admin-ui`);
      console.log(`   npm run dev`);
      console.log(`   Then visit: http://localhost:5173`);
      console.log(`\n🔐 Default Admin Credentials:`);
      console.log(`   Username: admin`);
      console.log(`   Password: admin123`);
      console.log(`   ⚠️  Change password after first login!`);
      console.log(`\n🎯 Framework Features:`);
      console.log(`   • AUTOMATIC JWT authentication`);
      console.log(`   • AUTOMATIC route protection`);
      console.log(`   • AUTOMATIC initial admin creation`);
      console.log(`   • Role-based access control (SUPER_ADMIN, ADMIN, EDITOR, VIEWER)`);
      console.log(`   • React UI with built-in login/logout`);
      console.log(`   • Zero boilerplate code!`);
    });
    
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();