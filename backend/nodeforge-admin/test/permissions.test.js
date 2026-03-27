/**
 * Permission Enforcement Tests - Phase 1 Stabilization
 */

const { AdminCore, SequelizeAdapter, PermissionEngine } = require('../src');
const { Sequelize, DataTypes } = require('sequelize');
const { PermissionError } = require('../src/errors');

describe('Permission Enforcement', () => {
  let sequelize;
  let admin;
  let User;

  beforeAll(async () => {
    sequelize = new Sequelize({
      dialect: 'sqlite',
      storage: ':memory:',
      logging: false
    });

    User = sequelize.define('User', {
      name: DataTypes.STRING,
      email: DataTypes.STRING
    });

    await sequelize.sync();

    admin = new AdminCore();
    const adapter = new SequelizeAdapter(sequelize);
    admin.init(adapter);

    // Register permission engine
    const permissionEngine = new PermissionEngine();
    admin.container.instance('permissionEngine', permissionEngine);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('VIEWER Role', () => {
    const viewer = { id: 1, role: 'VIEWER' };

    test('should allow view operations', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: { limit: 10 },
        user: viewer
      });

      expect(result.response.success).toBe(true);
    });

    test('should deny create operations', async () => {
      await expect(
        admin.execute('create', 'User', {
          data: { name: 'Test' },
          user: viewer
        })
      ).rejects.toThrow(PermissionError);
    });

    test('should deny update operations', async () => {
      await expect(
        admin.execute('update', 'User', {
          params: { id: 1 },
          data: { name: 'Updated' },
          user: viewer
        })
      ).rejects.toThrow(PermissionError);
    });

    test('should deny delete operations', async () => {
      await expect(
        admin.execute('delete', 'User', {
          params: { id: 1 },
          user: viewer
        })
      ).rejects.toThrow(PermissionError);
    });
  });

  describe('EDITOR Role', () => {
    const editor = { id: 2, role: 'EDITOR' };

    test('should allow view operations', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: { limit: 10 },
        user: editor
      });

      expect(result.response.success).toBe(true);
    });

    test('should allow create operations', async () => {
      const result = await admin.execute('create', 'User', {
        data: { name: 'Editor Created', email: 'editor@test.com' },
        user: editor
      });

      expect(result.response.success).toBe(true);
    });

    test('should allow update operations', async () => {
      const created = await admin.execute('create', 'User', {
        data: { name: 'To Update', email: 'update@test.com' },
        user: editor
      });

      const result = await admin.execute('update', 'User', {
        params: { id: created.result.id },
        data: { name: 'Updated' },
        user: editor
      });

      expect(result.response.success).toBe(true);
    });

    test('should deny delete operations', async () => {
      await expect(
        admin.execute('delete', 'User', {
          params: { id: 1 },
          user: editor
        })
      ).rejects.toThrow(PermissionError);
    });
  });

  describe('ADMIN Role', () => {
    const adminUser = { id: 3, role: 'ADMIN' };

    test('should allow all operations', async () => {
      // Create
      const created = await admin.execute('create', 'User', {
        data: { name: 'Admin Test', email: 'admin@test.com' },
        user: adminUser
      });
      expect(created.response.success).toBe(true);

      // Read
      const read = await admin.execute('findOne', 'User', {
        params: { id: created.result.id },
        user: adminUser
      });
      expect(read.response.success).toBe(true);

      // Update
      const updated = await admin.execute('update', 'User', {
        params: { id: created.result.id },
        data: { name: 'Updated' },
        user: adminUser
      });
      expect(updated.response.success).toBe(true);

      // Delete
      const deleted = await admin.execute('delete', 'User', {
        params: { id: created.result.id },
        user: adminUser
      });
      expect(deleted.response.success).toBe(true);
    });
  });

  describe('Unknown Role', () => {
    const unknownUser = { id: 4, role: 'UNKNOWN_ROLE' };

    test('should deny all operations', async () => {
      await expect(
        admin.execute('findAll', 'User', {
          params: { limit: 10 },
          user: unknownUser
        })
      ).rejects.toThrow(PermissionError);
    });
  });

  describe('Missing User Context', () => {
    test('should allow operations when no user provided', async () => {
      // Public access - no user context
      const result = await admin.execute('findAll', 'User', {
        params: { limit: 10 }
      });

      expect(result.response.success).toBe(true);
    });
  });

  describe('Custom Roles', () => {
    test('should support custom role registration', async () => {
      const permissionEngine = admin.get('permissionEngine');
      
      permissionEngine.registerRole('MODERATOR', {
        permissions: ['view', 'update'],
        models: ['User']
      });

      const moderator = { id: 5, role: 'MODERATOR' };

      // Should allow view
      const view = await admin.execute('findAll', 'User', {
        params: { limit: 10 },
        user: moderator
      });
      expect(view.response.success).toBe(true);

      // Should deny create
      await expect(
        admin.execute('create', 'User', {
          data: { name: 'Test' },
          user: moderator
        })
      ).rejects.toThrow(PermissionError);
    });
  });
});
