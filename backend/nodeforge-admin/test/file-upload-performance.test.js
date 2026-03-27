/**
 * Performance tests for file upload feature
 * Tests upload performance, concurrent uploads, and memory usage
 */

const { Sequelize, DataTypes } = require('sequelize');
const AdminCore = require('../src/core/AdminCore');
const SequelizeAdapter = require('../src/adapters/orm/SequelizeAdapter');
const LocalStorageAdapter = require('../src/storage/LocalStorageAdapter');
const fs = require('fs');
const path = require('path');

describe('File Upload Performance Tests', () => {
  let sequelize;
  let Product;
  let admin;
  let testDir;

  beforeAll(async () => {
    testDir = path.join(__dirname, 'test-perf-uploads');
    if (!fs.existsSync(testDir)) {
      fs.mkdirSync(testDir, { recursive: true });
    }

    sequelize = new Sequelize('sqlite::memory:', { logging: false });

    Product = sequelize.define('Product', {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      name: { type: DataTypes.STRING, allowNull: false },
      image: { type: DataTypes.STRING, allowNull: true }
    });

    await sequelize.sync();

    admin = new AdminCore({
      sequelize,
      models: [Product],
      auth: { enabled: false }
    });

    const localStorage = new LocalStorageAdapter({
      uploadDir: testDir,
      baseUrl: '/uploads'
    });

    admin.configureStorage('local', localStorage);
    admin.configureFileField('Product', 'image', {
      storage: 'local',
      maxSize: 50 * 1024 * 1024, // 50MB for performance testing
      allowedMimeTypes: ['image/jpeg', 'image/png']
    });

    const ormAdapter = new SequelizeAdapter(sequelize);
    await admin.init(ormAdapter);
  });

  afterAll(async () => {
    await sequelize.close();
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
  });

  describe('Large File Upload Performance', () => {
    test('should upload 5MB file in reasonable time', async () => {
      const uploadManager = admin.getUploadManager();
      const product = await Product.create({ name: 'Large File Test' });

      // Create 5MB file
      const mockFile = {
        fieldname: 'image',
        originalname: 'large-5mb.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        buffer: Buffer.alloc(5 * 1024 * 1024),
        size: 5 * 1024 * 1024
      };

      const startTime = Date.now();
      const result = await uploadManager.handleUpload(mockFile, {
        modelName: 'Product',
        fieldName: 'image',
        recordId: product.id
      });
      const duration = Date.now() - startTime;

      expect(result).toBeDefined();
      expect(result.key).toBeDefined();
      expect(duration).toBeLessThan(5000); // Should complete in under 5 seconds

      // Cleanup
      await uploadManager.handleDelete(result.key, {
        modelName: 'Product',
        fieldName: 'image'
      });
    });

    test('should upload 10MB file in reasonable time', async () => {
      const uploadManager = admin.getUploadManager();
      const product = await Product.create({ name: 'Large File Test 10MB' });

      // Create 10MB file
      const mockFile = {
        fieldname: 'image',
        originalname: 'large-10mb.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        buffer: Buffer.alloc(10 * 1024 * 1024),
        size: 10 * 1024 * 1024
      };

      const startTime = Date.now();
      const result = await uploadManager.handleUpload(mockFile, {
        modelName: 'Product',
        fieldName: 'image',
        recordId: product.id
      });
      const duration = Date.now() - startTime;

      expect(result).toBeDefined();
      expect(duration).toBeLessThan(10000); // Should complete in under 10 seconds

      // Cleanup
      await uploadManager.handleDelete(result.key, {
        modelName: 'Product',
        fieldName: 'image'
      });
    });
  });

  describe('Concurrent Upload Performance', () => {
    test('should handle 5 concurrent uploads', async () => {
      const uploadManager = admin.getUploadManager();
      
      // Create products
      const products = await Promise.all(
        Array.from({ length: 5 }, (_, i) => 
          Product.create({ name: `Concurrent Product ${i}` })
        )
      );

      // Create upload promises
      const uploadPromises = products.map((product, i) => {
        const mockFile = {
          fieldname: 'image',
          originalname: `concurrent-${i}.jpg`,
          encoding: '7bit',
          mimetype: 'image/jpeg',
          buffer: Buffer.alloc(1024 * 1024), // 1MB each
          size: 1024 * 1024
        };

        return uploadManager.handleUpload(mockFile, {
          modelName: 'Product',
          fieldName: 'image',
          recordId: product.id
        });
      });

      const startTime = Date.now();
      const results = await Promise.all(uploadPromises);
      const duration = Date.now() - startTime;

      expect(results).toHaveLength(5);
      results.forEach(result => {
        expect(result).toBeDefined();
        expect(result.key).toBeDefined();
      });
      expect(duration).toBeLessThan(10000); // Should complete in under 10 seconds

      // Cleanup
      await Promise.all(
        results.map(result =>
          uploadManager.handleDelete(result.key, {
            modelName: 'Product',
            fieldName: 'image'
          })
        )
      );
    });

    test('should handle 10 concurrent uploads', async () => {
      const uploadManager = admin.getUploadManager();
      
      const products = await Promise.all(
        Array.from({ length: 10 }, (_, i) => 
          Product.create({ name: `Concurrent Product ${i}` })
        )
      );

      const uploadPromises = products.map((product, i) => {
        const mockFile = {
          fieldname: 'image',
          originalname: `concurrent-${i}.jpg`,
          encoding: '7bit',
          mimetype: 'image/jpeg',
          buffer: Buffer.alloc(512 * 1024), // 512KB each
          size: 512 * 1024
        };

        return uploadManager.handleUpload(mockFile, {
          modelName: 'Product',
          fieldName: 'image',
          recordId: product.id
        });
      });

      const startTime = Date.now();
      const results = await Promise.all(uploadPromises);
      const duration = Date.now() - startTime;

      expect(results).toHaveLength(10);
      expect(duration).toBeLessThan(15000); // Should complete in under 15 seconds

      // Cleanup
      await Promise.all(
        results.map(result =>
          uploadManager.handleDelete(result.key, {
            modelName: 'Product',
            fieldName: 'image'
          })
        )
      );
    });
  });

  describe('Memory Usage', () => {
    test('should not leak memory during multiple uploads', async () => {
      const uploadManager = admin.getUploadManager();
      const product = await Product.create({ name: 'Memory Test' });

      const initialMemory = process.memoryUsage().heapUsed;
      const uploadedKeys = [];

      // Perform 20 uploads
      for (let i = 0; i < 20; i++) {
        const mockFile = {
          fieldname: 'image',
          originalname: `memory-test-${i}.jpg`,
          encoding: '7bit',
          mimetype: 'image/jpeg',
          buffer: Buffer.alloc(1024 * 1024), // 1MB
          size: 1024 * 1024
        };

        const result = await uploadManager.handleUpload(mockFile, {
          modelName: 'Product',
          fieldName: 'image',
          recordId: product.id
        });

        uploadedKeys.push(result.key);

        // Delete immediately to test cleanup
        await uploadManager.handleDelete(result.key, {
          modelName: 'Product',
          fieldName: 'image'
        });
      }

      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }

      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;

      // Memory increase should be reasonable (less than 50MB)
      expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024);
    });
  });

  describe('Validation Performance', () => {
    test('should validate files quickly', async () => {
      const uploadManager = admin.getUploadManager();
      const product = await Product.create({ name: 'Validation Test' });

      const mockFile = {
        fieldname: 'image',
        originalname: 'validation-test.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        buffer: Buffer.alloc(1024),
        size: 1024
      };

      // Measure validation time
      const iterations = 100;
      const startTime = Date.now();

      for (let i = 0; i < iterations; i++) {
        try {
          await uploadManager.handleUpload(mockFile, {
            modelName: 'Product',
            fieldName: 'image',
            recordId: product.id
          });
        } catch (error) {
          // Ignore errors, we're just testing validation speed
        }
      }

      const duration = Date.now() - startTime;
      const avgTime = duration / iterations;

      // Average validation should be very fast (< 50ms per file)
      expect(avgTime).toBeLessThan(50);
    });
  });
});
