/**
 * Hook System Tests
 * Tests for lifecycle hooks (beforeCreate, afterCreate, etc.)
 */

const { AdminCore, SequelizeAdapter, PermissionEngine } = require('../src');
const { Sequelize, DataTypes } = require('sequelize');

describe('NodeForge Admin - Hook System', () => {
  let sequelize;
  let admin;
  let User;
  let Product;

  beforeAll(async () => {
    // Setup in-memory database
    sequelize = new Sequelize({
      dialect: 'sqlite',
      storage: ':memory:',
      logging: false
    });

    // Define test models
    User = sequelize.define('User', {
      name: DataTypes.STRING,
      email: DataTypes.STRING,
      password: DataTypes.STRING,
      role: DataTypes.STRING
    });

    Product = sequelize.define('Product', {
      name: DataTypes.STRING,
      price: DataTypes.FLOAT,
      stock: DataTypes.INTEGER,
      status: DataTypes.STRING
    });

    await sequelize.sync();

    // Initialize admin
    admin = new AdminCore();
    const adapter = new SequelizeAdapter(sequelize);
    admin.init(adapter);

    // Register permission engine for security tests
    const permissionEngine = new PermissionEngine();
    admin.container.instance('permissionEngine', permissionEngine);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('HookManager Registration', () => {
    test('should register hooks for a model', () => {
      const hookManager = admin.get('hookManager');
      
      hookManager.register('User', {
        beforeCreate: async (ctx) => {
          ctx.data.processed = true;
        }
      });

      const hooks = hookManager.getHooks('User');
      expect(hooks).toHaveProperty('beforeCreate');
      expect(hooks.beforeCreate).toHaveLength(1);
    });

    test('should register multiple hooks for same model', () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('Product');
      
      hookManager.register('Product', {
        beforeCreate: async (ctx) => {},
        afterCreate: async (ctx) => {}
      });

      const hooks = hookManager.getHooks('Product');
      expect(hooks).toHaveProperty('beforeCreate');
      expect(hooks).toHaveProperty('afterCreate');
    });

    test('should reject invalid hook type', () => {
      const hookManager = admin.get('hookManager');
      
      expect(() => {
        hookManager.register('User', {
          invalidHook: async (ctx) => {}
        });
      }).toThrow('Invalid hook type');
    });

    test('should reject non-function handler', () => {
      const hookManager = admin.get('hookManager');
      
      expect(() => {
        hookManager.register('User', {
          beforeCreate: 'not a function'
        });
      }).toThrow('Hook handler must be a function');
    });

    test('should support multiple handlers for same hook type', () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('User');
      
      hookManager.register('User', {
        beforeCreate: async (ctx) => {}
      });
      
      hookManager.register('User', {
        beforeCreate: async (ctx) => {}
      });

      const count = hookManager.getHookCount('User', 'beforeCreate');
      expect(count).toBe(2);
    });
  });

  describe('beforeCreate Hook', () => {
    test('should execute beforeCreate hook', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('User');
      
      let hookExecuted = false;
      
      hookManager.register('User', {
        beforeCreate: async (ctx) => {
          hookExecuted = true;
        }
      });

      await admin.execute('create', 'User', {
        data: { name: 'Test User', email: 'test@example.com' }
      });

      expect(hookExecuted).toBe(true);
    });

    test('should allow hook to modify data', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('User');
      
      hookManager.register('User', {
        beforeCreate: async (ctx) => {
          return {
            ...ctx.data,
            role: 'VIEWER' // Set default role
          };
        }
      });

      const result = await admin.execute('create', 'User', {
        data: { name: 'New User', email: 'new@example.com' }
      });

      expect(result.response.data.role).toBe('VIEWER');
    });

    test('should allow hook to throw error', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('User');
      
      hookManager.register('User', {
        beforeCreate: async (ctx) => {
          if (!ctx.data.email) {
            throw new Error('Email is required');
          }
        }
      });

      await expect(
        admin.execute('create', 'User', {
          data: { name: 'No Email User' }
        })
      ).rejects.toThrow('Email is required');
    });

    test('should execute multiple beforeCreate hooks in order', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('User');
      
      const executionOrder = [];
      
      hookManager.register('User', {
        beforeCreate: async (ctx) => {
          executionOrder.push('hook1');
        }
      });
      
      hookManager.register('User', {
        beforeCreate: async (ctx) => {
          executionOrder.push('hook2');
        }
      });

      await admin.execute('create', 'User', {
        data: { name: 'Test', email: 'test@example.com' }
      });

      expect(executionOrder).toEqual(['hook1', 'hook2']);
    });
  });

  describe('afterCreate Hook', () => {
    test('should execute afterCreate hook', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('Product');
      
      let createdProduct = null;
      
      hookManager.register('Product', {
        afterCreate: async (ctx) => {
          createdProduct = ctx.result;
        }
      });

      await admin.execute('create', 'Product', {
        data: { name: 'Test Product', price: 99.99, stock: 10 }
      });

      expect(createdProduct).not.toBeNull();
      expect(createdProduct.name).toBe('Test Product');
    });

    test('should have access to created record', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('Product');
      
      let recordId = null;
      
      hookManager.register('Product', {
        afterCreate: async (ctx) => {
          recordId = ctx.result.id;
        }
      });

      await admin.execute('create', 'Product', {
        data: { name: 'Another Product', price: 49.99, stock: 5 }
      });

      expect(recordId).not.toBeNull();
      expect(typeof recordId).toBe('number');
    });
  });

  describe('beforeUpdate Hook', () => {
    test('should execute beforeUpdate hook', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('Product');
      
      // Create a product first
      const created = await admin.execute('create', 'Product', {
        data: { name: 'Update Test', price: 100, stock: 10 }
      });

      let hookExecuted = false;
      
      hookManager.register('Product', {
        beforeUpdate: async (ctx) => {
          hookExecuted = true;
        }
      });

      await admin.execute('update', 'Product', {
        params: { id: created.result.id },
        data: { price: 150 }
      });

      expect(hookExecuted).toBe(true);
    });

    test('should allow hook to modify update data', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('Product');
      
      const created = await admin.execute('create', 'Product', {
        data: { name: 'Modify Test', price: 100, stock: 10 }
      });

      hookManager.register('Product', {
        beforeUpdate: async (ctx) => {
          // Automatically update status when stock changes
          if (ctx.data.stock !== undefined) {
            return {
              ...ctx.data,
              status: ctx.data.stock > 0 ? 'in_stock' : 'out_of_stock'
            };
          }
        }
      });

      const result = await admin.execute('update', 'Product', {
        params: { id: created.result.id },
        data: { stock: 0 }
      });

      expect(result.response.data.status).toBe('out_of_stock');
    });

    test('should prevent unauthorized updates', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('Product');
      
      const created = await admin.execute('create', 'Product', {
        data: { name: 'Protected Product', price: 100, stock: 10 }
      });

      hookManager.register('Product', {
        beforeUpdate: async (ctx) => {
          if (ctx.data.price && ctx.data.price > 1000) {
            throw new Error('Price cannot exceed 1000');
          }
        }
      });

      await expect(
        admin.execute('update', 'Product', {
          params: { id: created.result.id },
          data: { price: 2000 }
        })
      ).rejects.toThrow('Price cannot exceed 1000');
    });
  });

  describe('afterUpdate Hook', () => {
    test('should execute afterUpdate hook', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('Product');
      
      const created = await admin.execute('create', 'Product', {
        data: { name: 'After Update Test', price: 100, stock: 10 }
      });

      let updatedRecord = null;
      
      hookManager.register('Product', {
        afterUpdate: async (ctx) => {
          updatedRecord = ctx.result;
        }
      });

      await admin.execute('update', 'Product', {
        params: { id: created.result.id },
        data: { price: 200 }
      });

      expect(updatedRecord).not.toBeNull();
      expect(updatedRecord.price).toBe(200);
    });
  });

  describe('beforeDelete Hook', () => {
    test('should execute beforeDelete hook', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('Product');
      
      const created = await admin.execute('create', 'Product', {
        data: { name: 'Delete Test', price: 100, stock: 10 }
      });

      let hookExecuted = false;
      
      hookManager.register('Product', {
        beforeDelete: async (ctx) => {
          hookExecuted = true;
        }
      });

      await admin.execute('delete', 'Product', {
        params: { id: created.result.id }
      });

      expect(hookExecuted).toBe(true);
    });

    test('should prevent deletion with hook', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('Product');
      
      const created = await admin.execute('create', 'Product', {
        data: { name: 'Protected Product', price: 100, stock: 10 }
      });

      hookManager.register('Product', {
        beforeDelete: async (ctx) => {
          throw new Error('This product cannot be deleted');
        }
      });

      await expect(
        admin.execute('delete', 'Product', {
          params: { id: created.result.id }
        })
      ).rejects.toThrow('This product cannot be deleted');
    });
  });

  describe('afterDelete Hook', () => {
    test('should execute afterDelete hook', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('Product');
      
      const created = await admin.execute('create', 'Product', {
        data: { name: 'After Delete Test', price: 100, stock: 10 }
      });

      let deletedId = null;
      
      hookManager.register('Product', {
        afterDelete: async (ctx) => {
          deletedId = ctx.params.id;
        }
      });

      await admin.execute('delete', 'Product', {
        params: { id: created.result.id }
      });

      expect(deletedId).toBe(created.result.id);
    });
  });

  describe('HookContext', () => {
    test('should provide access to operation data', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('User');
      
      let contextData = null;
      
      hookManager.register('User', {
        beforeCreate: async (ctx) => {
          contextData = {
            operation: ctx.operation,
            model: ctx.model,
            data: ctx.data
          };
        }
      });

      await admin.execute('create', 'User', {
        data: { name: 'Context Test', email: 'context@example.com' }
      });

      expect(contextData.operation).toBe('create');
      expect(contextData.model).toBe('User');
      expect(contextData.data.name).toBe('Context Test');
    });

    test('should provide access to services', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('User');
      
      let hasEventBus = false;
      
      hookManager.register('User', {
        beforeCreate: async (ctx) => {
          const eventBus = ctx.getService('eventBus');
          hasEventBus = eventBus !== null;
        }
      });

      await admin.execute('create', 'User', {
        data: { name: 'Service Test', email: 'service@example.com' }
      });

      expect(hasEventBus).toBe(true);
    });

    test('should provide access to model metadata', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('User');
      
      let metadata = null;
      
      hookManager.register('User', {
        beforeCreate: async (ctx) => {
          metadata = ctx.getModelMetadata();
        }
      });

      await admin.execute('create', 'User', {
        data: { name: 'Metadata Test', email: 'metadata@example.com' }
      });

      expect(metadata).not.toBeNull();
      expect(metadata.modelName).toBe('User');
      expect(metadata.fields).toBeDefined();
    });
  });

  describe('Hook Error Handling', () => {
    test('should wrap hook errors with context', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('User');
      
      hookManager.register('User', {
        beforeCreate: async (ctx) => {
          throw new Error('Hook error');
        }
      });

      try {
        await admin.execute('create', 'User', {
          data: { name: 'Error Test', email: 'error@example.com' }
        });
        fail('Should have thrown error');
      } catch (error) {
        expect(error.message).toBe('Hook error');
        expect(error.hookType).toBe('beforeCreate');
        expect(error.model).toBe('User');
      }
    });
  });

  describe('Hook Integration with AdminCore.register', () => {
    test('should register hooks via AdminCore.register', () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('TestModel');
      
      // Create a new model for testing
      const TestModel = sequelize.define('TestModel', {
        name: DataTypes.STRING
      });
      
      admin.register('TestModel', TestModel, {
        hooks: {
          beforeCreate: async (ctx) => {}
        }
      });

      const hooks = hookManager.getHooks('TestModel');
      expect(hooks).toHaveProperty('beforeCreate');
    });
  });

  describe('Hook Cleanup', () => {
    test('should clear hooks for a model', () => {
      const hookManager = admin.get('hookManager');
      
      hookManager.register('User', {
        beforeCreate: async (ctx) => {}
      });

      hookManager.clearHooks('User');
      
      const hooks = hookManager.getHooks('User');
      expect(Object.keys(hooks)).toHaveLength(0);
    });

    test('should clear all hooks', () => {
      const hookManager = admin.get('hookManager');
      
      hookManager.register('User', {
        beforeCreate: async (ctx) => {}
      });
      
      hookManager.register('Product', {
        beforeCreate: async (ctx) => {}
      });

      hookManager.clearAllHooks();
      
      expect(hookManager.getHooks('User')).toEqual({});
      expect(hookManager.getHooks('Product')).toEqual({});
    });
  });

  describe('Critical Security Tests', () => {
    test('should NOT execute beforeHook if authorization fails', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('User');
      
      let hookExecuted = false;
      
      hookManager.register('User', {
        beforeCreate: async (ctx) => {
          hookExecuted = true;
        }
      });

      // Try to create with insufficient permissions
      // VIEWER role only has 'view' permission, not 'create'
      await expect(
        admin.execute('create', 'User', {
          data: { name: 'Test', email: 'test@example.com' },
          user: { id: 1, role: 'VIEWER' }
        })
      ).rejects.toThrow();

      // Hook should NOT have executed because authorization failed
      expect(hookExecuted).toBe(false);
    });

    test('should NOT execute afterHook if execute fails', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('User');
      
      let afterHookExecuted = false;
      
      hookManager.register('User', {
        beforeCreate: async (ctx) => {
          // Throw error in beforeCreate to simulate execute failure
          throw new Error('Execution failed');
        },
        afterCreate: async (ctx) => {
          afterHookExecuted = true;
        }
      });

      await expect(
        admin.execute('create', 'User', {
          data: { name: 'Test', email: 'test@example.com' }
        })
      ).rejects.toThrow('Execution failed');

      // After hook should NOT have executed
      expect(afterHookExecuted).toBe(false);
    });

    test('should isolate hooks between different models', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('User');
      hookManager.clearHooks('Product');
      
      let userHookExecuted = false;
      let productHookExecuted = false;
      
      hookManager.register('User', {
        beforeCreate: async (ctx) => {
          userHookExecuted = true;
        }
      });
      
      hookManager.register('Product', {
        beforeCreate: async (ctx) => {
          productHookExecuted = true;
        }
      });

      // Create User
      await admin.execute('create', 'User', {
        data: { name: 'Test', email: 'test@example.com' }
      });

      expect(userHookExecuted).toBe(true);
      expect(productHookExecuted).toBe(false); // Product hook should NOT execute

      // Reset
      userHookExecuted = false;
      productHookExecuted = false;

      // Create Product
      await admin.execute('create', 'Product', {
        data: { name: 'Test Product', price: 99.99, stock: 10 }
      });

      expect(userHookExecuted).toBe(false); // User hook should NOT execute
      expect(productHookExecuted).toBe(true);
    });
  });

  describe('Hook Data Mutation Order', () => {
    test('should apply hooks in registration order (last wins)', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('Product');
      
      hookManager.register('Product', {
        beforeCreate: async (ctx) => {
          return { ...ctx.data, status: 'draft' };
        }
      });
      
      hookManager.register('Product', {
        beforeCreate: async (ctx) => {
          return { ...ctx.data, status: 'published' };
        }
      });

      const result = await admin.execute('create', 'Product', {
        data: { name: 'Test', price: 99.99, stock: 10 }
      });

      // Last hook wins
      expect(result.response.data.status).toBe('published');
    });

    test('should document that after hooks should not mutate database', async () => {
      const hookManager = admin.get('hookManager');
      hookManager.clearHooks('Product');
      
      // This is a BAD pattern - after hooks should not mutate DB
      // But we test that it's technically possible (for documentation)
      let dbMutationAttempted = false;
      
      hookManager.register('Product', {
        afterCreate: async (ctx) => {
          // BAD: After hook attempting DB mutation
          // This should be documented as anti-pattern
          dbMutationAttempted = true;
        }
      });

      await admin.execute('create', 'Product', {
        data: { name: 'Test', price: 99.99, stock: 10 }
      });

      expect(dbMutationAttempted).toBe(true);
      // Note: This test documents that it's possible but should be avoided
    });
  });

  describe('HookContext Immutability', () => {
    const { HookContext } = require('../src/hooks');

    test('should prevent mutation of operation property', () => {
      const ctx = new HookContext({
        operation: 'create',
        model: 'User',
        data: { name: 'Test' }
      });

      expect(() => {
        ctx.operation = 'delete';
      }).toThrow();

      expect(ctx.operation).toBe('create');
    });

    test('should prevent mutation of model property', () => {
      const ctx = new HookContext({
        operation: 'create',
        model: 'User',
        data: { name: 'Test' }
      });

      expect(() => {
        ctx.model = 'Product';
      }).toThrow();

      expect(ctx.model).toBe('User');
    });

    test('should prevent mutation of user property', () => {
      const user = { id: 1, role: 'USER' };
      const ctx = new HookContext({
        operation: 'create',
        model: 'User',
        user,
        data: { name: 'Test' }
      });

      expect(() => {
        ctx.user = { id: 2, role: 'ADMIN' };
      }).toThrow();

      expect(ctx.user).toEqual(user);
    });

    test('should prevent mutation of container property', () => {
      const container = admin.container;
      const ctx = new HookContext({
        operation: 'create',
        model: 'User',
        container,
        data: { name: 'Test' }
      });

      expect(() => {
        ctx.container = null;
      }).toThrow();

      expect(ctx.container).toBe(container);
    });

    test('should prevent mutation of params property', () => {
      const params = { id: 1 };
      const ctx = new HookContext({
        operation: 'update',
        model: 'User',
        params,
        data: { name: 'Test' }
      });

      expect(() => {
        ctx.params = { id: 2 };
      }).toThrow();

      expect(ctx.params).toEqual(params);
    });

    test('should allow mutation of data property', () => {
      const ctx = new HookContext({
        operation: 'create',
        model: 'User',
        data: { name: 'Test' }
      });

      // Should not throw
      ctx.data = { name: 'Updated' };
      expect(ctx.data.name).toBe('Updated');

      // Should allow property modification
      ctx.data.email = 'test@example.com';
      expect(ctx.data.email).toBe('test@example.com');
    });

    test('should allow mutation of result property', () => {
      const ctx = new HookContext({
        operation: 'create',
        model: 'User',
        result: { id: 1, name: 'Test' }
      });

      // Should not throw
      ctx.result = { id: 1, name: 'Updated' };
      expect(ctx.result.name).toBe('Updated');
    });

    test('should allow mutation of metadata property', () => {
      const ctx = new HookContext({
        operation: 'create',
        model: 'User',
        metadata: { source: 'api' }
      });

      // Should not throw
      ctx.metadata.timestamp = Date.now();
      expect(ctx.metadata.timestamp).toBeDefined();

      ctx.metadata = { source: 'webhook' };
      expect(ctx.metadata.source).toBe('webhook');
    });

    test('should prevent privilege escalation attempt', () => {
      const ctx = new HookContext({
        operation: 'create',
        model: 'Product',
        user: { id: 1, role: 'USER' },
        data: { name: 'Test' }
      });

      // Attempt privilege escalation
      expect(() => {
        ctx.user = { id: 1, role: 'ADMIN' };
      }).toThrow();

      // User should remain unchanged
      expect(ctx.user.role).toBe('USER');
    });

    test('should prevent operation hijacking attempt', () => {
      const ctx = new HookContext({
        operation: 'create',
        model: 'Product',
        data: { name: 'Test' }
      });

      // Attempt operation hijacking
      expect(() => {
        ctx.operation = 'delete';
      }).toThrow();

      // Operation should remain unchanged
      expect(ctx.operation).toBe('create');
    });

    test('should prevent model switching attempt', () => {
      const ctx = new HookContext({
        operation: 'create',
        model: 'Product',
        data: { name: 'Test' }
      });

      // Attempt model switching
      expect(() => {
        ctx.model = 'User';
      }).toThrow();

      // Model should remain unchanged
      expect(ctx.model).toBe('Product');
    });
  });
});

