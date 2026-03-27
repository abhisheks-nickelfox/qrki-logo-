/**
 * UploadRoutes Tests
 */

const UploadRoutes = require('../src/api/UploadRoutes');
const UploadManager = require('../src/upload/UploadManager');
const { ValidationError } = require('../src/errors');

// Mock multer
const mockMulter = jest.fn(() => ({
  single: jest.fn((fieldName) => (req, res, next) => {
    // Simulate multer middleware
    req.file = {
      fieldname: fieldName,
      originalname: 'test.jpg',
      mimetype: 'image/jpeg',
      size: 1024,
      buffer: Buffer.from('test')
    };
    next();
  })
}));
mockMulter.memoryStorage = jest.fn(() => ({}));

jest.mock('multer', () => mockMulter, { virtual: true });

// Mock adapter
class MockAdapter {
  constructor() {
    this.records = new Map();
    this.nextId = 1;
  }

  async findById(modelName, id) {
    const key = `${modelName}:${id}`;
    return this.records.get(key) || null;
  }

  async update(modelName, id, data) {
    const key = `${modelName}:${id}`;
    const record = this.records.get(key);
    if (record) {
      Object.assign(record, data);
    }
    return record;
  }

  createRecord(modelName, data) {
    const id = this.nextId++;
    const key = `${modelName}:${id}`;
    this.records.set(key, { id, ...data });
    return { id, ...data };
  }
}

// Mock storage adapter
class MockStorageAdapter {
  async upload(file, options) {
    return {
      url: `https://example.com/${file.originalname}`,
      key: `test-key-${file.originalname}`
    };
  }

  async delete(key) {
    return true;
  }

  getUrl(key) {
    return `https://example.com/${key}`;
  }
}

