/**
 * Integration tests for file upload feature
 * Tests the full upload/delete flow with real database
 */

const { Sequelize, DataTypes } = require('sequelize');
const AdminCore = require('../src/core/AdminCore');
const SequelizeAdapter = require('../src/adapters/orm/SequelizeAdapter');
const FileField = require('../src/fields/FileField');
const LocalStorageAdapter = require('../src/storage/LocalStorageAdapter');
const fs = require('fs');
const path = require('path');

describe('File Upload Integration Tests', () => {
  let sequelize;
  let Product;
  let admin;
  let testDir;

  beforeAll(async () => {
    // Create test directory
    testDir = path.join(__dirname, 'test-uploads');
    if (!fs.existsSync(testDir)) {
      fs.mkdirSync(testDir, { recursive: true });
    }

    // Setup database
    sequelize = new Sequelize('sqlite::memory:', {
      logging: false
    });

    // Define Product model with file field
    Product = sequelize.define('Product', {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false
      },
      image: {
        type: DataTypes.STRING,
        allowNull: true
      }
    });

    await sequelize.sync();

    // Initialize AdminCore
    admin = new AdminCore({
      sequelize,
      models: [Product],
      auth: {
        enabled: false
      }
    });

    // Configure file upload
    const localStorage = new LocalStorageAdapter({
      uploadDir: testDir,
      baseUrl: '/uploads'
    });

    admin.configureStorage('local', localStorage);
    admin.configureFileField('Product', 'image', {
      storage: 'local',
      maxSize: 5 * 1024 * 1024,
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/gif']
    });

    const ormAdapter = new SequelizeAdapter(sequelize);
    await admin.init(ormAdapter);
  });

  afterAll(async () => {
    await sequelize.close();
    
    // Cleanup test directory
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
  });

  describe('Full Upload Flow', () => {
    let productId;
    let uploadedKey;

    beforeEach(async () => {
      // Create a fresh product for each test
      const product = await Product.create({
        name: 'Test Product ' + Date.now()
      });
      productId = product.id;
    });

    test('should upload file to product', async () => {
      const uploadManager = admin.getUploadManager();
      
      // Create mock file
      const mockFile = {
        fieldname: 'image',
        originalname: 'test-image.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        buffer: Buffer.from('fake image data'),
        size: 1024
      };

      // Upload file
      const result = await uploadManager.handleUpload(mockFile, {
        modelName: 'Product',
        fieldName: 'image',
        recordId: productId
      });

      expect(result).toBeDefined();
      expect(result.url).toBeDefined();
      expect(result.key).toBeDefined();
      expect(result.key).toContain('Product');
      expect(result.key).toContain('image');

      uploadedKey = result.key;

      // Update product with file key
      await Product.update(
        { image: result.key },
        { where: { id: productId } }
      );

      // Verify file was saved
      const product = await Product.findByPk(productId);
      expect(product.image).toBe(result.key);
    });

    test('should delete file from product', async () => {
      const uploadManager = admin.getUploadManager();
      
      // First upload a file
      const mockFile = {
        fieldname: 'image',
        originalname: 'test-delete.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        buffer: Buffer.from('file to delete'),
        size: 512
      };

      const result = await uploadManager.handleUpload(mockFile, {
        modelName: 'Product',
        fieldName: 'image',
        recordId: productId
      });

      await Product.update(
        { image: result.key },
        { where: { id: productId } }
      );

      // Verify file was uploaded
      let product = await Product.findByPk(productId);
      expect(product.image).toBe(result.key);

      // Now delete it
      await uploadManager.handleDelete(result.key, {
        modelName: 'Product',
        fieldName: 'image'
      });

      // Update product
      await Product.update(
        { image: null },
        { where: { id: productId } }
      );

      // Verify product image is null
      const updatedProduct = await Product.findByPk(productId);
      expect(updatedProduct.image).toBeNull();
    });
  });

  describe('Validation Integration', () => {
    test('should reject file that is too large', async () => {
      const uploadManager = admin.getUploadManager();
      
      const mockFile = {
        fieldname: 'image',
        originalname: 'large-image.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        buffer: Buffer.alloc(10 * 1024 * 1024), // 10MB
        size: 10 * 1024 * 1024
      };

      await expect(
        uploadManager.handleUpload(mockFile, {
          modelName: 'Product',
          fieldName: 'image',
          recordId: 1
        })
      ).rejects.toThrow('File size exceeds maximum allowed size');
    });
  });

  describe('Multiple Products', () => {
    test('should handle uploads for multiple products', async () => {
      const uploadManager = admin.getUploadManager();
      
      // Create multiple products
      const product1 = await Product.create({ name: 'Product 1' });
      const product2 = await Product.create({ name: 'Product 2' });

      // Upload files for both products
      const mockFile1 = {
        fieldname: 'image',
        originalname: 'product1.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        buffer: Buffer.from('product 1 image'),
        size: 1024
      };

      const mockFile2 = {
        fieldname: 'image',
        originalname: 'product2.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        buffer: Buffer.from('product 2 image'),
        size: 1024
      };

      const result1 = await uploadManager.handleUpload(mockFile1, {
        modelName: 'Product',
        fieldName: 'image',
        recordId: product1.id
      });
      
      const result2 = await uploadManager.handleUpload(mockFile2, {
        modelName: 'Product',
        fieldName: 'image',
        recordId: product2.id
      });

      expect(result1.key).not.toBe(result2.key);

      // Update products
      await product1.update({ image: result1.key });
      await product2.update({ image: result2.key });

      // Verify products have different images
      const updatedProduct1 = await Product.findByPk(product1.id);
      const updatedProduct2 = await Product.findByPk(product2.id);
      
      expect(updatedProduct1.image).toBe(result1.key);
      expect(updatedProduct2.image).toBe(result2.key);
      expect(updatedProduct1.image).not.toBe(updatedProduct2.image);

      // Cleanup
      await uploadManager.handleDelete(result1.key, {
        modelName: 'Product',
        fieldName: 'image'
      });
      await uploadManager.handleDelete(result2.key, {
        modelName: 'Product',
        fieldName: 'image'
      });
    });
  });
});

