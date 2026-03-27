/**
 * NodeForge Admin - Bulk Actions Example
 * 
 * This example demonstrates how to use the bulk actions system
 * for bulk delete, bulk update, and custom bulk actions.
 */

const { AdminCore, SequelizeAdapter, BulkActionHandler, BulkActionRegistry } = require('../src');
const { Sequelize, DataTypes } = require('sequelize');

// Setup database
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
  role: DataTypes.STRING
});

async function main() {
  // Sync database
  await sequelize.sync();

  // Initialize admin
  const admin = new AdminCore();
  const adapter = new SequelizeAdapter(sequelize);
  admin.init(adapter);

  // Get services
  const bulkHandler = admin.get('bulkActionHandler');
  const bulkActionRegistry = admin.get('bulkActionRegistry');
  const configManager = admin.get('configManager');

  // Create test data
  const products = await Product.bulkCreate([
    { name: 'Product 1', price: 10, stock: 100, status: 'active', featured: false },
    { name: 'Product 2', price: 20, stock: 200, status: 'active', featured: false },
    { name: 'Product 3', price: 30, stock: 300, status: 'inactive', featured: false },
    { name: 'Product 4', price: 40, stock: 400, status: 'active', featured: false },
    { name: 'Product 5', price: 50, stock: 500, status: 'inactive', featured: false }
  ]);

  // Create test user
  const user = { id: 1, role: 'ADMIN' };

  console.log('\n=== Bulk Actions Example ===\n');

  // ============================================================================
  // 1. BULK DELETE
  // ============================================================================
  console.log('1. Bulk Delete Example');
  console.log('----------------------');

  const deleteIds = [products[0].id, products[1].id];
  const deleteResult = await bulkHandler.bulkDelete('Product', deleteIds, { user });

  console.log(`Successfully deleted: ${deleteResult.success} products`);
  console.log(`Failed: ${deleteResult.failed} products`);
  console.log(`Total attempted: ${deleteResult.total} products`);
  console.log('');

  // ============================================================================
  // 2. BULK UPDATE
  // ============================================================================
  console.log('2. Bulk Update Example');
  console.log('----------------------');

  const updateIds = [products[2].id, products[3].id];
  const updateData = { status: 'archived', featured: true };
  const updateResult = await bulkHandler.bulkUpdate('Product', updateIds, updateData, { user });

  console.log(`Successfully updated: ${updateResult.success} products`);
  console.log(`Failed: ${updateResult.failed} products`);
  console.log(`Total attempted: ${updateResult.total} products`);

  // Verify updates
  const updated = await Product.findAll({ where: { id: updateIds } });
  console.log('Updated products:', updated.map(p => ({
    id: p.id,
    name: p.name,
    status: p.status,
    featured: p.featured
  })));
  console.log('');

  // ============================================================================
  // 3. BULK UPDATE WITH FIELD NORMALIZATION
  // ============================================================================
  console.log('3. Bulk Update with Field Normalization');
  console.log('----------------------------------------');

  // Configure field normalization
  configManager.setConfig('Product', {
    fields: {
      name: {
        widget: 'text',
        options: { trim: true, transform: 'uppercase' }
      }
    }
  });

  const normalizeIds = [products[4].id];
  const normalizeData = { name: '  updated product  ' };
  await bulkHandler.bulkUpdate('Product', normalizeIds, normalizeData, { user });

  const normalized = await Product.findByPk(products[4].id);
  console.log('Normalized name:', normalized.name); // Should be 'UPDATED PRODUCT'
  console.log('');

  // ============================================================================
  // 4. CUSTOM BULK ACTION
  // ============================================================================
  console.log('4. Custom Bulk Action Example');
  console.log('------------------------------');

  // Register custom bulk action
  bulkActionRegistry.register('Product', 'mark-featured', {
    label: 'Mark as Featured',
    handler: async (ids, context, container) => {
      const adapter = container.resolve('ormAdapter');
      const modelRegistry = container.resolve('modelRegistry');
      const model = modelRegistry.getModel('Product');

      let updated = 0;
      for (const id of ids) {
        await adapter.update(model, id, { featured: true });
        updated++;
      }

      return { updated };
    },
    permission: 'update',
    confirm: true,
    confirmMessage: 'Are you sure you want to mark these products as featured?'
  });

  // Execute custom action
  const customIds = [products[2].id, products[3].id];
  const customResult = await bulkHandler.executeCustomAction(
    'Product',
    'mark-featured',
    customIds,
    { user }
  );

  console.log(`Custom action updated ${customResult.updated} products`);

  // Verify
  const featured = await Product.findAll({ where: { id: customIds } });
  console.log('Featured products:', featured.map(p => ({
    id: p.id,
    name: p.name,
    featured: p.featured
  })));
  console.log('');

  // ============================================================================
  // 5. BULK ACTION WITH HOOKS
  // ============================================================================
  console.log('5. Bulk Action with Hooks');
  console.log('-------------------------');

  const hookManager = admin.get('hookManager');

  // Register hooks
  hookManager.register('Product', {
    beforeUpdate: async (ctx) => {
      console.log(`  beforeUpdate hook: Product ${ctx.params.id}`);
      // Add audit timestamp
      ctx.data.updatedBy = ctx.user?.id || 'system';
    },
    afterUpdate: async (ctx) => {
      console.log(`  afterUpdate hook: Product ${ctx.result.id} updated`);
      // Could send notification, update search index, etc.
    }
  });

  // Bulk update with hooks
  const hookIds = [products[2].id];
  const hookData = { status: 'active' };
  await bulkHandler.bulkUpdate('Product', hookIds, hookData, { user });

  console.log('Hooks executed for each record');
  console.log('');

  // ============================================================================
  // 6. ERROR HANDLING
  // ============================================================================
  console.log('6. Error Handling Example');
  console.log('-------------------------');

  // Try to update with invalid IDs
  const mixedIds = [products[2].id, 99999]; // 99999 doesn't exist
  const errorResult = await bulkHandler.bulkUpdate('Product', mixedIds, { status: 'test' }, { user });

  console.log(`Successfully updated: ${errorResult.success}`);
  console.log(`Failed: ${errorResult.failed}`);
  console.log(`Total attempted: ${errorResult.total}`);
  if (errorResult.errors.length > 0) {
    console.log('Error details:', errorResult.errors);
  }
  console.log('');

  // ============================================================================
  // 7. BULK ACTION METADATA
  // ============================================================================
  console.log('7. Bulk Action Metadata');
  console.log('-----------------------');

  const metadata = bulkActionRegistry.getMetadata('Product', 'mark-featured');
  console.log('Action metadata:', {
    name: metadata.name,
    label: metadata.label,
    permission: metadata.permission,
    confirm: metadata.confirm,
    confirmMessage: metadata.confirmMessage
  });
  console.log('');

  // ============================================================================
  // 8. CONFIGURATION
  // ============================================================================
  console.log('8. Configuration Example');
  console.log('------------------------');

  console.log('Max bulk size:', bulkHandler.getMaxBulkSize());

  // Set custom limit
  bulkHandler.setMaxBulkSize(500);
  console.log('Updated max bulk size:', bulkHandler.getMaxBulkSize());
  console.log('');

  // ============================================================================
  // 9. REGISTER BULK ACTIONS VIA CONFIGURATION
  // ============================================================================
  console.log('9. Register Bulk Actions via Configuration');
  console.log('-------------------------------------------');

  configManager.setConfig('Product', {
    bulkActions: {
      'export-csv': {
        label: 'Export to CSV',
        handler: async (ids, context, container) => {
          // Simulate CSV export
          console.log(`  Exporting ${ids.length} products to CSV...`);
          return { exported: ids.length, format: 'csv' };
        },
        permission: 'view'
      },
      'send-notification': {
        label: 'Send Notification',
        handler: async (ids, context, container) => {
          // Simulate notification
          console.log(`  Sending notifications for ${ids.length} products...`);
          return { sent: ids.length };
        },
        permission: 'update',
        confirm: true,
        confirmMessage: 'Send notifications to customers about these products?'
      }
    }
  });

  // Register actions from config
  const config = configManager.getConfig('Product');
  for (const [actionName, action] of Object.entries(config.bulkActions)) {
    bulkActionRegistry.register('Product', actionName, action);
  }

  // List all registered actions
  const allActions = bulkActionRegistry.getAll('Product');
  console.log('Registered bulk actions:', allActions);

  // Execute configured action
  const exportResult = await bulkHandler.executeCustomAction(
    'Product',
    'export-csv',
    [products[2].id, products[3].id],
    { user }
  );
  console.log('Export result:', exportResult);
  console.log('');

  console.log('=== Example Complete ===\n');

  // Cleanup
  await sequelize.close();
}

// Run example
main().catch(console.error);
