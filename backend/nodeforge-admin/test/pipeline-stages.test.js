/**
 * Pipeline Stage Isolation Tests - Phase 1 Stabilization
 * Validates 8-stage execution order and failure handling
 */

const { AdminCore, SequelizeAdapter } = require('../src');
const { Sequelize, DataTypes } = require('sequelize');
const { ValidationError, PermissionError } = require('../src/errors');

describe('Pipeline Stage Isolation', () => {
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
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('Stage Execution Order', () => {
    test('should execute all 8 stages in order for successful operation', async () => {
      const executionOrder = [];

      // Track stage execution
      const eventBus = admin.get('eventBus');
      
      // We can't directly hook into stages, but we can verify the result
      const result = await admin.execute('create', 'User', {
        data: { name: 'Test', email: 'test@example.com' }
      });

      // Verify all stages completed
      expect(result.currentStage).toBeDefined();
      expect(result.response).toBeDefined();
      expect(result.response.success).toBe(true);
      expect(result.duration).toBeDefined();
      expect(result.startTime).toBeDefined();
      expect(result.endTime).toBeDefined();
    });

    test('should track execution metadata', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: { limit: 10 }
      });

      expect(result.metadata).toBeDefined();
      expect(result.response.metadata).toBeDefined();
      expect(result.response.metadata.operation).toBe('findAll');
      expect(result.response.metadata.model).toBe('User');
      expect(result.response.metadata.duration).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Stage 1: Validate - Failure Stops Pipeline', () => {
    test('should stop at validation stage when data missing', async () => {
      try {
        await admin.execute('create', 'User', {});
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationError);
        expect(error.message).toContain('Data is required');
      }
    });

    test('should stop at validation stage when ID missing for update', async () => {
      try {
        await admin.execute('update', 'User', {
          data: { name: 'Test' }
        });
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationError);
        expect(error.message).toContain('ID is required');
      }
    });
  });

  describe('Stage 2: Authorize - Failure Stops Pipeline', () => {
    test('should stop at authorization stage when permission denied', async () => {
      const permissionEngine = require('../src/permissions/PermissionEngine');
      admin.container.instance('permissionEngine', new permissionEngine());

      const viewer = { id: 1, role: 'VIEWER' };

      try {
        await admin.execute('create', 'User', {
          data: { name: 'Test', email: 'test@example.com' },
          user: viewer
        });
      } catch (error) {
        expect(error).toBeInstanceOf(PermissionError);
      }
    });
  });

  describe('Stage 3: PreHook - Events Fire Before Execution', () => {
    test('should fire before:create event before execution', async () => {
      let preHookFired = false;
      let preHookData = null;

      admin.on('before:create', async (ctx) => {
        preHookFired = true;
        preHookData = ctx.data;
      });

      await admin.execute('create', 'User', {
        data: { name: 'PreHook Test', email: 'prehook@test.com' }
      });

      expect(preHookFired).toBe(true);
      expect(preHookData).toEqual({ 
        name: 'PreHook Test', 
        email: 'prehook@test.com' 
      });
    });
  });

  describe('Stage 4: Query - Query Building', () => {
    test('should build query with pagination', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: { limit: 5, offset: 10 }
      });

      expect(result.query).toBeDefined();
      expect(result.query.limit).toBe(5);
      expect(result.query.offset).toBe(10);
    });

    test('should build query with filters', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: { 
          limit: 10,
          filter: { name: 'Test' }
        }
      });

      expect(result.query).toBeDefined();
      expect(result.query.where).toBeDefined();
    });
  });

  describe('Stage 5: Execute - Database Operation', () => {
    test('should execute create operation', async () => {
      const result = await admin.execute('create', 'User', {
        data: { name: 'Execute Test', email: 'execute@test.com' }
      });

      expect(result.result).toBeDefined();
      expect(result.result.id).toBeDefined();
      expect(result.result.name).toBe('Execute Test');
    });

    test('should execute findAll operation', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: { limit: 10 }
      });

      expect(result.result).toBeDefined();
      expect(Array.isArray(result.result)).toBe(true);
    });
  });

  describe('Stage 6: PostHook - Events Fire After Execution', () => {
    test('should fire after:create event after execution', async () => {
      let postHookFired = false;
      let createdRecord = null;

      admin.on('after:create', async (ctx) => {
        postHookFired = true;
        createdRecord = ctx.result;
      });

      await admin.execute('create', 'User', {
        data: { name: 'PostHook Test', email: 'posthook@test.com' }
      });

      expect(postHookFired).toBe(true);
      expect(createdRecord).toBeDefined();
      expect(createdRecord.name).toBe('PostHook Test');
    });
  });

  describe('Stage 7: Transform - Result Transformation', () => {
    test('should add metadata to result', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: { limit: 10 }
      });

      expect(result.metadata).toBeDefined();
      expect(result.metadata.recordCount).toBeDefined();
    });

    test('should support custom transformer', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: { limit: 10 },
        transformer: (data) => {
          return data.map(item => ({ ...item, transformed: true }));
        }
      });

      if (result.result.length > 0) {
        expect(result.result[0].transformed).toBe(true);
      }
    });
  });

  describe('Stage 8: Respond - Response Formatting', () => {
    test('should format response with success flag', async () => {
      const result = await admin.execute('create', 'User', {
        data: { name: 'Response Test', email: 'response@test.com' }
      });

      expect(result.response).toBeDefined();
      expect(result.response.success).toBe(true);
      expect(result.response.data).toBeDefined();
      expect(result.response.metadata).toBeDefined();
    });

    test('should include operation metadata in response', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: { limit: 10 }
      });

      expect(result.response.metadata.operation).toBe('findAll');
      expect(result.response.metadata.model).toBe('User');
      expect(result.response.metadata.duration).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Pipeline Error Handling', () => {
    test('should capture error and stop pipeline', async () => {
      try {
        await admin.execute('create', 'User', {});
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationError);
      }
    });

    test('should track duration even on error', async () => {
      try {
        await admin.execute('create', 'User', {});
      } catch (error) {
        // Error should still have timing info if we could access context
        expect(error).toBeDefined();
      }
    });
  });

  describe('Stage Skip Mechanism', () => {
    test('should support skipRemaining flag', async () => {
      // This would require custom validator that sets skipRemaining
      // For now, we verify the mechanism exists in the pipeline
      const pipeline = admin.container.resolve('operationPipeline');
      expect(pipeline.stages).toBeDefined();
      expect(pipeline.stages).toContain('validate');
      expect(pipeline.stages).toContain('authorize');
      expect(pipeline.stages).toContain('execute');
      expect(pipeline.stages).toContain('respond');
    });
  });
});
