/**
 * UploadManager Tests
 */

const UploadManager = require('../src/upload/UploadManager');
const FileField = require('../src/fields/FileField');
const StorageAdapter = require('../src/storage/StorageAdapter');
const { ValidationError } = require('../src/errors');

// Mock multer
const mockMulter = jest.fn(() => ({
  single: jest.fn(() => 'multer-middleware')
}));
mockMulter.memoryStorage = jest.fn();

jest.mock('multer', () => mockMulter, { virtual: true });

// Mock storage adapter
class MockStorageAdapter extends StorageAdapter {
  constructor() {
    super();
    this.uploadedFiles = [];
    this.deletedKeys = [];
  }

  async upload(file, options) {
    this.uploadedFiles.push({ file, options });
    return {
      url: `https://example.com/${options.modelName}/${options.fieldName}/${file.originalname}`,
      key: `${options.modelName}/${options.fieldName}/${file.originalname}`
    };
  }

  async delete(key) {
    this.deletedKeys.push(key);
    return true;
  }

  getUrl(key) {
    return `https://example.com/${key}`;
  }
}

describe('UploadManager', () => {
  let uploadManager;
  let mockAdapter;

  beforeEach(() => {
    uploadManager = new UploadManager();
    mockAdapter = new MockStorageAdapter();
  });

  describe('Constructor', () => {
    test('should create upload manager with default config', () => {
      expect(uploadManager.defaultStorage).toBe('local');
    });

    test('should create upload manager with custom default storage', () => {
      const manager = new UploadManager({ defaultStorage: 'cloudinary' });
      expect(manager.defaultStorage).toBe('cloudinary');
    });
  });

  describe('registerStorage()', () => {
    test('should register storage adapter', () => {
      uploadManager.registerStorage('test', mockAdapter);
      expect(uploadManager.hasStorage('test')).toBe(true);
    });

    test('should throw error if name is missing', () => {
      expect(() => {
        uploadManager.registerStorage('', mockAdapter);
      }).toThrow('Storage adapter name is required');
    });

    test('should throw error if adapter is missing', () => {
      expect(() => {
        uploadManager.registerStorage('test', null);
      }).toThrow('Storage adapter instance is required');
    });

    test('should throw error if adapter missing upload method', () => {
      const invalidAdapter = {
        delete: () => {},
        getUrl: () => {}
      };
      
      expect(() => {
        uploadManager.registerStorage('test', invalidAdapter);
      }).toThrow('Storage adapter must have an upload() method');
    });

    test('should throw error if adapter missing delete method', () => {
      const invalidAdapter = {
        upload: () => {},
        getUrl: () => {}
      };
      
      expect(() => {
        uploadManager.registerStorage('test', invalidAdapter);
      }).toThrow('Storage adapter must have a delete() method');
    });

    test('should throw error if adapter missing getUrl method', () => {
      const invalidAdapter = {
        upload: () => {},
        delete: () => {}
      };
      
      expect(() => {
        uploadManager.registerStorage('test', invalidAdapter);
      }).toThrow('Storage adapter must have a getUrl() method');
    });

    test('should allow registering multiple adapters', () => {
      const adapter1 = new MockStorageAdapter();
      const adapter2 = new MockStorageAdapter();
      
      uploadManager.registerStorage('adapter1', adapter1);
      uploadManager.registerStorage('adapter2', adapter2);
      
      expect(uploadManager.hasStorage('adapter1')).toBe(true);
      expect(uploadManager.hasStorage('adapter2')).toBe(true);
    });
  });

  describe('getStorage()', () => {
    test('should get registered storage adapter', () => {
      uploadManager.registerStorage('test', mockAdapter);
      const adapter = uploadManager.getStorage('test');
      expect(adapter).toBe(mockAdapter);
    });

    test('should throw error if adapter not found', () => {
      expect(() => {
        uploadManager.getStorage('nonexistent');
      }).toThrow("Storage adapter 'nonexistent' not found");
    });

    test('should list available adapters in error message', () => {
      uploadManager.registerStorage('local', mockAdapter);
      uploadManager.registerStorage('cloudinary', mockAdapter);
      
      expect(() => {
        uploadManager.getStorage('s3');
      }).toThrow('Available adapters: local, cloudinary');
    });
  });

  describe('hasStorage()', () => {
    test('should return true for registered adapter', () => {
      uploadManager.registerStorage('test', mockAdapter);
      expect(uploadManager.hasStorage('test')).toBe(true);
    });

    test('should return false for unregistered adapter', () => {
      expect(uploadManager.hasStorage('nonexistent')).toBe(false);
    });
  });

  describe('registerFileField()', () => {
    test('should register file field', () => {
      const fileField = new FileField({ storage: 'cloudinary' });
      uploadManager.registerFileField('User', 'avatar', fileField);
      
      const retrieved = uploadManager.getFileField('User', 'avatar');
      expect(retrieved).toBe(fileField);
    });

    test('should allow registering multiple fields', () => {
      const field1 = new FileField();
      const field2 = new FileField();
      
      uploadManager.registerFileField('User', 'avatar', field1);
      uploadManager.registerFileField('Product', 'image', field2);
      
      expect(uploadManager.getFileField('User', 'avatar')).toBe(field1);
      expect(uploadManager.getFileField('Product', 'image')).toBe(field2);
    });
  });

  describe('getFileField()', () => {
    test('should get registered file field', () => {
      const fileField = new FileField();
      uploadManager.registerFileField('User', 'avatar', fileField);
      
      const retrieved = uploadManager.getFileField('User', 'avatar');
      expect(retrieved).toBe(fileField);
    });

    test('should return null for unregistered field', () => {
      const retrieved = uploadManager.getFileField('User', 'avatar');
      expect(retrieved).toBeNull();
    });
  });

  describe('handleUpload()', () => {
    beforeEach(() => {
      uploadManager.registerStorage('local', mockAdapter);
    });

    test('should upload file successfully', async () => {
      const file = {
        buffer: Buffer.from('test'),
        originalname: 'test.png',
        mimetype: 'image/png',
        size: 4
      };
      const options = {
        modelName: 'User',
        fieldName: 'avatar',
        recordId: 123
      };

      const result = await uploadManager.handleUpload(file, options);

      expect(result).toHaveProperty('url');
      expect(result).toHaveProperty('key');
      expect(mockAdapter.uploadedFiles).toHaveLength(1);
    });

    test('should throw error if modelName is missing', async () => {
      const file = { buffer: Buffer.from('test'), originalname: 'test.png', mimetype: 'image/png', size: 4 };
      
      await expect(uploadManager.handleUpload(file, {
        fieldName: 'avatar',
        recordId: 123
      })).rejects.toThrow('modelName is required');
    });

    test('should throw error if fieldName is missing', async () => {
      const file = { buffer: Buffer.from('test'), originalname: 'test.png', mimetype: 'image/png', size: 4 };
      
      await expect(uploadManager.handleUpload(file, {
        modelName: 'User',
        recordId: 123
      })).rejects.toThrow('fieldName is required');
    });

    test('should throw error if recordId is missing', async () => {
      const file = { buffer: Buffer.from('test'), originalname: 'test.png', mimetype: 'image/png', size: 4 };
      
      await expect(uploadManager.handleUpload(file, {
        modelName: 'User',
        fieldName: 'avatar'
      })).rejects.toThrow('recordId is required');
    });

    test('should throw error if file is missing', async () => {
      await expect(uploadManager.handleUpload(null, {
        modelName: 'User',
        fieldName: 'avatar',
        recordId: 123
      })).rejects.toThrow('file is required');
    });

    test('should use default storage if not specified', async () => {
      const file = { buffer: Buffer.from('test'), originalname: 'test.png', mimetype: 'image/png', size: 4 };
      const options = {
        modelName: 'User',
        fieldName: 'avatar',
        recordId: 123
      };

      await uploadManager.handleUpload(file, options);

      expect(mockAdapter.uploadedFiles).toHaveLength(1);
    });

    test('should use storage from options', async () => {
      const adapter2 = new MockStorageAdapter();
      uploadManager.registerStorage('cloudinary', adapter2);

      const file = { buffer: Buffer.from('test'), originalname: 'test.png', mimetype: 'image/png', size: 4 };
      const options = {
        modelName: 'User',
        fieldName: 'avatar',
        recordId: 123,
        storage: 'cloudinary'
      };

      await uploadManager.handleUpload(file, options);

      expect(adapter2.uploadedFiles).toHaveLength(1);
      expect(mockAdapter.uploadedFiles).toHaveLength(0);
    });

    test('should use storage from file field', async () => {
      const adapter2 = new MockStorageAdapter();
      uploadManager.registerStorage('cloudinary', adapter2);
      
      const fileField = new FileField({ storage: 'cloudinary' });
      uploadManager.registerFileField('User', 'avatar', fileField);

      const file = { buffer: Buffer.from('test'), originalname: 'test.png', mimetype: 'image/png', size: 4 };
      const options = {
        modelName: 'User',
        fieldName: 'avatar',
        recordId: 123
      };

      await uploadManager.handleUpload(file, options);

      expect(adapter2.uploadedFiles).toHaveLength(1);
      expect(mockAdapter.uploadedFiles).toHaveLength(0);
    });

    test('should validate file if field configuration exists', async () => {
      const fileField = new FileField({
        maxSize: 100,
        accept: ['image/png']
      });
      uploadManager.registerFileField('User', 'avatar', fileField);

      const file = {
        buffer: Buffer.from('test'),
        originalname: 'test.png',
        mimetype: 'image/jpeg', // Wrong type
        size: 4
      };
      const options = {
        modelName: 'User',
        fieldName: 'avatar',
        recordId: 123
      };

      await expect(uploadManager.handleUpload(file, options)).rejects.toThrow('not allowed');
    });

    test('should throw error if storage adapter not found', async () => {
      const file = { buffer: Buffer.from('test'), originalname: 'test.png', mimetype: 'image/png', size: 4 };
      const options = {
        modelName: 'User',
        fieldName: 'avatar',
        recordId: 123,
        storage: 'nonexistent'
      };

      await expect(uploadManager.handleUpload(file, options)).rejects.toThrow("Storage adapter 'nonexistent' not found");
    });
  });

  describe('handleDelete()', () => {
    beforeEach(() => {
      uploadManager.registerStorage('local', mockAdapter);
    });

    test('should delete file successfully', async () => {
      const result = await uploadManager.handleDelete('test-key');

      expect(result).toBe(true);
      expect(mockAdapter.deletedKeys).toContain('test-key');
    });

    test('should return false for empty key', async () => {
      const result = await uploadManager.handleDelete('');
      expect(result).toBe(false);
    });

    test('should return false for null key', async () => {
      const result = await uploadManager.handleDelete(null);
      expect(result).toBe(false);
    });

    test('should use default storage if not specified', async () => {
      await uploadManager.handleDelete('test-key');
      expect(mockAdapter.deletedKeys).toContain('test-key');
    });

    test('should use storage from options', async () => {
      const adapter2 = new MockStorageAdapter();
      uploadManager.registerStorage('cloudinary', adapter2);

      await uploadManager.handleDelete('test-key', { storage: 'cloudinary' });

      expect(adapter2.deletedKeys).toContain('test-key');
      expect(mockAdapter.deletedKeys).toHaveLength(0);
    });

    test('should use storage from file field', async () => {
      const adapter2 = new MockStorageAdapter();
      uploadManager.registerStorage('cloudinary', adapter2);
      
      const fileField = new FileField({ storage: 'cloudinary' });
      uploadManager.registerFileField('User', 'avatar', fileField);

      await uploadManager.handleDelete('test-key', {
        modelName: 'User',
        fieldName: 'avatar'
      });

      expect(adapter2.deletedKeys).toContain('test-key');
      expect(mockAdapter.deletedKeys).toHaveLength(0);
    });
  });

  describe('createMiddleware()', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    test('should create multer middleware', () => {
      const middleware = uploadManager.createMiddleware();
      expect(middleware).toBe('multer-middleware');
      expect(mockMulter).toHaveBeenCalled();
    });

    test('should use default max size', () => {
      uploadManager.createMiddleware();
      
      const multerConfig = mockMulter.mock.calls[0][0];
      expect(multerConfig.limits.fileSize).toBe(5 * 1024 * 1024);
    });

    test('should use max size from options', () => {
      uploadManager.createMiddleware({
        maxSize: 10 * 1024 * 1024
      });
      
      const multerConfig = mockMulter.mock.calls[0][0];
      expect(multerConfig.limits.fileSize).toBe(10 * 1024 * 1024);
    });

    test('should use max size from file field', () => {
      const fileField = new FileField({ maxSize: 2 * 1024 * 1024 });
      uploadManager.registerFileField('User', 'avatar', fileField);

      uploadManager.createMiddleware({
        modelName: 'User',
        fieldName: 'avatar'
      });
      
      const multerConfig = mockMulter.mock.calls[0][0];
      expect(multerConfig.limits.fileSize).toBe(2 * 1024 * 1024);
    });

    test('should configure file filter for MIME types', () => {
      uploadManager.createMiddleware({
        accept: ['image/png', 'image/jpeg']
      });
      
      const multerConfig = mockMulter.mock.calls[0][0];
      expect(typeof multerConfig.fileFilter).toBe('function');
    });

    test('should accept valid MIME type', () => {
      uploadManager.createMiddleware({
        accept: ['image/png']
      });
      
      const multerConfig = mockMulter.mock.calls[0][0];
      const mockReq = {};
      const mockFile = { mimetype: 'image/png' };
      const mockCb = jest.fn();
      
      multerConfig.fileFilter(mockReq, mockFile, mockCb);
      
      expect(mockCb).toHaveBeenCalledWith(null, true);
    });

    test('should reject invalid MIME type', () => {
      uploadManager.createMiddleware({
        accept: ['image/png']
      });
      
      const multerConfig = mockMulter.mock.calls[0][0];
      const mockReq = {};
      const mockFile = { mimetype: 'image/jpeg' };
      const mockCb = jest.fn();
      
      multerConfig.fileFilter(mockReq, mockFile, mockCb);
      
      const callArgs = mockCb.mock.calls[0];
      expect(callArgs[0]).toBeInstanceOf(ValidationError);
      expect(callArgs[0].message).toContain('not allowed');
    });

    test('should accept wildcard MIME type pattern', () => {
      uploadManager.createMiddleware({
        accept: ['image/*']
      });
      
      const multerConfig = mockMulter.mock.calls[0][0];
      const mockReq = {};
      const mockFile = { mimetype: 'image/jpeg' };
      const mockCb = jest.fn();
      
      multerConfig.fileFilter(mockReq, mockFile, mockCb);
      
      expect(mockCb).toHaveBeenCalledWith(null, true);
    });
  });

  describe('getStorageNames()', () => {
    test('should return empty array initially', () => {
      expect(uploadManager.getStorageNames()).toEqual([]);
    });

    test('should return registered storage names', () => {
      uploadManager.registerStorage('local', mockAdapter);
      uploadManager.registerStorage('cloudinary', mockAdapter);

      const names = uploadManager.getStorageNames();
      expect(names).toContain('local');
      expect(names).toContain('cloudinary');
      expect(names).toHaveLength(2);
    });
  });

  describe('getFileFields()', () => {
    test('should return empty array initially', () => {
      expect(uploadManager.getFileFields()).toEqual([]);
    });

    test('should return registered file fields', () => {
      const field1 = new FileField();
      const field2 = new FileField();
      
      uploadManager.registerFileField('User', 'avatar', field1);
      uploadManager.registerFileField('Product', 'image', field2);

      const fields = uploadManager.getFileFields();
      expect(fields).toHaveLength(2);
      expect(fields[0]).toEqual({
        modelName: 'User',
        fieldName: 'avatar',
        fileField: field1
      });
      expect(fields[1]).toEqual({
        modelName: 'Product',
        fieldName: 'image',
        fileField: field2
      });
    });
  });

  describe('clearStorage()', () => {
    test('should clear all storage adapters', () => {
      uploadManager.registerStorage('local', mockAdapter);
      uploadManager.registerStorage('cloudinary', mockAdapter);

      uploadManager.clearStorage();

      expect(uploadManager.getStorageNames()).toEqual([]);
    });
  });

  describe('clearFileFields()', () => {
    test('should clear all file fields', () => {
      const fileField = new FileField();
      uploadManager.registerFileField('User', 'avatar', fileField);

      uploadManager.clearFileFields();

      expect(uploadManager.getFileFields()).toEqual([]);
    });
  });
});
