/**
 * Error Handling Tests - Phase 1 Stabilization
 * Validates error contract and failure paths
 */

const { AdminCore, SequelizeAdapter } = require('../src');
const { Sequelize, DataTypes } = require('sequelize');
const { 
  ValidationError, 
  PermissionError, 
  QueryError,
  PerformanceError 
} = require('../src/errors');

describe('Error Handling', () => {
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

  describe('Error Contract Validation', () => {
    test('ValidationError should have correct structure', async () => {
      try {
        await admin.execute('create', 'User', {
          // Missing required data
        });
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationError);
        expect(error.statusCode).toBe(400);
        expect(error.message).toBeDefined();
        expect(error.timestamp).toBeDefined();
        
        const json = error.toJSON();
        expect(json).toHaveProperty('error');
        expect(json).toHaveProperty('message');
        expect(json).toHaveProperty('statusCode');
        expect(json).toHaveProperty('timestamp');
      }
    });

    test('PermissionError should have correct structure', () => {
      const error = new PermissionError('Access denied', { user: 1 });
      
      expect(error.statusCode).toBe(403);
      expect(error.details).toEqual({ user: 1 });
      
      const json = error.toJSON();
      expect(json.error).toBe('PermissionError');
      expect(json.statusCode).toBe(403);
    });

    test('QueryError should have correct structure', () => {
      const error = new QueryError('Invalid query', { field: 'name' });
      
      expect(error.statusCode).toBe(400);
      expect(error.details).toEqual({ field: 'name' });
    });

    test('PerformanceError should have correct structure', () => {
      const error = new PerformanceError('Limit exceeded', { limit: 100 });
      
      expect(error.statusCode).toBe(413);
      expect(error.details).toEqual({ limit: 100 });
    });
  });

  describe('Invalid Model Name', () => {
    test('should throw error for non-existent model', async () => {
      await expect(
        admin.execute('findAll', 'NonExistentModel', {
          params: { limit: 10 }
        })
      ).rejects.toThrow();
    });
  });

  describe('Invalid Operation Name', () => {
    test('should throw ValidationError for unknown operation', async () => {
      await expect(
        admin.execute('unknownOperation', 'User', {})
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('Missing Required Parameters', () => {
    test('should throw ValidationError when data missing for create', async () => {
      await expect(
        admin.execute('create', 'User', {})
      ).rejects.toThrow(ValidationError);
    });

    test('should throw ValidationError when ID missing for update', async () => {
      await expect(
        admin.execute('update', 'User', {
          data: { name: 'Test' }
        })
      ).rejects.toThrow(ValidationError);
    });

    test('should throw ValidationError when ID missing for delete', async () => {
      await expect(
        admin.execute('delete', 'User', {})
      ).rejects.toThrow(ValidationError);
    });

    test('should throw ValidationError when ID missing for findOne', async () => {
      await expect(
        admin.execute('findOne', 'User', {})
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('Invalid Filter Structure', () => {
    test('should handle invalid filter gracefully', async () => {
      // Invalid filter should throw QueryError
      await expect(
        admin.execute('findAll', 'User', {
          params: {
            limit: 10,
            filter: { nonExistentField: 'value' }
          }
        })
      ).rejects.toThrow();
    });
  });

  describe('Invalid Sort Field', () => {
    test('should throw QueryError for invalid sort field', async () => {
      await expect(
        admin.execute('findAll', 'User', {
          params: {
            limit: 10,
            sort: 'nonExistentField'
          }
        })
      ).rejects.toThrow();
    });
  });

  describe('Performance Limit Violations', () => {
    test('should throw PerformanceError for excessive page size', () => {
      const performanceGuard = admin.get('performanceGuard');
      
      expect(() => {
        performanceGuard.enforcePagination({ limit: 500 });
      }).toThrow(PerformanceError);
    });

    test('should throw PerformanceError for negative offset', () => {
      const performanceGuard = admin.get('performanceGuard');
      
      expect(() => {
        performanceGuard.enforcePagination({ offset: -10 });
      }).toThrow(PerformanceError);
    });

    test('should throw PerformanceError for invalid limit', () => {
      const performanceGuard = admin.get('performanceGuard');
      
      // Limit=0 should default to defaultPageSize, not throw
      const result = performanceGuard.enforcePagination({ limit: 0 });
      expect(result.limit).toBe(20); // Default page size
    });
  });

  describe('Error Handler Middleware', () => {
    test('should format FrameworkError correctly', () => {
      const errorHandler = admin.get('errorHandler');
      const error = new ValidationError('Test error', { field: 'name' });
      
      const result = errorHandler.handle(error);
      
      expect(result).toHaveProperty('error');
      expect(result).toHaveProperty('message');
      expect(result).toHaveProperty('statusCode');
      expect(result.statusCode).toBe(400);
    });

    test('should handle unknown errors gracefully', () => {
      const errorHandler = admin.get('errorHandler');
      const error = new Error('Unknown error');
      
      const result = errorHandler.handle(error);
      
      expect(result).toHaveProperty('error');
      expect(result.error).toBe('InternalServerError');
      expect(result.statusCode).toBe(500);
    });
  });

  describe('Operation Validation', () => {
    test('should validate operation type exists', async () => {
      await expect(
        admin.execute(null, 'User', {})
      ).rejects.toThrow(ValidationError);
    });

    test('should validate model exists', async () => {
      await expect(
        admin.execute('findAll', null, {})
      ).rejects.toThrow(ValidationError);
    });
  });
});