// ============================================================================
// PHASE 3: Bulk-Level Hooks Tests
// ============================================================================

describe('HookManager - Bulk-Level Hooks (Phase 3)', () => {
  const HookManager = require('../src/hooks/HookManager');
  const ServiceContainer = require('../src/core/ServiceContainer');
  
  let container;
  let hookManager;
  let adapter;
  let Product;
  let sequelize;

  beforeEach(async () => {
    sequelize = new Sequelize('sqlite::memory:', { logging: false });
    
    Product = sequelize.define('Product', {
      name: DataTypes.STRING,
      price: DataTypes.FLOAT,
      status: DataTypes.STRING
    });

    await sequelize.sync();

    adapter = new SequelizeAdapter(sequelize);

    // Mock model registry
    const mockModelRegistry = {
      getModel: (name) => Product,
      getMetadata: (name) => ({ name })
    };

    container = new ServiceContainer();
    container.register('ormAdapter', () => adapter);
    container.register('modelRegistry', () => mockModelRegistry);

    hookManager = new HookManager(container);
  });
  
  afterEach(async () => {
    await sequelize.close();
  });

  describe('executeBulkHook()', () => {
    test('should execute beforeBulkDelete hook', async () => {
      const hookFn = jest.fn();
      
      hookManager.register('Product', {
        beforeBulkDelete: hookFn
      });

      const context = {
        operation: 'bulkDelete',
        modelName: 'Product',
        ids: [1, 2, 3],
        user: { id: 1, role: 'ADMIN' }
      };

      await hookManager.executeBulkHook('beforeBulkDelete', context);

      expect(hookFn).toHaveBeenCalledTimes(1);
      expect(hookFn).toHaveBeenCalledWith(
        expect.objectContaining({
          operation: 'bulkDelete',
          modelName: 'Product',
          ids: [1, 2, 3],
          count: 3,
          user: { id: 1, role: 'ADMIN' }
        })
      );
    });

    test('should execute afterBulkDelete hook', async () => {
      const hookFn = jest.fn();
      
      hookManager.register('Product', {
        afterBulkDelete: hookFn
      });

      const context = {
        operation: 'bulkDelete',
        modelName: 'Product',
        ids: [1, 2, 3],
        result: { deleted: 3 },
        user: { id: 1, role: 'ADMIN' }
      };

      await hookManager.executeBulkHook('afterBulkDelete', context);

      expect(hookFn).toHaveBeenCalledTimes(1);
      expect(hookFn).toHaveBeenCalledWith(
        expect.objectContaining({
          operation: 'bulkDelete',
          modelName: 'Product',
          ids: [1, 2, 3],
          result: { deleted: 3 }
        })
      );
    });

    test('should execute beforeBulkUpdate hook', async () => {
      const hookFn = jest.fn();
      
      hookManager.register('Product', {
        beforeBulkUpdate: hookFn
      });

      const context = {
        operation: 'bulkUpdate',
        modelName: 'Product',
        ids: [1, 2, 3],
        data: { status: 'archived' },
        user: { id: 1, role: 'ADMIN' }
      };

      await hookManager.executeBulkHook('beforeBulkUpdate', context);

      expect(hookFn).toHaveBeenCalledTimes(1);
      expect(hookFn).toHaveBeenCalledWith(
        expect.objectContaining({
          operation: 'bulkUpdate',
          modelName: 'Product',
          ids: [1, 2, 3],
          data: { status: 'archived' }
        })
      );
    });

    test('should execute afterBulkUpdate hook', async () => {
      const hookFn = jest.fn();
      
      hookManager.register('Product', {
        afterBulkUpdate: hookFn
      });

      const context = {
        operation: 'bulkUpdate',
        modelName: 'Product',
        ids: [1, 2, 3],
        data: { status: 'archived' },
        result: { updated: 3 },
        user: { id: 1, role: 'ADMIN' }
      };

      await hookManager.executeBulkHook('afterBulkUpdate', context);

      expect(hookFn).toHaveBeenCalledTimes(1);
    });

    test('should provide correct bulk hook context properties', async () => {
      let capturedContext;
      
      hookManager.register('Product', {
        beforeBulkDelete: async (ctx) => {
          capturedContext = ctx;
        }
      });

      const context = {
        operation: 'bulkDelete',
        modelName: 'Product',
        ids: [1, 2, 3, 4, 5],
        user: { id: 1, role: 'ADMIN' }
      };

      await hookManager.executeBulkHook('beforeBulkDelete', context);

      expect(capturedContext).toMatchObject({
        operation: 'bulkDelete',
        model: 'Product',
        modelName: 'Product',
        ids: [1, 2, 3, 4, 5],
        count: 5,
        user: { id: 1, role: 'ADMIN' }
      });
    });

    test('should provide helper methods in bulk hook context', async () => {
      let capturedContext;
      
      hookManager.register('Product', {
        beforeBulkDelete: async (ctx) => {
          capturedContext = ctx;
        }
      });

      const context = {
        operation: 'bulkDelete',
        modelName: 'Product',
        ids: [1, 2, 3],
        user: { id: 1, role: 'ADMIN' }
      };

      await hookManager.executeBulkHook('beforeBulkDelete', context);

      // Verify helper methods exist
      expect(typeof capturedContext.countRecords).toBe('function');
      expect(typeof capturedContext.findRecords).toBe('function');
    });

    test('should allow bulk hook to modify data', async () => {
      hookManager.register('Product', {
        beforeBulkUpdate: async (ctx) => {
          ctx.data.modifiedBy = 'hook';
        }
      });

      const context = {
        operation: 'bulkUpdate',
        modelName: 'Product',
        ids: [1, 2, 3],
        data: { status: 'archived' },
        user: { id: 1, role: 'ADMIN' }
      };

      await hookManager.executeBulkHook('beforeBulkUpdate', context);

      expect(context.data).toEqual({
        status: 'archived',
        modifiedBy: 'hook'
      });
    });

    test('should not execute bulk hook if not registered', async () => {
      const context = {
        operation: 'bulkDelete',
        modelName: 'Product',
        ids: [1, 2, 3],
        user: { id: 1, role: 'ADMIN' }
      };

      // Should not throw
      await expect(
        hookManager.executeBulkHook('beforeBulkDelete', context)
      ).resolves.toBeDefined();
    });
  });

  describe('isValidHookType() - Bulk Hooks', () => {
    test('should accept beforeBulkDelete as valid', () => {
      expect(hookManager.isValidHookType('beforeBulkDelete')).toBe(true);
    });

    test('should accept afterBulkDelete as valid', () => {
      expect(hookManager.isValidHookType('afterBulkDelete')).toBe(true);
    });

    test('should accept beforeBulkUpdate as valid', () => {
      expect(hookManager.isValidHookType('beforeBulkUpdate')).toBe(true);
    });

    test('should accept afterBulkUpdate as valid', () => {
      expect(hookManager.isValidHookType('afterBulkUpdate')).toBe(true);
    });
  });
});
