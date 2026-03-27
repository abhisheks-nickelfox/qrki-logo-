/**
 * Plugin System Example
 * Demonstrates how to create and use plugins
 */

const { AdminCore } = require('../src');
const { SequelizeAdapter } = require('../src/adapters/orm');
const { Sequelize } = require('sequelize');
const { BasePlugin } = require('../src/plugins');

// Initialize Sequelize
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: ':memory:',
  logging: false
});

// Define a sample model
const User = sequelize.define('User', {
  name: Sequelize.STRING,
  email: Sequelize.STRING
});

/**
 * Example Plugin 1: Email Notification Plugin
 * Sends email notifications when users are created
 */
class EmailNotificationPlugin extends BasePlugin {
  constructor(options = {}) {
    super(options);
    this.name = 'email-notification';
    this.version = '1.0.0';
    this.apiVersion = '1.0';
    this.description = 'Sends email notifications on user creation';
    this.author = 'NodeForge Team';
  }

  async install(admin) {
    console.log('📧 Installing Email Notification Plugin...');

    // Subscribe to user creation events
    admin.on('User.create', async (data) => {
      console.log(`📧 Sending welcome email to ${data.record.email}`);
      // In real implementation, send actual email here
      await this.sendEmail(data.record.email, 'Welcome!');
    });

    console.log('✅ Email Notification Plugin installed');
  }

  async initialize(admin) {
    console.log('📧 Initializing Email Notification Plugin...');
    // Perform any initialization logic here
  }

  async destroy() {
    console.log('📧 Destroying Email Notification Plugin...');
    // Cleanup resources
  }

  async sendEmail(to, subject) {
    // Mock email sending
    console.log(`   Email sent to ${to}: ${subject}`);
  }
}

/**
 * Example Plugin 2: Audit Trail Plugin
 * Logs all operations to console
 */
class AuditTrailPlugin extends BasePlugin {
  constructor(options = {}) {
    super(options);
    this.name = 'audit-trail';
    this.version = '1.0.0';
    this.apiVersion = '1.0';
    this.description = 'Logs all CRUD operations';
    this.author = 'NodeForge Team';
  }

  async install(admin) {
    console.log('📝 Installing Audit Trail Plugin...');

    // Subscribe to all events
    admin.on('*.create', (data) => this.logOperation('CREATE', data));
    admin.on('*.update', (data) => this.logOperation('UPDATE', data));
    admin.on('*.delete', (data) => this.logOperation('DELETE', data));

    console.log('✅ Audit Trail Plugin installed');
  }

  logOperation(action, data) {
    console.log(`📝 [AUDIT] ${action} on ${data.record?.constructor?.name || 'Unknown'} by ${data.user?.username || 'system'}`);
  }
}

/**
 * Example Plugin 3: Data Validation Plugin
 * Validates data before operations
 */
class DataValidationPlugin extends BasePlugin {
  constructor(options = {}) {
    super(options);
    this.name = 'data-validation';
    this.version = '1.0.0';
    this.apiVersion = '1.0';
    this.description = 'Validates data before CRUD operations';
    this.author = 'NodeForge Team';
    this.rules = options.rules || {};
  }

  async install(admin) {
    console.log('✅ Installing Data Validation Plugin...');

    // Register validation hooks
    admin.registerHook('User', {
      beforeCreate: async (data) => {
        console.log('✅ Validating user data before create...');
        return this.validateEmail(data);
      },
      beforeUpdate: async (data) => {
        console.log('✅ Validating user data before update...');
        return this.validateEmail(data);
      }
    });

    console.log('✅ Data Validation Plugin installed');
  }

  validateEmail(data) {
    if (data.email && !data.email.includes('@')) {
      throw new Error('Invalid email format');
    }
    return data;
  }
}

async function main() {
  await sequelize.sync();

  // Initialize AdminCore
  console.log('\n=== Initializing AdminCore ===');
  const admin = new AdminCore();
  const adapter = new SequelizeAdapter(sequelize);
  admin.init(adapter);

  // Get plugin manager
  const pluginManager = admin.get('pluginManager');
  pluginManager.setAdmin(admin);

  // Example 1: Register Email Notification Plugin
  console.log('\n=== Example 1: Register Email Notification Plugin ===');
  const emailPlugin = new EmailNotificationPlugin();
  await pluginManager.use(emailPlugin);

  // Example 2: Register Audit Trail Plugin
  console.log('\n=== Example 2: Register Audit Trail Plugin ===');
  const auditPlugin = new AuditTrailPlugin();
  await pluginManager.use(auditPlugin);

  // Example 3: Register Data Validation Plugin
  console.log('\n=== Example 3: Register Data Validation Plugin ===');
  const validationPlugin = new DataValidationPlugin({
    rules: {
      email: 'required|email'
    }
  });
  await pluginManager.use(validationPlugin);

  // Example 4: Initialize all plugins
  console.log('\n=== Example 4: Initialize All Plugins ===');
  await pluginManager.initializeAll(admin);

  // Example 5: List all plugins
  console.log('\n=== Example 5: List All Plugins ===');
  const plugins = pluginManager.list();
  console.log(`Registered plugins: ${plugins.length}`);
  plugins.forEach(plugin => {
    console.log(`  - ${plugin.name} v${plugin.version} (API: ${plugin.apiVersion})`);
    console.log(`    ${plugin.description}`);
  });

  // Example 6: Test plugins by creating a user
  console.log('\n=== Example 6: Test Plugins (Create User) ===');
  const user = await User.create({
    name: 'Jane Doe',
    email: 'jane@example.com'
  });

  // Emit event to trigger plugins
  await admin.emit('User.create', {
    record: user,
    user: { username: 'admin' }
  });

  // Example 7: Get specific plugin
  console.log('\n=== Example 7: Get Specific Plugin ===');
  const emailPluginInstance = pluginManager.get('email-notification');
  console.log(`Found plugin: ${emailPluginInstance.name}`);

  // Example 8: Check if plugin exists
  console.log('\n=== Example 8: Check Plugin Existence ===');
  console.log(`Has email-notification: ${pluginManager.has('email-notification')}`);
  console.log(`Has non-existent: ${pluginManager.has('non-existent')}`);

  // Example 9: Unregister a plugin
  console.log('\n=== Example 9: Unregister Plugin ===');
  await pluginManager.unregister('audit-trail');
  console.log(`Plugins after unregister: ${pluginManager.count()}`);

  // Example 10: Destroy all plugins
  console.log('\n=== Example 10: Destroy All Plugins ===');
  await pluginManager.destroyAll();
  console.log(`Plugins after destroy: ${pluginManager.count()}`);

  console.log('\n✅ All plugin examples completed!');
}

main().catch(console.error);
