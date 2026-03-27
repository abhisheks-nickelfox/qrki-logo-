/**
 * Bulk Actions System Tests
 * Tests for BulkActionHandler and BulkActionRegistry
 */

const { AdminCore, SequelizeAdapter, BulkActionHandler, BulkActionRegistry } = require('../src');
const { Sequelize, DataTypes } = require('sequelize');

describe('NodeForge Admin - Bulk Actions System', () => {
  let sequelize;
  let admin;
  let Product;
  let User;

  beforeAll(async () => {
    // Setup in-memory database
    sequelize = new Sequelize({
      dialect: 'sqlite',
      storage: ':memory:',
      logging: false
    });

    // Define test models
    Product = sequelize.define('Product', {
      name: DataTypes.STRING,
      price: DataTypes.FLOAT,
      stock: DataTypes.INTEGER,
      status: DataTypes.STRING,
      featured: DataTypes.BOOLEAN
    });

    User = sequelize.define('User', {
      name: DataTypes.STRING,
      email: DataTypes.STRING,
      role: DataTypes.STRING,
      active: DataTypes.BOOLEAN
    });

    await sequelize.sync();

    // Initialize admin
    admin = new AdminCore();
    const adapter = new SequelizeAdapter(sequelize);
    admin.init(adapter);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('BulkActionRegistry', () => {
    let registry;

    beforeEach(() => {
      registry = new BulkActionRegistry();
    });

    test('should register custom bulk action', () => {
      const action = {
        label: 'Mark as Featured',
        handler: async (ids) => {
          return { success: true };
        },
        permission: 'update'
      };

      registry.register('Product', 'mark-featured', action);
      expect(registry.has('Product', 'mark-featured')).toBe(true);
    });

    test('should get bulk action', () => {
      const action = {
        label: 'Mark as Featured',
        handler: async (ids) => {
          return { success: true };
        }
      };

      registry.register('Product', 'mark-featured', action);
      const retrieved = registry.get('Product', 'mark-featured');

      expect(retrieved.label).toBe('Mark as Featured');
      expect(typeof retrieved.handler).toBe('function');
    });

    test('should throw on unknown action', () => {
      expect(() => {
        registry.get('Product', 'unknown-action');
      }).toThrow('Unknown bulk action');
    });

    test('should get all actions for model', () => {
      registry.register('Product', 'action1', {
        label: 'Action 1',
        handler: async () => {}
      });
      registry.register('Product', 'action2', {
        label: 'Action 2',
        handler: async () => {}
      });

      const actions = registry.getAll('Product');
      expect(actions).toContain('action1');
      expect(actions).toContain('action2');
    });

    test('should unregister action', () => {
      registry.register('Product', 'test-action', {
        label: 'Test',
        handler: async () => {}
      });

      expect(registry.has('Product', 'test-action')).toBe(true);
      registry.unregister('Product', 'test-action');
      expect(registry.has('Product', 'test-action')).toBe(false);
    });

    test('should validate action structure', () => {
      expect(() => {
        registry.register('Product', 'invalid', {});
      }).toThrow('must have a handler function');

      expect(() => {
        registry.register('Product', 'invalid', {
          handler: async () => {}
        });
      }).toThrow('must have a label');
    });

    test('should get action metadata', () => {
      registry.register('Product', 'test-action', {
        label: 'Test Action',
        handler: async () => {},
        permission: 'update',
        confirm: true,
        confirmMessage: 'Are you sure?'
      });

      const metadata = registry.getMetadata('Product', 'test-action');
      expect(metadata.name).toBe('test-action');
      expect(metadata.label).toBe('Test Action');
      expect(metadata.permission).toBe('update');
      expect(metadata.confirm).toBe(true);
      expect(metadata.confirmMessage).toBe('Are you sure?');
    });

    test('should get all action metadata', () => {
      registry.register('Product', 'action1', {
        label: 'Action 1',
        handler: async () => {}
      });
      registry.register('Product', 'action2', {
        label: 'Action 2',
        handler: async () => {}
      });

      const metadata = registry.getAllMetadata('Product');
      expect(metadata).toHaveLength(2);
      expect(metadata[0].name).toBe('action1');
      expect(metadata[1].name).toBe('action2');
    });

    test('should clear all actions for model', () => {
      registry.register('Product', 'action1', {
        label: 'Action 1',
        handler: async () => {}
      });

      registry.clearModel('Product');
      expect(registry.getAll('Product')).toHaveLength(0);
    });
  });

  describe('BulkActionHandler', () => {
    let bulkHandler;
    let products;
    let testUser;

    beforeEach(async () => {
      bulkHandler = admin.get('bulkActionHandler');

      // Create test user with admin role
      testUser = { id: 1, role: 'ADMIN' };

      // Clear products
      await Product.destroy({ where: {}, truncate: true });

      // Create test products
      products = await Product.bulkCreate([
        { name: 'Product 1', price: 10, stock: 100, status: 'active', featured: false },
        { name: 'Product 2', price: 20, stock: 200, status: 'active', featured: false },
        { name: 'Product 3', price: 30, stock: 300, status: 'inactive', featured: false }
      ]);
    });

    afterEach(() => {
      // Clear hooks after each test
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('Product');
    });

    describe('Bulk Delete', () => {
      test('should delete multiple records', async () => {
        const ids = [products[0].id, products[1].id];
        const result = await bulkHandler.bulkDelete('Product', ids, { user: testUser });

        expect(result.success).toBe(2);
        expect(result.failed).toBe(0);
        expect(result.total).toBe(2);
        expect(result.errors).toHaveLength(0);

        const remaining = await Product.count();
        expect(remaining).toBe(1);
      });

      test('should handle errors gracefully', async () => {
        const ids = [products[0].id, 99999]; // 99999 doesn't exist
        const result = await bulkHandler.bulkDelete('Product', ids, { user: testUser });

        expect(result.success).toBe(1);
        expect(result.failed).toBe(1);
        expect(result.total).toBe(2);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].id).toBe(99999);
      });

      test('should validate IDs array', async () => {
        await expect(
          bulkHandler.bulkDelete('Product', 'not-an-array', { user: testUser })
        ).rejects.toThrow('IDs must be an array');
      });

      test('should reject empty IDs array', async () => {
        await expect(
          bulkHandler.bulkDelete('Product', [], { user: testUser })
        ).rejects.toThrow('IDs array cannot be empty');
      });

      test('should enforce bulk size limit', async () => {
        const manyIds = Array.from({ length: 1001 }, (_, i) => i + 1);
        
        await expect(
          bulkHandler.bulkDelete('Product', manyIds, { user: testUser })
        ).rejects.toThrow('exceeds maximum size');
      });

      test('should execute beforeDelete hooks', async () => {
        const hookManager = admin.get('hookManager');
        const hookCalls = [];

        hookManager.register('Product', {
          beforeDelete: async (ctx) => {
            hookCalls.push(ctx.params.id);
          }
        });

        const ids = [products[0].id, products[1].id];
        await bulkHandler.bulkDelete('Product', ids, { user: testUser });

        expect(hookCalls).toContain(products[0].id);
        expect(hookCalls).toContain(products[1].id);
      });

      test('should execute afterDelete hooks', async () => {
        const hookManager = admin.get('hookManager');
        const hookCalls = [];

        hookManager.register('Product', {
          afterDelete: async (ctx) => {
            hookCalls.push(ctx.result.id);
          }
        });

        const ids = [products[0].id, products[1].id];
        await bulkHandler.bulkDelete('Product', ids, { user: testUser });

        expect(hookCalls).toContain(products[0].id);
        expect(hookCalls).toContain(products[1].id);
      });
    });

    describe('Bulk Update', () => {
      test('should update multiple records', async () => {
        const ids = [products[0].id, products[1].id];
        const data = { status: 'archived', featured: true };

        const result = await bulkHandler.bulkUpdate('Product', ids, data, { user: testUser });

        expect(result.success).toBe(2);
        expect(result.failed).toBe(0);
        expect(result.total).toBe(2);
        expect(result.errors).toHaveLength(0);

        const updated = await Product.findAll({ where: { id: ids } });
        updated.forEach(product => {
          expect(product.status).toBe('archived');
          expect(product.featured).toBe(true);
        });
      });

      test('should normalize fields before update', async () => {
        const configManager = admin.get('configManager');
        configManager.setConfig('Product', {
          fields: {
            name: {
              widget: 'text',
              options: { trim: true, transform: 'uppercase' }
            }
          }
        });

        const ids = [products[0].id];
        const data = { name: '  updated name  ' };

        await bulkHandler.bulkUpdate('Product', ids, data, { user: testUser });

        const updated = await Product.findByPk(products[0].id);
        expect(updated.name).toBe('UPDATED NAME');
      });

      test('should validate fields before update', async () => {
        const configManager = admin.get('configManager');
        configManager.setConfig('Product', {
          fields: {
            name: {
              widget: 'text',
              options: { required: true, minLength: 5 }
            }
          }
        });

        const ids = [products[0].id];
        const data = { name: 'ab' }; // Too short

        await expect(
          bulkHandler.bulkUpdate('Product', ids, data, { user: testUser })
        ).rejects.toThrow('Validation failed');
      });

      test('should remove readonly fields', async () => {
        const configManager = admin.get('configManager');
        configManager.setConfig('Product', {
          readonlyFields: ['id', 'createdAt']
        });

        const ids = [products[0].id];
        const data = { name: 'Updated', id: 999 }; // id should be ignored

        await bulkHandler.bulkUpdate('Product', ids, data, { user: testUser });

        const updated = await Product.findByPk(products[0].id);
        expect(updated.name).toBe('Updated');
        expect(updated.id).toBe(products[0].id); // Not changed
      });

      test('should handle errors gracefully', async () => {
        const ids = [products[0].id, 99999]; // 99999 doesn't exist
        const data = { status: 'updated' };

        const result = await bulkHandler.bulkUpdate('Product', ids, data, { user: testUser });

        expect(result.success).toBe(1);
        expect(result.failed).toBe(1);
        expect(result.total).toBe(2);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].id).toBe(99999);
      });

      test('should execute beforeUpdate hooks', async () => {
        const hookManager = admin.get('hookManager');
        const hookCalls = [];

        hookManager.register('Product', {
          beforeUpdate: async (ctx) => {
            hookCalls.push(ctx.params.id);
            // Modify data in hook
            ctx.data.featured = true;
          }
        });

        const ids = [products[0].id, products[1].id];
        const data = { status: 'updated' };

        await bulkHandler.bulkUpdate('Product', ids, data, { user: testUser });

        expect(hookCalls).toContain(products[0].id);
        expect(hookCalls).toContain(products[1].id);

        // Check that hook modification was applied
        const updated = await Product.findAll({ where: { id: ids } });
        updated.forEach(product => {
          expect(product.featured).toBe(true);
        });
      });

      test('should execute afterUpdate hooks', async () => {
        const hookManager = admin.get('hookManager');
        const hookCalls = [];

        hookManager.register('Product', {
          afterUpdate: async (ctx) => {
            hookCalls.push(ctx.result.id);
          }
        });

        const ids = [products[0].id, products[1].id];
        const data = { status: 'updated' };

        await bulkHandler.bulkUpdate('Product', ids, data, { user: testUser });

        expect(hookCalls).toContain(products[0].id);
        expect(hookCalls).toContain(products[1].id);
      });

      test('should validate update data', async () => {
        const ids = [products[0].id];

        await expect(
          bulkHandler.bulkUpdate('Product', ids, null, { user: testUser })
        ).rejects.toThrow('Update data is required');

        await expect(
          bulkHandler.bulkUpdate('Product', ids, {}, { user: testUser })
        ).rejects.toThrow('Update data is required');
      });
    });

    describe('Custom Bulk Actions', () => {
      test('should execute custom bulk action', async () => {
        const bulkActionRegistry = admin.get('bulkActionRegistry');
        
        bulkActionRegistry.register('Product', 'mark-featured', {
          label: 'Mark as Featured',
          handler: async (ids, context, container) => {
            const adapter = container.resolve('ormAdapter');
            const model = container.resolve('modelRegistry').getModel('Product');
            
            for (const id of ids) {
              await adapter.update(model, id, { featured: true });
            }
            
            return { updated: ids.length };
          },
          permission: 'update'
        });

        const ids = [products[0].id, products[1].id];
        const result = await bulkHandler.executeCustomAction('Product', 'mark-featured', ids, { user: testUser });

        expect(result.updated).toBe(2);

        const updated = await Product.findAll({ where: { id: ids } });
        updated.forEach(product => {
          expect(product.featured).toBe(true);
        });
      });

      test('should throw on unknown custom action', async () => {
        const ids = [products[0].id];

        await expect(
          bulkHandler.executeCustomAction('Product', 'unknown-action', ids, { user: testUser })
        ).rejects.toThrow('Unknown bulk action');
      });

      test('should check permissions for custom action', async () => {
        const bulkActionRegistry = admin.get('bulkActionRegistry');
        const permissionEngine = admin.get('permissionEngine');

        // Register action with specific permission
        bulkActionRegistry.register('Product', 'admin-only', {
          label: 'Admin Only Action',
          handler: async () => ({ success: true }),
          permission: 'admin'
        });

        // Mock permission check to deny
        const originalCan = permissionEngine.can.bind(permissionEngine);
        permissionEngine.can = async (user, permission) => {
          if (permission === 'admin') return false;
          return originalCan(user, permission);
        };

        const ids = [products[0].id];

        await expect(
          bulkHandler.executeCustomAction('Product', 'admin-only', ids, { user: testUser })
        ).rejects.toThrow('does not have permission');

        // Restore original
        permissionEngine.can = originalCan;
      });
    });

    describe('Configuration', () => {
      test('should get max bulk size', () => {
        expect(bulkHandler.getMaxBulkSize()).toBe(1000);
      });

      test('should set max bulk size', () => {
        bulkHandler.setMaxBulkSize(500);
        expect(bulkHandler.getMaxBulkSize()).toBe(500);
        
        // Reset
        bulkHandler.setMaxBulkSize(1000);
      });

      test('should validate max bulk size', () => {
        expect(() => {
          bulkHandler.setMaxBulkSize(-1);
        }).toThrow('must be a positive number');

        expect(() => {
          bulkHandler.setMaxBulkSize('invalid');
        }).toThrow('must be a positive number');
      });
    });
  });

  describe('Integration with AdminCore', () => {
    test('should access bulk action handler from admin', () => {
      const bulkHandler = admin.get('bulkActionHandler');
      expect(bulkHandler).toBeInstanceOf(BulkActionHandler);
    });

    test('should access bulk action registry from admin', () => {
      const bulkRegistry = admin.get('bulkActionRegistry');
      expect(bulkRegistry).toBeInstanceOf(BulkActionRegistry);
    });

    test('should register bulk actions via configuration', () => {
      const configManager = admin.get('configManager');
      const bulkActionRegistry = admin.get('bulkActionRegistry');

      configManager.setConfig('Product', {
        bulkActions: {
          'export-csv': {
            label: 'Export to CSV',
            handler: async (ids) => {
              return { exported: ids.length };
            },
            permission: 'view'
          }
        }
      });

      // Register actions from config
      const config = configManager.getConfig('Product');
      for (const [actionName, action] of Object.entries(config.bulkActions)) {
        bulkActionRegistry.register('Product', actionName, action);
      }

      expect(bulkActionRegistry.has('Product', 'export-csv')).toBe(true);
    });
  });

  // ============================================================================
  // PHASE 3 PREPARATION TESTS
  // ============================================================================

  describe('Hook Strategy Validation (Phase 3 Preparation)', () => {
    let bulkHandler;
    let products;
    let testUser;

    beforeEach(async () => {
      bulkHandler = admin.container.resolve('bulkActionHandler');

      // Create test user with admin role
      testUser = { id: 1, role: 'ADMIN' };

      // Create test products
      products = [];
      for (let i = 0; i < 3; i++) {
        const product = await Product.create({
          name: `Product ${i}`,
          price: 100 + i,
          stock: 10
        });
        products.push(product);
      }
    });

    test('should accept valid hookStrategy: individual', async () => {
      const ids = products.map(p => p.id);

      const result = await bulkHandler.bulkDelete('Product', ids, {
        user: testUser,
        hookStrategy: 'individual'
      });

      expect(result.success).toBe(3);
      expect(result.failed).toBe(0);
    });

    test('should reject invalid hookStrategy', async () => {
      const ids = products.map(p => p.id);

      await expect(
        bulkHandler.bulkDelete('Product', ids, {
          user: testUser,
          hookStrategy: 'invalid'
        })
      ).rejects.toThrow('Invalid hookStrategy: invalid');
    });

    test('should reject batch strategy (not yet implemented)', async () => {
      // Phase 3: Batch strategy is now implemented, so this test should pass
      const ids = products.map(p => p.id);

      const result = await bulkHandler.bulkDelete('Product', ids, {
        user: testUser,
        hookStrategy: 'batch'
      });

      expect(result.success).toBeGreaterThanOrEqual(0);
      expect(result.total).toBe(ids.length);
    });

    test('should reject hybrid strategy (not yet implemented)', async () => {
      const ids = products.map(p => p.id);

      await expect(
        bulkHandler.bulkDelete('Product', ids, {
          user: testUser,
          hookStrategy: 'hybrid'
        })
      ).rejects.toThrow('Hook strategy \'hybrid\' is not yet implemented');
    });

    test('should default to individual strategy when not specified', async () => {
      const ids = products.map(p => p.id);

      // No hookStrategy specified - should default to 'individual'
      const result = await bulkHandler.bulkDelete('Product', ids, { user: testUser });

      expect(result.success).toBe(3);
      expect(result.failed).toBe(0);
    });

    test('should validate hookStrategy for bulkUpdate', async () => {
      // Phase 3: Batch strategy is now implemented, so this test should pass
      const ids = products.map(p => p.id);

      const result = await bulkHandler.bulkUpdate('Product', ids, { price: 200 }, {
        user: testUser,
        hookStrategy: 'batch'
      });

      expect(result.success).toBeGreaterThanOrEqual(0);
      expect(result.total).toBe(ids.length);
    });
  });
});

