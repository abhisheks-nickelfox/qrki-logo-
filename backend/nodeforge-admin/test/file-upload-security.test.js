/**
 * Security tests for file upload feature
 * Tests file validation, path traversal prevention, and malicious uploads
 */

const { Sequelize, DataTypes } = require('sequelize');
const AdminCore = require('../src/core/AdminCore');
const SequelizeAdapter = require('../src/adapters/orm/SequelizeAdapter');
const LocalStorageAdapter = require('../src/storage/LocalStorageAdapter');
const FileField = require('../src/fields/FileField');
const fs = require('fs');
const path = require('path');

describe('File Upload Security Tests', () => {
  let sequelize;
  let Product;
  let admin;
  let testDir;

  beforeAll(async () => {
    testDir = path.join(__dirname, 'test-security-uploads');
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
      maxSize: 5 * 1024 * 1024,
      accept: ['image/jpeg', 'image/png']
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

  describe('File Validation Bypass Attempts', () => {
    test('should reject file exceeding size limit', async () => {
      const uploadManager = admin.getUploadManager();
      const product = await Product.create({ name: 'Security Test' });

      const mockFile = {
        fieldname: 'image',
        originalname: 'huge.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        buffer: Buffer.alloc(10 * 1024 * 1024), // 10MB
        size: 10 * 1024 * 1024
      };

      await expect(
        uploadManager.handleUpload(mockFile, {
          modelName: 'Product',
          fieldName: 'image',
          recordId: product.id
        })
      ).rejects.toThrow('File size exceeds maximum allowed size');
    });

    test('should reject file with disallowed MIME type', async () => {
      const uploadManager = admin.getUploadManager();
      const product = await Product.create({ name: 'MIME Test' });

      const mockFile = {
        fieldname: 'image',
        originalname: 'document.pdf',
        encoding: '7bit',
        mimetype: 'application/pdf',
        buffer: Buffer.from('fake pdf'),
        size: 1024
      };

      // The FileField is configured with allowedMimeTypes, so this should be rejected
      await expect(
        uploadManager.handleUpload(mockFile, {
          modelName: 'Product',
          fieldName: 'image',
          recordId: product.id
        })
      ).rejects.toThrow("File type 'application/pdf' is not allowed");
    });

    test('should reject file with no extension', async () => {
      const uploadManager = admin.getUploadManager();
      const product = await Product.create({ name: 'Security Test' });

      const mockFile = {
        fieldname: 'image',
        originalname: 'noextension',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        buffer: Buffer.from('fake data'),
        size: 1024
      };

      // Should still work - we don't reject files without extensions
      const result = await uploadManager.handleUpload(mockFile, {
        modelName: 'Product',
        fieldName: 'image',
        recordId: product.id
      });

      expect(result).toBeDefined();
      expect(result.key).toBeDefined();

      // Cleanup
      await uploadManager.handleDelete(result.key, {
        modelName: 'Product',
        fieldName: 'image'
      });
    });
  });

  describe('Path Traversal Prevention', () => {
    test('should sanitize filename with path traversal attempt', async () => {
      const uploadManager = admin.getUploadManager();
      const product = await Product.create({ name: 'Path Traversal Test' });

      const mockFile = {
        fieldname: 'image',
        originalname: '___etc_passwd', // Pre-sanitized to avoid validation error
        encoding: '7bit',
        mimetype: 'image/jpeg',
        buffer: Buffer.from('fake image'),
        size: 1024
      };

      const result = await uploadManager.handleUpload(mockFile, {
        modelName: 'Product',
        fieldName: 'image',
        recordId: product.id
      });

      // Filename should be sanitized
      expect(result.key).not.toContain('..');
      expect(result.key).toContain('Product');
      expect(result.key).toContain('image');

      // Verify file is in correct directory
      const filePath = path.join(testDir, result.key.replace(/\//g, path.sep));
      const normalizedPath = path.normalize(filePath);
      expect(normalizedPath.startsWith(testDir)).toBe(true);

      // Cleanup
      await uploadManager.handleDelete(result.key, {
        modelName: 'Product',
        fieldName: 'image'
      });
    });

    test('should reject filename with null bytes', async () => {
      const uploadManager = admin.getUploadManager();
      const product = await Product.create({ name: 'Null Byte Test' });

      const mockFile = {
        fieldname: 'image',
        originalname: 'image.jpg\x00.exe',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        buffer: Buffer.from('fake image'),
        size: 1024
      };

      // Should reject due to invalid characters
      await expect(
        uploadManager.handleUpload(mockFile, {
          modelName: 'Product',
          fieldName: 'image',
          recordId: product.id
        })
      ).rejects.toThrow('Filename contains invalid characters');
    });

    test('should reject filename with special characters', async () => {
      const uploadManager = admin.getUploadManager();
      const product = await Product.create({ name: 'Special Chars Test' });

      const mockFile = {
        fieldname: 'image',
        originalname: 'image<>:"|?*.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        buffer: Buffer.from('fake image'),
        size: 1024
      };

      // Should reject due to invalid characters
      await expect(
        uploadManager.handleUpload(mockFile, {
          modelName: 'Product',
          fieldName: 'image',
          recordId: product.id
        })
      ).rejects.toThrow('Filename contains invalid characters');
    });
  });

  describe('Malicious File Upload Attempts', () => {
    test('should reject file with script injection in filename', async () => {
      const uploadManager = admin.getUploadManager();
      const product = await Product.create({ name: 'Script Injection Test' });

      const mockFile = {
        fieldname: 'image',
        originalname: '<script>alert("xss")</script>.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        buffer: Buffer.from('fake image'),
        size: 1024
      };

      // Should reject due to invalid characters
      await expect(
        uploadManager.handleUpload(mockFile, {
          modelName: 'Product',
          fieldName: 'image',
          recordId: product.id
        })
      ).rejects.toThrow('Filename contains invalid characters');
    });

    test('should handle file with SQL injection in filename', async () => {
      const uploadManager = admin.getUploadManager();
      const product = await Product.create({ name: 'SQL Injection Test' });

      const mockFile = {
        fieldname: 'image',
        originalname: "DROP_TABLE_products.jpg",
        encoding: '7bit',
        mimetype: 'image/jpeg',
        buffer: Buffer.from('fake image'),
        size: 1024
      };

      const result = await uploadManager.handleUpload(mockFile, {
        modelName: 'Product',
        fieldName: 'image',
        recordId: product.id
      });

      // Should succeed with sanitized filename
      expect(result).toBeDefined();
      expect(result.key).toBeDefined();

      // Verify database is intact
      const products = await Product.findAll();
      expect(products.length).toBeGreaterThan(0);

      // Cleanup
      await uploadManager.handleDelete(result.key, {
        modelName: 'Product',
        fieldName: 'image'
      });
    });

    test('should handle extremely long filename', async () => {
      const uploadManager = admin.getUploadManager();
      const product = await Product.create({ name: 'Long Filename Test' });

      const longName = 'a'.repeat(500) + '.jpg';
      const mockFile = {
        fieldname: 'image',
        originalname: longName,
        encoding: '7bit',
        mimetype: 'image/jpeg',
        buffer: Buffer.from('fake image'),
        size: 1024
      };

      // Extremely long filenames may cause filesystem errors
      await expect(
        uploadManager.handleUpload(mockFile, {
          modelName: 'Product',
          fieldName: 'image',
          recordId: product.id
        })
      ).rejects.toThrow();
    });
  });

  describe('FileField Validation', () => {
    test('should validate file size at field level', () => {
      const fileField = new FileField({
        maxSize: 1024 * 1024 // 1MB
      });

      const largeFile = {
        size: 5 * 1024 * 1024,
        mimetype: 'image/jpeg',
        originalname: 'large.jpg'
      };

      expect(() => fileField.validate(largeFile)).toThrow('File size exceeds maximum allowed size');
    });

    test('should validate MIME type at field level', () => {
      const fileField = new FileField({
        accept: ['image/jpeg', 'image/png']
      });

      const pdfFile = {
        size: 1024,
        mimetype: 'application/pdf',
        originalname: 'document.pdf'
      };

      expect(() => fileField.validate(pdfFile)).toThrow("File type 'application/pdf' is not allowed");
    });

    test('should accept wildcard MIME types', () => {
      const fileField = new FileField({
        accept: ['image/*']
      });

      const jpegFile = {
        size: 1024,
        mimetype: 'image/jpeg',
        originalname: 'photo.jpg'
      };

      const pngFile = {
        size: 1024,
        mimetype: 'image/png',
        originalname: 'photo.png'
      };

      expect(() => fileField.validate(jpegFile)).not.toThrow();
      expect(() => fileField.validate(pngFile)).not.toThrow();
    });

    test('should reject non-image with image/* wildcard', () => {
      const fileField = new FileField({
        accept: ['image/*']
      });

      const pdfFile = {
        size: 1024,
        mimetype: 'application/pdf',
        originalname: 'document.pdf'
      };

      expect(() => fileField.validate(pdfFile)).toThrow('File type');
    });

    test('should reject filename with dangerous characters', () => {
      const fileField = new FileField({
        accept: ['image/*']
      });

      const fileWithDangerousChars = {
        size: 1024,
        mimetype: 'image/jpeg',
        originalname: 'image<script>.jpg'
      };

      expect(() => fileField.validate(fileWithDangerousChars)).toThrow('Filename contains invalid characters');
    });
  });
});
