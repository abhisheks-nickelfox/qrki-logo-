/**
 * Query System Tests - Phase 1 Stabilization
 * Tests FilterParser, SortParser, SearchParser, RelationResolver
 */

const { AdminCore, SequelizeAdapter } = require('../src');
const { Sequelize, DataTypes } = require('sequelize');
const { QueryError } = require('../src/errors');

describe('Query System', () => {
  let sequelize;
  let admin;
  let User;
  let Post;

  beforeAll(async () => {
    sequelize = new Sequelize({
      dialect: 'sqlite',
      storage: ':memory:',
      logging: false
    });

    User = sequelize.define('User', {
      name: DataTypes.STRING,
      email: DataTypes.STRING,
      age: DataTypes.INTEGER,
      active: DataTypes.BOOLEAN
    });

    Post = sequelize.define('Post', {
      title: DataTypes.STRING,
      content: DataTypes.TEXT,
      published: DataTypes.BOOLEAN
    });

    User.hasMany(Post);
    Post.belongsTo(User);

    await sequelize.sync();

    // Create test data
    const user1 = await User.create({ 
      name: 'Alice', 
      email: 'alice@test.com', 
      age: 25,
      active: true 
    });
    const user2 = await User.create({ 
      name: 'Bob', 
      email: 'bob@test.com', 
      age: 30,
      active: false 
    });

    await Post.create({ 
      title: 'First Post', 
      content: 'Content 1', 
      published: true,
      UserId: user1.id 
    });
    await Post.create({ 
      title: 'Second Post', 
      content: 'Content 2', 
      published: false,
      UserId: user2.id 
    });

    admin = new AdminCore();
    const adapter = new SequelizeAdapter(sequelize);
    admin.init(adapter);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('FilterParser', () => {
    test('should filter by exact match', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: {
          limit: 10,
          filter: { name: 'Alice' }
        }
      });

      expect(result.result.length).toBeGreaterThan(0);
      expect(result.result[0].name).toBe('Alice');
    });

    test('should filter by multiple fields', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: {
          limit: 10,
          filter: { 
            name: 'Alice',
            age: 25
          }
        }
      });

      expect(result.result.length).toBeGreaterThan(0);
      expect(result.result[0].name).toBe('Alice');
      expect(result.result[0].age).toBe(25);
    });

    test('should handle boolean filters', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: {
          limit: 10,
          filter: { active: true }
        }
      });

      expect(result.result.length).toBeGreaterThan(0);
      expect(result.result[0].active).toBe(true);
    });

    test('should handle empty filter', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: {
          limit: 10,
          filter: {}
        }
      });

      expect(result.response.success).toBe(true);
    });
  });

  describe('SortParser', () => {
    test('should sort by single field ascending', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: {
          limit: 10,
          sort: 'name'
        }
      });

      expect(result.query.order).toBeDefined();
      expect(result.query.order[0]).toEqual(['name', 'ASC']);
    });

    test('should sort by single field descending', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: {
          limit: 10,
          sort: '-name'
        }
      });

      expect(result.query.order).toBeDefined();
      expect(result.query.order[0]).toEqual(['name', 'DESC']);
    });

    test('should sort by multiple fields', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: {
          limit: 10,
          sort: 'age,-name'
        }
      });

      expect(result.query.order).toBeDefined();
      expect(result.query.order.length).toBe(2);
      expect(result.query.order[0]).toEqual(['age', 'ASC']);
      expect(result.query.order[1]).toEqual(['name', 'DESC']);
    });

    test('should handle array format', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: {
          limit: 10,
          sort: ['name', 'ASC']
        }
      });

      expect(result.query.order).toBeDefined();
      expect(result.query.order[0]).toEqual(['name', 'ASC']);
    });

    test('should handle object format', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: {
          limit: 10,
          sort: { name: 'DESC', age: 'ASC' }
        }
      });

      expect(result.query.order).toBeDefined();
      expect(result.query.order.length).toBe(2);
    });

    test('should reject invalid sort direction', async () => {
      const sortParser = require('../src/query/SortParser');
      const parser = new sortParser(admin.get('ormAdapter'));

      expect(() => {
        parser.validateDirection('INVALID');
      }).toThrow(QueryError);
    });
  });

  describe('SearchParser', () => {
    test('should search across specified fields', async () => {
      const modelRegistry = admin.get('modelRegistry');
      const metadata = modelRegistry.getMetadata('User');
      
      // Add searchFields to metadata
      metadata.searchFields = ['name', 'email'];

      const result = await admin.execute('findAll', 'User', {
        params: {
          limit: 10,
          search: 'alice'
        }
      });

      expect(result.response.success).toBe(true);
    });

    test('should handle empty search term', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: {
          limit: 10,
          search: ''
        }
      });

      expect(result.response.success).toBe(true);
    });
  });

  describe('RelationResolver', () => {
    test('should include relations', async () => {
      const result = await admin.execute('findAll', 'Post', {
        params: {
          limit: 10,
          include: 'User'
        }
      });

      expect(result.query.include).toBeDefined();
      expect(result.query.include.length).toBeGreaterThan(0);
    });

    test('should handle multiple relations', async () => {
      const result = await admin.execute('findAll', 'Post', {
        params: {
          limit: 10,
          include: 'User'
        }
      });

      expect(result.query.include).toBeDefined();
    });

    test('should enforce relation depth limit', () => {
      const performanceGuard = admin.get('performanceGuard');
      
      // Create deeply nested includes
      const deepIncludes = [
        {
          include: [
            {
              include: [
                { include: [] } // Depth 3
              ]
            }
          ]
        }
      ];

      expect(() => {
        performanceGuard.checkRelationDepth(deepIncludes);
      }).toThrow();
    });
  });

  describe('QueryBuilder Integration', () => {
    test('should combine filters, sort, and pagination', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: {
          limit: 5,
          offset: 0,
          sort: 'name',
          filter: { active: true }
        }
      });

      expect(result.query.limit).toBe(5);
      expect(result.query.offset).toBe(0);
      expect(result.query.order).toBeDefined();
      expect(result.query.where).toBeDefined();
    });

    test('should enforce pagination limits', async () => {
      // Should throw error when limit exceeds max
      await expect(
        admin.execute('findAll', 'User', {
          params: {
            limit: 200, // Exceeds max
            offset: 0
          }
        })
      ).rejects.toThrow();
    });

    test('should apply default pagination when not specified', async () => {
      const result = await admin.execute('findAll', 'User', {
        params: {}
      });

      expect(result.query.limit).toBeDefined();
      expect(result.query.limit).toBe(20); // Default
      expect(result.query.offset).toBe(0);
    });
  });

  describe('Query Complexity Validation', () => {
    test('should validate query has limits', () => {
      const performanceGuard = admin.get('performanceGuard');
      
      expect(() => {
        performanceGuard.validateQueryComplexity({});
      }).toThrow();
    });

    test('should allow query with pagination', () => {
      const performanceGuard = admin.get('performanceGuard');
      
      expect(() => {
        performanceGuard.validateQueryComplexity({ limit: 10 });
      }).not.toThrow();
    });

    test('should allow query with filters', () => {
      const performanceGuard = admin.get('performanceGuard');
      
      expect(() => {
        performanceGuard.validateQueryComplexity({ 
          where: { name: 'Test' } 
        });
      }).not.toThrow();
    });
  });
});
