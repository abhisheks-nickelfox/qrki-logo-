/**
 * Admin Configuration
 */

const { AdminCore, SequelizeAdapter, PermissionEngine } = require('../../src');
const { sequelize } = require('../models');

// Import model configurations
const userConfig = require('./configs/user.config');
const categoryConfig = require('./configs/category.config');
const productConfig = require('./configs/product.config');
const orderConfig = require('./configs/order.config');
const supplierConfig = require('./configs/supplier.config');

/**
 * Initialize NodeForge Admin
 */
async function initializeAdmin() {
  // Create admin instance
  const admin = new AdminCore({
    basePath: '/admin',
    performance: {
      maxPageSize: 100,
      defaultPageSize: 20
    }
  });

  // Initialize with Sequelize adapter
  const adapter = new SequelizeAdapter(sequelize);
  await admin.init(adapter);

  // Register permission engine
  const permissionEngine = new PermissionEngine();
  admin.container.instance('permissionEngine', permissionEngine);

  // Apply model configurations
  const configManager = admin.get('configManager');
  configManager.setConfig('User', userConfig);
  configManager.setConfig('Category', categoryConfig);
  configManager.setConfig('Product', productConfig);
  configManager.setConfig('Order', orderConfig);
  configManager.setConfig('Supplier', supplierConfig);

  // Register global event listeners
  admin.on('after:create', async (ctx) => {
    console.log(`[ADMIN] Created ${ctx.model}:`, ctx.result.id);
  });

  admin.on('after:update', async (ctx) => {
    console.log(`[ADMIN] Updated ${ctx.model}:`, ctx.params.id);
  });

  admin.on('after:delete', async (ctx) => {
    console.log(`[ADMIN] Deleted ${ctx.model}:`, ctx.params.id);
  });

  return admin;
}

module.exports = { initializeAdmin };
