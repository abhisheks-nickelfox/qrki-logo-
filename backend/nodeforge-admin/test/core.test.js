/**
 * Basic tests for Phase 1 core components
 */

const { AdminCore, SequelizeAdapter } = require('../src');
const { Sequelize, DataTypes } = require('sequelize');

describe('NodeForge Admin - Phase 1 Core', () => {
  let sequelize;
  let admin;
  let User;

  beforeAll(async () => {
    // Setup in-memory database
    sequelize = new Sequelize({
      dialect: 'sqlite',
      storage: ':memory:',
      logging: false
    });

    // Define test model
    User = sequelize.define('User', {
      name: DataTypes.STRING,
      email: DataTypes.STRING,
      age: DataTypes.INTEGER,
      role: DataTypes.STRING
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

  describe('ServiceContainer', () => {
    test('should resolve registered services', () => {
      const eventBus = admin.get('eventBus');
      expect(eventBus).toBeDefined();
      expect(eventBus.constructor.name).toBe('EventBus');
    });

    test('should return same instance for singletons', () => {
      const eventBus1 = admin.get('eventBus');
      const eventBus2 = admin.get('eventBus');
      expect(eventBus1).toBe(eventBus2);
    });
  });

  describe('ModelRegistry', () => {
    test('should auto-register models', () => {
      const models = admin.getModels();
      expect(models).toHaveProperty('User');
    });

    test('should extract model metadata', () => {
      const metadata = admin.getModelMetadata('User');
      expect(metadata).toBeDefined();
      expect(metadata.modelName).toBe('User');
      expect(metadata.fields).toBeDefined();
      expect(metadata.fields.length).toBeGreaterThan(0);
    });
  });

  describe('OperationPipeline - Create', () => {
    test('should create a record', async () => {
      const result = await admin.execute('create', 'User', {
        data: {
          name: 'John Doe',
          email: 'john@example.com',
          age: 30,
          role: 'ADMIN'
        }
      });

      expect(result.response.success).toBe(true);
      expect(result.response.data).toBeDefined();
      expect(result.response.data.name).toBe('John Doe');
    });
  });

  describe('OperationPipeline - FindAll', () => {
    test('should list records with pagination', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: { limit: 10, offset: 0 }
      });

      expect(result.response.success).toBe(true);
      expect(result.response.data).toBeDefined();
      expect(Array.isArray(result.response.data)).toBe(true);
    });

    test('should enforce max page size', async () => {
      // Should throw error when limit exceeds max
      await expect(
        admin.execute('findAll', 'User', {
          params: { limit: 200, offset: 0 }
        })
      ).rejects.toThrow();
    });
  });

  describe('OperationPipeline - Update', () => {
    test('should update a record', async () => {
      // Create first
      const created = await admin.execute('create', 'User', {
        data: { name: 'Jane Doe', email: 'jane@example.com', age: 25 }
      });

      // Update
      const result = await admin.execute('update', 'User', {
        params: { id: created.result.id },
        data: { age: 26 }
      });

      expect(result.response.success).toBe(true);
      expect(result.response.data.age).toBe(26);
    });
  });

  describe('EventBus', () => {
    test('should emit and handle events', async () => {
      let eventFired = false;

      admin.on('after:create', async (ctx) => {
        eventFired = true;
      });

      await admin.execute('create', 'User', {
        data: { name: 'Test User', email: 'test@example.com' }
      });

      expect(eventFired).toBe(true);
    });
  });

  describe('PerformanceGuard', () => {
    test('should enforce pagination', () => {
      const performanceGuard = admin.get('performanceGuard');
      
      // Should throw error when limit exceeds max
      expect(() => {
        performanceGuard.enforcePagination({ limit: 200 });
      }).toThrow();
    });

    test('should reject negative offset', () => {
      const performanceGuard = admin.get('performanceGuard');
      
      expect(() => {
        performanceGuard.enforcePagination({ offset: -1 });
      }).toThrow();
    });
  });
});