describe('UploadRoutes', () => {
  let uploadRoutes;
  let uploadManager;
  let adapter;
  let mockRouter;

  beforeEach(() => {
    adapter = new MockAdapter();
    uploadManager = new UploadManager();
    uploadManager.registerStorage('local', new MockStorageAdapter());
    
    uploadRoutes = new UploadRoutes({
      uploadManager,
      adapter
    });

    // Mock Express router
    mockRouter = {
      post: jest.fn(),
      delete: jest.fn()
    };
  });

  describe('Constructor', () => {
    test('should create UploadRoutes with required options', () => {
      expect(uploadRoutes.uploadManager).toBe(uploadManager);
      expect(uploadRoutes.adapter).toBe(adapter);
    });

    test('should throw error if uploadManager is missing', () => {
      expect(() => {
        new UploadRoutes({ adapter });
      }).toThrow('uploadManager is required');
    });

    test('should throw error if adapter is missing', () => {
      expect(() => {
        new UploadRoutes({ uploadManager });
      }).toThrow('adapter is required');
    });

    test('should accept optional authMiddleware', () => {
      const authMiddleware = jest.fn();
      const routes = new UploadRoutes({
        uploadManager,
        adapter,
        authMiddleware
      });
      expect(routes.authMiddleware).toBe(authMiddleware);
    });
  });

  describe('generateRoutes()', () => {
    test('should generate routes for file fields', () => {
      uploadRoutes.generateRoutes(mockRouter, 'User', ['avatar', 'cover']);

      expect(mockRouter.post).toHaveBeenCalledTimes(2);
      expect(mockRouter.delete).toHaveBeenCalledTimes(2);
    });

    test('should throw error if router is missing', () => {
      expect(() => {
        uploadRoutes.generateRoutes(null, 'User', ['avatar']);
      }).toThrow('router is required');
    });

    test('should throw error if modelName is missing', () => {
      expect(() => {
        uploadRoutes.generateRoutes(mockRouter, '', ['avatar']);
      }).toThrow('modelName is required');
    });

    test('should handle empty file fields array', () => {
      uploadRoutes.generateRoutes(mockRouter, 'User', []);

      expect(mockRouter.post).not.toHaveBeenCalled();
      expect(mockRouter.delete).not.toHaveBeenCalled();
    });
  });

  describe('createUploadRoute()', () => {
    test('should create POST route with correct path', () => {
      uploadRoutes.createUploadRoute(mockRouter, 'User', 'avatar');

      expect(mockRouter.post).toHaveBeenCalledWith(
        '/:id/upload/avatar',
        expect.any(Function),
        expect.any(Function)
      );
    });

    test('should include auth middleware if provided', () => {
      const authMiddleware = jest.fn();
      const routes = new UploadRoutes({
        uploadManager,
        adapter,
        authMiddleware
      });

      routes.createUploadRoute(mockRouter, 'User', 'avatar');

      const middlewares = mockRouter.post.mock.calls[0][1];
      expect(mockRouter.post.mock.calls[0].length).toBe(4); // path + auth + multer + handler
    });

    test('should not include auth middleware if not provided', () => {
      uploadRoutes.createUploadRoute(mockRouter, 'User', 'avatar');

      expect(mockRouter.post.mock.calls[0].length).toBe(3); // path + multer + handler
    });
  });

  describe('createDeleteRoute()', () => {
    test('should create DELETE route with correct path', () => {
      uploadRoutes.createDeleteRoute(mockRouter, 'User', 'avatar');

      expect(mockRouter.delete).toHaveBeenCalledWith(
        '/:id/upload/avatar',
        expect.any(Function)
      );
    });

    test('should include auth middleware if provided', () => {
      const authMiddleware = jest.fn();
      const routes = new UploadRoutes({
        uploadManager,
        adapter,
        authMiddleware
      });

      routes.createDeleteRoute(mockRouter, 'User', 'avatar');

      expect(mockRouter.delete.mock.calls[0].length).toBe(3); // path + auth + handler
    });
  });

  describe('handleUpload()', () => {
    let mockReq, mockRes;

    beforeEach(() => {
      mockReq = {
        params: { id: '1' },
        file: {
          buffer: Buffer.from('test'),
          originalname: 'test.png',
          mimetype: 'image/png',
          size: 4
        }
      };

      mockRes = {
        json: jest.fn()
      };

      // Create test record
      adapter.createRecord('User', {
        name: 'Test User',
        avatar: null,
        avatarKey: null
      });
    });

    test('should upload file successfully', async () => {
      await uploadRoutes.handleUpload(mockReq, mockRes, 'User', 'avatar');

      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: {
          url: expect.stringContaining('test.png'),
          key: expect.stringContaining('test-key'),
          field: 'avatar'
        }
      });
    });

    test('should update database record', async () => {
      await uploadRoutes.handleUpload(mockReq, mockRes, 'User', 'avatar');

      const record = await adapter.findById('User', '1');
      expect(record.avatar).toContain('test.png');
      expect(record.avatarKey).toContain('test-key');
    });

    test('should throw error if no file uploaded', async () => {
      mockReq.file = null;

      await expect(
        uploadRoutes.handleUpload(mockReq, mockRes, 'User', 'avatar')
      ).rejects.toThrow('No file uploaded');
    });

    test('should throw error if record not found', async () => {
      mockReq.params.id = '999';

      await expect(
        uploadRoutes.handleUpload(mockReq, mockRes, 'User', 'avatar')
      ).rejects.toThrow('not found');
    });

    test('should delete old file when replacing', async () => {
      // Set up record with existing file
      const record = await adapter.findById('User', '1');
      record.avatar = 'https://example.com/old.png';
      record.avatarKey = 'old-key';

      const deleteSpy = jest.spyOn(uploadManager, 'handleDelete');

      await uploadRoutes.handleUpload(mockReq, mockRes, 'User', 'avatar');

      expect(deleteSpy).toHaveBeenCalledWith('old-key', {
        modelName: 'User',
        fieldName: 'avatar'
      });
    });

    test('should not fail if old file deletion fails', async () => {
      // Set up record with existing file
      const record = await adapter.findById('User', '1');
      record.avatar = 'https://example.com/old.png';
      record.avatarKey = 'old-key';

      // Mock delete to fail
      jest.spyOn(uploadManager, 'handleDelete').mockRejectedValue(new Error('Delete failed'));

      // Should not throw
      await expect(
        uploadRoutes.handleUpload(mockReq, mockRes, 'User', 'avatar')
      ).resolves.not.toThrow();

      expect(mockRes.json).toHaveBeenCalled();
    });
  });

  describe('handleDelete()', () => {
    let mockReq, mockRes;

    beforeEach(() => {
      mockReq = {
        params: { id: '1' }
      };

      mockRes = {
        json: jest.fn()
      };

      // Create test record with file
      adapter.createRecord('User', {
        name: 'Test User',
        avatar: 'https://example.com/test.png',
        avatarKey: 'test-key-123'
      });
    });

    test('should delete file successfully', async () => {
      await uploadRoutes.handleDelete(mockReq, mockRes, 'User', 'avatar');

      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: {
          field: 'avatar',
          deleted: true
        }
      });
    });

    test('should update database record', async () => {
      await uploadRoutes.handleDelete(mockReq, mockRes, 'User', 'avatar');

      const record = await adapter.findById('User', '1');
      expect(record.avatar).toBeNull();
      expect(record.avatarKey).toBeNull();
    });

    test('should throw error if record not found', async () => {
      mockReq.params.id = '999';

      await expect(
        uploadRoutes.handleDelete(mockReq, mockRes, 'User', 'avatar')
      ).rejects.toThrow('not found');
    });

    test('should throw error if no file to delete', async () => {
      // Create record without file
      adapter.createRecord('User', {
        name: 'Test User 2',
        avatar: null,
        avatarKey: null
      });
      mockReq.params.id = '2';

      await expect(
        uploadRoutes.handleDelete(mockReq, mockRes, 'User', 'avatar')
      ).rejects.toThrow('No file to delete');
    });

    test('should call uploadManager.handleDelete', async () => {
      const deleteSpy = jest.spyOn(uploadManager, 'handleDelete');

      await uploadRoutes.handleDelete(mockReq, mockRes, 'User', 'avatar');

      expect(deleteSpy).toHaveBeenCalledWith('test-key-123', {
        modelName: 'User',
        fieldName: 'avatar'
      });
    });
  });

  describe('getFileFieldsForModel()', () => {
    test('should return file fields for specific model', () => {
      const FileField = require('../src/fields/FileField');
      
      uploadManager.registerFileField('User', 'avatar', new FileField());
      uploadManager.registerFileField('User', 'cover', new FileField());
      uploadManager.registerFileField('Product', 'image', new FileField());

      const userFields = uploadRoutes.getFileFieldsForModel('User');

      expect(userFields).toEqual(['avatar', 'cover']);
    });

    test('should return empty array if no fields for model', () => {
      const fields = uploadRoutes.getFileFieldsForModel('NonExistent');
      expect(fields).toEqual([]);
    });
  });
});
