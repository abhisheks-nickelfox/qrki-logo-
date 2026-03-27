/**
 * LocalStorageAdapter Tests
 */

const LocalStorageAdapter = require('../src/storage/LocalStorageAdapter');
const fs = require('fs').promises;
const path = require('path');

// Test directory
const TEST_UPLOAD_DIR = path.join(__dirname, 'test-uploads');

describe('LocalStorageAdapter', () => {
  let adapter;

  beforeEach(() => {
    adapter = new LocalStorageAdapter({
      uploadDir: TEST_UPLOAD_DIR,
      baseUrl: '/uploads'
    });
  });

  afterEach(async () => {
    // Clean up test directory
    try {
      await fs.rm(TEST_UPLOAD_DIR, { recursive: true, force: true });
    } catch (error) {
      // Ignore errors
    }
  });

  describe('Constructor', () => {
    test('should create adapter with default config', () => {
      const adapter = new LocalStorageAdapter();
      expect(adapter.uploadDir).toBe('uploads');
      expect(adapter.baseUrl).toBe('/uploads');
    });

    test('should create adapter with custom config', () => {
      const adapter = new LocalStorageAdapter({
        uploadDir: 'custom-uploads',
        baseUrl: '/files'
      });
      expect(adapter.uploadDir).toBe('custom-uploads');
      expect(adapter.baseUrl).toBe('/files');
    });

    test('should remove trailing slash from baseUrl', () => {
      const adapter = new LocalStorageAdapter({
        baseUrl: '/uploads/'
      });
      expect(adapter.baseUrl).toBe('/uploads');
    });
  });

  describe('validateConfig()', () => {
    test('should validate valid config', () => {
      expect(() => adapter.validateConfig()).not.toThrow();
    });

    test('should throw error if uploadDir is missing', () => {
      const adapter = new LocalStorageAdapter({ uploadDir: '', baseUrl: '/uploads' });
      expect(() => adapter.validateConfig()).toThrow('uploadDir is required');
    });

    test('should throw error if baseUrl is missing', () => {
      const adapter = new LocalStorageAdapter({ uploadDir: 'uploads', baseUrl: '' });
      expect(() => adapter.validateConfig()).toThrow('baseUrl is required');
    });
  });

  describe('ensureDirectory()', () => {
    test('should create directory if it does not exist', async () => {
      const dirPath = path.join(TEST_UPLOAD_DIR, 'test-dir');
      
      await adapter.ensureDirectory(dirPath);
      
      const stats = await fs.stat(dirPath);
      expect(stats.isDirectory()).toBe(true);
    });

    test('should not throw if directory already exists', async () => {
      const dirPath = path.join(TEST_UPLOAD_DIR, 'test-dir');
      
      await adapter.ensureDirectory(dirPath);
      await expect(adapter.ensureDirectory(dirPath)).resolves.not.toThrow();
    });

    test('should create nested directories', async () => {
      const dirPath = path.join(TEST_UPLOAD_DIR, 'level1', 'level2', 'level3');
      
      await adapter.ensureDirectory(dirPath);
      
      const stats = await fs.stat(dirPath);
      expect(stats.isDirectory()).toBe(true);
    });
  });

  describe('upload()', () => {
    test('should upload file successfully', async () => {
      const file = {
        buffer: Buffer.from('test file content'),
        originalname: 'test.txt',
        mimetype: 'text/plain',
        size: 17
      };
      const options = {
        modelName: 'User',
        fieldName: 'avatar',
        recordId: 123
      };

      const result = await adapter.upload(file, options);

      expect(result).toHaveProperty('url');
      expect(result).toHaveProperty('key');
      expect(result.url).toContain('/uploads/');
      expect(result.key).toContain('User/avatar/');
    });

    test('should create subdirectories', async () => {
      const file = {
        buffer: Buffer.from('test'),
        originalname: 'test.txt',
        mimetype: 'text/plain',
        size: 4
      };
      const options = {
        modelName: 'Product',
        fieldName: 'image',
        recordId: 456
      };

      await adapter.upload(file, options);

      const dirPath = path.join(TEST_UPLOAD_DIR, 'Product', 'image');
      const stats = await fs.stat(dirPath);
      expect(stats.isDirectory()).toBe(true);
    });

    test('should write file content correctly', async () => {
      const content = 'Hello, World!';
      const file = {
        buffer: Buffer.from(content),
        originalname: 'hello.txt',
        mimetype: 'text/plain',
        size: content.length
      };
      const options = {
        modelName: 'Test',
        fieldName: 'file',
        recordId: 1
      };

      const result = await adapter.upload(file, options);
      
      const filePath = path.join(TEST_UPLOAD_DIR, result.key);
      const savedContent = await fs.readFile(filePath, 'utf8');
      expect(savedContent).toBe(content);
    });

    test('should generate unique filenames', async () => {
      const file = {
        buffer: Buffer.from('test'),
        originalname: 'test.txt',
        mimetype: 'text/plain',
        size: 4
      };
      const options = {
        modelName: 'User',
        fieldName: 'avatar',
        recordId: 1
      };

      const result1 = await adapter.upload(file, options);
      
      // Wait a bit to ensure different timestamp
      await new Promise(resolve => setTimeout(resolve, 10));
      
      const result2 = await adapter.upload(file, options);

      expect(result1.key).not.toBe(result2.key);
    });

    test('should handle binary files', async () => {
      const buffer = Buffer.from([0x89, 0x50, 0x4E, 0x47]); // PNG header
      const file = {
        buffer,
        originalname: 'image.png',
        mimetype: 'image/png',
        size: buffer.length
      };
      const options = {
        modelName: 'User',
        fieldName: 'avatar',
        recordId: 1
      };

      const result = await adapter.upload(file, options);
      
      const filePath = path.join(TEST_UPLOAD_DIR, result.key);
      const savedBuffer = await fs.readFile(filePath);
      expect(savedBuffer).toEqual(buffer);
    });
  });

  describe('delete()', () => {
    test('should delete existing file', async () => {
      // First upload a file
      const file = {
        buffer: Buffer.from('test'),
        originalname: 'test.txt',
        mimetype: 'text/plain',
        size: 4
      };
      const options = {
        modelName: 'User',
        fieldName: 'avatar',
        recordId: 1
      };

      const { key } = await adapter.upload(file, options);
      
      // Verify file exists
      const filePath = path.join(TEST_UPLOAD_DIR, key);
      await expect(fs.access(filePath)).resolves.not.toThrow();
      
      // Delete file
      const result = await adapter.delete(key);
      
      expect(result).toBe(true);
      
      // Verify file is deleted
      await expect(fs.access(filePath)).rejects.toThrow();
    });

    test('should return true for non-existent file', async () => {
      const result = await adapter.delete('non-existent/file.txt');
      expect(result).toBe(true);
    });

    test('should return false for empty key', async () => {
      const result = await adapter.delete('');
      expect(result).toBe(false);
    });

    test('should return false for null key', async () => {
      const result = await adapter.delete(null);
      expect(result).toBe(false);
    });
  });

  describe('getUrl()', () => {
    test('should generate correct URL', () => {
      const key = 'User/avatar/test-123.png';
      const url = adapter.getUrl(key);
      expect(url).toBe('/uploads/User/avatar/test-123.png');
    });

    test('should handle Windows path separators', () => {
      const key = 'User\\avatar\\test-123.png';
      const url = adapter.getUrl(key);
      expect(url).toBe('/uploads/User/avatar/test-123.png');
    });

    test('should return empty string for empty key', () => {
      const url = adapter.getUrl('');
      expect(url).toBe('');
    });

    test('should return empty string for null key', () => {
      const url = adapter.getUrl(null);
      expect(url).toBe('');
    });

    test('should work with custom baseUrl', () => {
      const adapter = new LocalStorageAdapter({
        uploadDir: TEST_UPLOAD_DIR,
        baseUrl: '/files'
      });
      const key = 'User/avatar/test.png';
      const url = adapter.getUrl(key);
      expect(url).toBe('/files/User/avatar/test.png');
    });
  });

  describe('exists()', () => {
    test('should return true for existing file', async () => {
      const file = {
        buffer: Buffer.from('test'),
        originalname: 'test.txt',
        mimetype: 'text/plain',
        size: 4
      };
      const options = {
        modelName: 'User',
        fieldName: 'avatar',
        recordId: 1
      };

      const { key } = await adapter.upload(file, options);
      const exists = await adapter.exists(key);
      
      expect(exists).toBe(true);
    });

    test('should return false for non-existent file', async () => {
      const exists = await adapter.exists('non-existent/file.txt');
      expect(exists).toBe(false);
    });
  });

  describe('getStats()', () => {
    test('should return file stats', async () => {
      const content = 'test content';
      const file = {
        buffer: Buffer.from(content),
        originalname: 'test.txt',
        mimetype: 'text/plain',
        size: content.length
      };
      const options = {
        modelName: 'User',
        fieldName: 'avatar',
        recordId: 1
      };

      const { key } = await adapter.upload(file, options);
      const stats = await adapter.getStats(key);
      
      expect(stats.isFile()).toBe(true);
      expect(stats.size).toBe(content.length);
    });

    test('should throw error for non-existent file', async () => {
      await expect(adapter.getStats('non-existent/file.txt')).rejects.toThrow();
    });
  });
});