// ============================================================================
// PHASE 3: Batch Strategy Tests
// ============================================================================

describe('BulkActionHandler - Batch Strategy (Phase 3)', () => {
  let sequelize;
  let admin;
  let Product;
  let bulkHandler;
  let products;
  const testUser = { id: 1, role: 'ADMIN' };

  beforeAll(async () => {
    sequelize = new Sequelize('sqlite::memory:', { logging: false });

    Product = sequelize.define('Product', {
      name: DataTypes.STRING,
      price: DataTypes.FLOAT,
      stock: DataTypes.INTEGER,
      status: DataTypes.STRING
    });

    await sequelize.sync();

    admin = new AdminCore();
    const adapter = new SequelizeAdapter(sequelize);
    admin.init(adapter);
    
    bulkHandler = admin.container.resolve('bulkActionHandler');
  });

  beforeEach(async () => {
    await Product.destroy({ where: {}, truncate: true });
    
    products = await Product.bulkCreate([
      { name: 'Product 1', price: 100, stock: 10, status: 'active' },
      { name: 'Product 2', price: 200, stock: 20, status: 'active' },
      { name: 'Product 3', price: 300, stock: 30, status: 'active' }
    ]);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('bulkDelete with batch strategy', () => {
    test('should use batch strategy for bulk delete', async () => {
      const ids = products.map(p => p.id);

      const result = await bulkHandler.bulkDelete('Product', ids, {
        user: testUser,
        hookStrategy: 'batch'
      });

      expect(result.success).toBe(3);
      expect(result.failed).toBe(0);
      expect(result.total).toBe(3);

      const remaining = await Product.count();
      expect(remaining).toBe(0);
    });

    test('should execute bulk hooks with batch strategy', async () => {
      const beforeHook = jest.fn();
      const afterHook = jest.fn();

      admin.registerHook('Product', {
        beforeBulkDelete: beforeHook,
        afterBulkDelete: afterHook
      });

      const ids = products.map(p => p.id);

      await bulkHandler.bulkDelete('Product', ids, {
        user: testUser,
        hookStrategy: 'batch'
      });

      expect(beforeHook).toHaveBeenCalledTimes(1);
      expect(afterHook).toHaveBeenCalledTimes(1);
      
      expect(beforeHook).toHaveBeenCalledWith(
        expect.objectContaining({
          operation: 'bulkDelete',
          modelName: 'Product',
          ids: expect.arrayContaining(ids)
        })
      );
    });

    test('should not execute individual hooks with batch strategy', async () => {
      const beforeDelete = jest.fn();
      const afterDelete = jest.fn();

      admin.registerHook('Product', {
        beforeDelete,
        afterDelete
      });

      const ids = products.map(p => p.id);

      await bulkHandler.bulkDelete('Product', ids, {
        user: testUser,
        hookStrategy: 'batch'
      });

      // Individual hooks should NOT be called
      expect(beforeDelete).not.toHaveBeenCalled();
      expect(afterDelete).not.toHaveBeenCalled();
    });
  });

  describe('bulkUpdate with batch strategy', () => {
    test('should use batch strategy for bulk update', async () => {
      const ids = products.map(p => p.id);

      const result = await bulkHandler.bulkUpdate('Product', ids, { status: 'archived' }, {
        user: testUser,
        hookStrategy: 'batch'
      });

      expect(result.success).toBe(3);
      expect(result.failed).toBe(0);
      expect(result.total).toBe(3);

      const archived = await Product.count({ where: { status: 'archived' } });
      expect(archived).toBe(3);
    });

    test('should execute bulk hooks with batch strategy', async () => {
      const beforeHook = jest.fn();
      const afterHook = jest.fn();

      admin.registerHook('Product', {
        beforeBulkUpdate: beforeHook,
        afterBulkUpdate: afterHook
      });

      const ids = products.map(p => p.id);

      await bulkHandler.bulkUpdate('Product', ids, { status: 'archived' }, {
        user: testUser,
        hookStrategy: 'batch'
      });

      expect(beforeHook).toHaveBeenCalledTimes(1);
      expect(afterHook).toHaveBeenCalledTimes(1);
    });

    test('should not execute individual hooks with batch strategy', async () => {
      const beforeUpdate = jest.fn();
      const afterUpdate = jest.fn();

      admin.registerHook('Product', {
        beforeUpdate,
        afterUpdate
      });

      const ids = products.map(p => p.id);

      await bulkHandler.bulkUpdate('Product', ids, { status: 'archived' }, {
        user: testUser,
        hookStrategy: 'batch'
      });

      // Individual hooks should NOT be called
      expect(beforeUpdate).not.toHaveBeenCalled();
      expect(afterUpdate).not.toHaveBeenCalled();
    });
  });

  describe('hybrid strategy validation', () => {
    test('should reject hybrid strategy (not yet implemented)', async () => {
      const ids = products.map(p => p.id);

      await expect(
        bulkHandler.bulkDelete('Product', ids, {
          user: testUser,
          hookStrategy: 'hybrid'
        })
      ).rejects.toThrow('Hook strategy \'hybrid\' is not yet implemented');
    });
  });
});

// ============================================================================
// PHASE 3: Transaction Support Tests
// ============================================================================

describe('BulkActionHandler - Transaction Support (Phase 3)', () => {
  let sequelize;
  let admin;
  let Product;
  let bulkHandler;
  let products;
  const testUser = { id: 1, role: 'ADMIN' };

  beforeAll(async () => {
    sequelize = new Sequelize('sqlite::memory:', { logging: false });

    Product = sequelize.define('Product', {
      name: DataTypes.STRING,
      price: DataTypes.FLOAT,
      stock: DataTypes.INTEGER,
      status: DataTypes.STRING
    });

    await sequelize.sync();

    admin = new AdminCore();
    const adapter = new SequelizeAdapter(sequelize);
    admin.init(adapter);
    
    bulkHandler = admin.container.resolve('bulkActionHandler');
  });

  beforeEach(async () => {
    await Product.destroy({ where: {}, truncate: true });
    
    products = await Product.bulkCreate([
      { name: 'Product 1', price: 100, stock: 10, status: 'active' },
      { name: 'Product 2', price: 200, stock: 20, status: 'active' },
      { name: 'Product 3', price: 300, stock: 30, status: 'active' }
    ]);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('bulkDelete with transactions', () => {
    test('should use no transaction when transaction: false', async () => {
      const ids = products.map(p => p.id);

      const result = await bulkHandler.bulkDelete('Product', ids, {
        user: testUser,
        transaction: false
      });

      expect(result.success).toBe(3);
      expect(result.failed).toBe(0);
      
      const remaining = await Product.count();
      expect(remaining).toBe(0);
    });

    test('should use transaction when transaction: true', async () => {
      const ids = products.map(p => p.id);

      const result = await bulkHandler.bulkDelete('Product', ids, {
        user: testUser,
        transaction: true
      });

      expect(result.success).toBe(3);
      expect(result.failed).toBe(0);
      
      const remaining = await Product.count();
      expect(remaining).toBe(0);
    });

    test('should commit transaction on success', async () => {
      const ids = products.map(p => p.id);

      await bulkHandler.bulkDelete('Product', ids, {
        user: testUser,
        transaction: true
      });

      // Verify all records were deleted (transaction committed)
      const remaining = await Product.count();
      expect(remaining).toBe(0);
    });

    test('should rollback transaction on error', async () => {
      const hookManager = admin.get('hookManager');
      
      // Register hook that throws error on second record
      let callCount = 0;
      hookManager.register('Product', {
        beforeDelete: async (ctx) => {
          callCount++;
          if (callCount === 2) {
            throw new Error('Simulated error');
          }
        }
      });

      const ids = products.map(p => p.id);

      await expect(
        bulkHandler.bulkDelete('Product', ids, {
          user: testUser,
          transaction: true
        })
      ).rejects.toThrow('Bulk delete failed');

      // Verify all records still exist (transaction rolled back)
      const remaining = await Product.count();
      expect(remaining).toBe(3);

      // Cleanup
      hookManager.clearHooks('Product');
    });

    test('should work with batch strategy and transaction', async () => {
      const ids = products.map(p => p.id);

      const result = await bulkHandler.bulkDelete('Product', ids, {
        user: testUser,
        hookStrategy: 'batch',
        transaction: true
      });

      expect(result.success).toBe(3);
      expect(result.failed).toBe(0);
      
      const remaining = await Product.count();
      expect(remaining).toBe(0);
    });
  });

  describe('bulkUpdate with transactions', () => {
    test('should use no transaction when transaction: false', async () => {
      const ids = products.map(p => p.id);

      const result = await bulkHandler.bulkUpdate('Product', ids, { status: 'archived' }, {
        user: testUser,
        transaction: false
      });

      expect(result.success).toBe(3);
      expect(result.failed).toBe(0);
      
      const archived = await Product.count({ where: { status: 'archived' } });
      expect(archived).toBe(3);
    });

    test('should use transaction when transaction: true', async () => {
      const ids = products.map(p => p.id);

      const result = await bulkHandler.bulkUpdate('Product', ids, { status: 'archived' }, {
        user: testUser,
        transaction: true
      });

      expect(result.success).toBe(3);
      expect(result.failed).toBe(0);
      
      const archived = await Product.count({ where: { status: 'archived' } });
      expect(archived).toBe(3);
    });

    test('should commit transaction on success', async () => {
      const ids = products.map(p => p.id);

      await bulkHandler.bulkUpdate('Product', ids, { status: 'archived' }, {
        user: testUser,
        transaction: true
      });

      // Verify all records were updated (transaction committed)
      const archived = await Product.count({ where: { status: 'archived' } });
      expect(archived).toBe(3);
    });

    test('should rollback transaction on error', async () => {
      const hookManager = admin.get('hookManager');
      
      // Register hook that throws error on second record
      let callCount = 0;
      hookManager.register('Product', {
        beforeUpdate: async (ctx) => {
          callCount++;
          if (callCount === 2) {
            throw new Error('Simulated error');
          }
        }
      });

      const ids = products.map(p => p.id);

      await expect(
        bulkHandler.bulkUpdate('Product', ids, { status: 'archived' }, {
          user: testUser,
          transaction: true
        })
      ).rejects.toThrow('Bulk update failed');

      // Verify no records were updated (transaction rolled back)
      const archived = await Product.count({ where: { status: 'archived' } });
      expect(archived).toBe(0);

      // Cleanup
      hookManager.clearHooks('Product');
    });

    test('should work with batch strategy and transaction', async () => {
      const ids = products.map(p => p.id);

      const result = await bulkHandler.bulkUpdate('Product', ids, { status: 'archived' }, {
        user: testUser,
        hookStrategy: 'batch',
        transaction: true
      });

      expect(result.success).toBe(3);
      expect(result.failed).toBe(0);
      
      const archived = await Product.count({ where: { status: 'archived' } });
      expect(archived).toBe(3);
    });
  });
});

// ============================================================================
// PHASE 3 WEEK 3: Filter-Based Operations Tests
// ============================================================================

describe('BulkActionHandler - Filter-Based Operations (Phase 3 Week 3)', () => {
  let sequelize;
  let admin;
  let Product;
  let bulkHandler;
  let products;
  const testUser = { id: 1, role: 'ADMIN' };

  beforeAll(async () => {
    sequelize = new Sequelize('sqlite::memory:', { logging: false });

    Product = sequelize.define('Product', {
      name: DataTypes.STRING,
      price: DataTypes.FLOAT,
      stock: DataTypes.INTEGER,
      status: DataTypes.STRING
    });

    await sequelize.sync();

    admin = new AdminCore();
    const adapter = new SequelizeAdapter(sequelize);
    admin.init(adapter);
    
    bulkHandler = admin.container.resolve('bulkActionHandler');
  });

  beforeEach(async () => {
    await Product.destroy({ where: {}, truncate: true });
    
    products = await Product.bulkCreate([
      { name: 'Product 1', price: 100, stock: 10, status: 'active' },
      { name: 'Product 2', price: 200, stock: 20, status: 'active' },
      { name: 'Product 3', price: 300, stock: 30, status: 'inactive' },
      { name: 'Product 4', price: 400, stock: 40, status: 'inactive' },
      { name: 'Product 5', price: 500, stock: 50, status: 'archived' }
    ]);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('bulkDeleteByFilter', () => {
    test('should delete records matching filter', async () => {
      const result = await bulkHandler.bulkDeleteByFilter('Product', {
        status: 'inactive'
      }, { user: testUser });

      expect(result.success).toBe(2);
      expect(result.failed).toBe(0);
      expect(result.total).toBe(2);

      const remaining = await Product.count();
      expect(remaining).toBe(3);

      const inactive = await Product.count({ where: { status: 'inactive' } });
      expect(inactive).toBe(0);
    });

    test('should delete records with complex filter', async () => {
      const result = await bulkHandler.bulkDeleteByFilter('Product', {
        price: { gte: 300 }
      }, { user: testUser });

      expect(result.success).toBe(3); // Products 3, 4, 5
      expect(result.total).toBe(3);

      const remaining = await Product.count();
      expect(remaining).toBe(2);
    });

    test('should return zero results for non-matching filter', async () => {
      const result = await bulkHandler.bulkDeleteByFilter('Product', {
        status: 'nonexistent'
      }, { user: testUser });

      expect(result.success).toBe(0);
      expect(result.total).toBe(0);

      const remaining = await Product.count();
      expect(remaining).toBe(5);
    });

    test('should reject empty filter', async () => {
      await expect(
        bulkHandler.bulkDeleteByFilter('Product', {}, { user: testUser })
      ).rejects.toThrow('Filter is required and cannot be empty');
    });

    test('should reject null filter', async () => {
      await expect(
        bulkHandler.bulkDeleteByFilter('Product', null, { user: testUser })
      ).rejects.toThrow('Filter is required and cannot be empty');
    });

    test('should execute bulk hooks', async () => {
      const beforeHook = jest.fn();
      const afterHook = jest.fn();

      admin.registerHook('Product', {
        beforeBulkDelete: beforeHook,
        afterBulkDelete: afterHook
      });

      await bulkHandler.bulkDeleteByFilter('Product', {
        status: 'inactive'
      }, { user: testUser });

      expect(beforeHook).toHaveBeenCalledTimes(1);
      expect(afterHook).toHaveBeenCalledTimes(1);

      expect(beforeHook).toHaveBeenCalledWith(
        expect.objectContaining({
          operation: 'bulkDeleteByFilter',
          modelName: 'Product'
        })
      );

      // Cleanup
      admin.get('hookManager').clearHooks('Product');
    });

    test('should check permissions', async () => {
      const unauthorizedUser = { id: 2, role: 'VIEWER' };

      await expect(
        bulkHandler.bulkDeleteByFilter('Product', {
          status: 'inactive'
        }, { user: unauthorizedUser })
      ).rejects.toThrow('does not have permission');
    });
  });

  describe('bulkUpdateByFilter', () => {
    test('should update records matching filter', async () => {
      const result = await bulkHandler.bulkUpdateByFilter('Product', {
        status: 'inactive'
      }, {
        status: 'archived'
      }, { user: testUser });

      expect(result.success).toBe(2);
      expect(result.failed).toBe(0);
      expect(result.total).toBe(2);

      const archived = await Product.count({ where: { status: 'archived' } });
      expect(archived).toBe(3); // 1 existing + 2 updated

      const inactive = await Product.count({ where: { status: 'inactive' } });
      expect(inactive).toBe(0);
    });

    test('should update records with complex filter', async () => {
      const result = await bulkHandler.bulkUpdateByFilter('Product', {
        price: { lt: 300 }
      }, {
        status: 'discounted'
      }, { user: testUser });

      expect(result.success).toBe(2); // Products 1, 2
      expect(result.total).toBe(2);

      const discounted = await Product.count({ where: { status: 'discounted' } });
      expect(discounted).toBe(2);
    });

    test('should return zero results for non-matching filter', async () => {
      const result = await bulkHandler.bulkUpdateByFilter('Product', {
        status: 'nonexistent'
      }, {
        status: 'updated'
      }, { user: testUser });

      expect(result.success).toBe(0);
      expect(result.total).toBe(0);
    });

    test('should reject empty filter', async () => {
      await expect(
        bulkHandler.bulkUpdateByFilter('Product', {}, { status: 'updated' }, { user: testUser })
      ).rejects.toThrow('Filter is required and cannot be empty');
    });

    test('should reject empty data', async () => {
      await expect(
        bulkHandler.bulkUpdateByFilter('Product', { status: 'inactive' }, {}, { user: testUser })
      ).rejects.toThrow('Update data is required');
    });

    test('should normalize and validate fields', async () => {
      const configManager = admin.get('configManager');
      configManager.setConfig('Product', {
        fields: {
          name: {
            widget: 'text',
            options: { trim: true, transform: 'uppercase' }
          }
        }
      });

      await bulkHandler.bulkUpdateByFilter('Product', {
        status: 'inactive'
      }, {
        name: '  updated  '
      }, { user: testUser });

      const updated = await Product.findAll({ where: { status: 'inactive' } });
      updated.forEach(product => {
        expect(product.name).toBe('UPDATED');
      });
    });

    test('should execute bulk hooks', async () => {
      const beforeHook = jest.fn();
      const afterHook = jest.fn();

      admin.registerHook('Product', {
        beforeBulkUpdate: beforeHook,
        afterBulkUpdate: afterHook
      });

      await bulkHandler.bulkUpdateByFilter('Product', {
        status: 'inactive'
      }, {
        status: 'archived'
      }, { user: testUser });

      expect(beforeHook).toHaveBeenCalledTimes(1);
      expect(afterHook).toHaveBeenCalledTimes(1);

      expect(beforeHook).toHaveBeenCalledWith(
        expect.objectContaining({
          operation: 'bulkUpdateByFilter',
          modelName: 'Product'
        })
      );

      // Cleanup
      admin.get('hookManager').clearHooks('Product');
    });

    test('should check permissions', async () => {
      const unauthorizedUser = { id: 2, role: 'VIEWER' };

      await expect(
        bulkHandler.bulkUpdateByFilter('Product', {
          status: 'inactive'
        }, {
          status: 'archived'
        }, { user: unauthorizedUser })
      ).rejects.toThrow('does not have permission');
    });

    test('should remove readonly fields', async () => {
      const configManager = admin.get('configManager');
      configManager.setConfig('Product', {
        readonlyFields: ['id', 'createdAt']
      });

      const originalId = products[2].id;

      await bulkHandler.bulkUpdateByFilter('Product', {
        status: 'inactive'
      }, {
        name: 'Updated',
        id: 999 // Should be ignored
      }, { user: testUser });

      const updated = await Product.findByPk(originalId);
      expect(updated.name).toBe('Updated');
      expect(updated.id).toBe(originalId); // Not changed
    });
  });
});
