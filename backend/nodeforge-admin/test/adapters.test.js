/**
 * Tests for ORM Adapters (Phase 3 Batch Operations)
 */

const { Sequelize, DataTypes } = require('sequelize');
const SequelizeAdapter = require('../src/adapters/orm/SequelizeAdapter');

describe('SequelizeAdapter - Batch Operations (Phase 3)', () => {
  let sequelize;
  let adapter;
  let Product;

  beforeEach(async () => {
    // Setup in-memory SQLite database
    sequelize = new Sequelize('sqlite::memory:', {
      logging: false
    });

    // Define test model
    Product = sequelize.define('Product', {
      name: DataTypes.STRING,
      price: DataTypes.FLOAT,
      stock: DataTypes.INTEGER,
      status: DataTypes.STRING
    });

    await sequelize.sync();

    adapter = new SequelizeAdapter(sequelize);
  });

  afterEach(async () => {
    await sequelize.close();
  });

  describe('batchDelete()', () => {
    test('should delete multiple records with single query', async () => {
      // Create test records
      const products = await Product.bulkCreate([
        { name: 'Product 1', price: 10, stock: 100, status: 'active' },
        { name: 'Product 2', price: 20, stock: 200, status: 'active' },
        { name: 'Product 3', price: 30, stock: 300, status: 'active' }
      ]);

      const ids = products.map(p => p.id);

      // Execute batch delete
      const deleted = await adapter.batchDelete(Product, ids);

      // Verify
      expect(deleted).toBe(3);
      
      const remaining = await Product.count();
      expect(remaining).toBe(0);
    });

    test('should return 0 for empty array', async () => {
      const deleted = await adapter.batchDelete(Product, []);
      expect(deleted).toBe(0);
    });

    test('should handle non-existent IDs gracefully', async () => {
      // Create one record
      await Product.create({ name: 'Product 1', price: 10, stock: 100 });

      // Try to delete non-existent IDs
      const deleted = await adapter.batchDelete(Product, [999, 1000, 1001]);

      // Should return 0 (no records deleted)
      expect(deleted).toBe(0);
    });
  });

  describe('batchUpdate()', () => {
    test('should update multiple records with single query', async () => {
      // Create test records
      const products = await Product.bulkCreate([
        { name: 'Product 1', price: 10, stock: 100, status: 'active' },
        { name: 'Product 2', price: 20, stock: 200, status: 'active' },
        { name: 'Product 3', price: 30, stock: 300, status: 'active' }
      ]);

      const ids = products.map(p => p.id);

      // Execute batch update
      const updated = await adapter.batchUpdate(Product, ids, { status: 'archived' });

      // Verify
      expect(updated).toBe(3);
      
      const archivedCount = await Product.count({ where: { status: 'archived' } });
      expect(archivedCount).toBe(3);
    });

    test('should return 0 for empty array', async () => {
      const updated = await adapter.batchUpdate(Product, [], { status: 'archived' });
      expect(updated).toBe(0);
    });
  });

  describe('batchFind()', () => {
    test('should find multiple records with single query', async () => {
      // Create test records
      const products = await Product.bulkCreate([
        { name: 'Product 1', price: 10, stock: 100, status: 'active' },
        { name: 'Product 2', price: 20, stock: 200, status: 'active' },
        { name: 'Product 3', price: 30, stock: 300, status: 'active' },
        { name: 'Product 4', price: 40, stock: 400, status: 'active' }
      ]);

      const ids = products.slice(0, 3).map(p => p.id);

      // Execute batch find
      const found = await adapter.batchFind(Product, ids);

      // Verify
      expect(found).toHaveLength(3);
      expect(found.map(p => p.name)).toEqual(['Product 1', 'Product 2', 'Product 3']);
    });

    test('should return empty array for empty input', async () => {
      const found = await adapter.batchFind(Product, []);
      expect(found).toEqual([]);
    });

    test('should return only existing records', async () => {
      // Create one record
      const product = await Product.create({ name: 'Product 1', price: 10, stock: 100 });

      // Try to find mix of existing and non-existent IDs
      const found = await adapter.batchFind(Product, [product.id, 999, 1000]);

      // Should return only the existing record
      expect(found).toHaveLength(1);
      expect(found[0].name).toBe('Product 1');
    });
  });
});
