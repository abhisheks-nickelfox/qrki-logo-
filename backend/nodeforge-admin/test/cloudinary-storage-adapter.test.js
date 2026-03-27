/**
 * CloudinaryStorageAdapter Tests
 */

const CloudinaryStorageAdapter = require('../src/storage/CloudinaryStorageAdapter');

// Create mock cloudinary module
const mockCloudinary = {
  config: jest.fn(),
  uploader: {
    upload_stream: jest.fn(),
    destroy: jest.fn()
  },
  api: {
    resource: jest.fn()
  },
  url: jest.fn()
};

// Mock the require call
jest.mock('cloudinary', () => ({
  v2: mockCloudinary
}), { virtual: true });

describe('CloudinaryStorageAdapter', () => {
  let adapter;
  const mockConfig = {
    cloudName: 'test-cloud',
    apiKey: 'test-key',
    apiSecret: 'test-secret',
    folder: 'test-folder'
  };

  beforeEach(() => {
    adapter = new CloudinaryStorageAdapter(mockConfig);
    jest.clearAllMocks();
  });

  describe('Constructor', () => {
    test('should create adapter with config', () => {
      expect(adapter.cloudName).toBe('test-cloud');
      expect(adapter.apiKey).toBe('test-key');
      expect(adapter.apiSecret).toBe('test-secret');
      expect(adapter.folder).toBe('test-folder');
    });

    test('should use empty folder by default', () => {
      const adapter = new CloudinaryStorageAdapter({
        cloudName: 'test',
        apiKey: 'key',
        apiSecret: 'secret'
      });
      expect(adapter.folder).toBe('');
    });

    test('should accept upload options', () => {
      const uploadOptions = { quality: 'auto', fetch_format: 'auto' };
      const adapter = new CloudinaryStorageAdapter({
        ...mockConfig,
        uploadOptions
      });
      expect(adapter.uploadOptions).toEqual(uploadOptions);
    });
  });

  describe('validateConfig()', () => {
    test('should validate valid config', () => {
      expect(() => adapter.validateConfig()).not.toThrow();
    });

    test('should throw error if cloudName is missing', () => {
      const adapter = new CloudinaryStorageAdapter({
        apiKey: 'key',
        apiSecret: 'secret'
      });
      expect(() => adapter.validateConfig()).toThrow('cloudName is required');
    });

    test('should throw error if apiKey is missing', () => {
      const adapter = new CloudinaryStorageAdapter({
        cloudName: 'cloud',
        apiSecret: 'secret'
      });
      expect(() => adapter.validateConfig()).toThrow('apiKey is required');
    });

    test('should throw error if apiSecret is missing', () => {
      const adapter = new CloudinaryStorageAdapter({
        cloudName: 'cloud',
        apiKey: 'key'
      });
      expect(() => adapter.validateConfig()).toThrow('apiSecret is required');
    });
  });

  describe('getCloudinary()', () => {
    test('should configure cloudinary on first call', () => {
      adapter.getCloudinary();
      
      expect(mockCloudinary.config).toHaveBeenCalledWith({
        cloud_name: 'test-cloud',
        api_key: 'test-key',
        api_secret: 'test-secret'
      });
    });

    test('should return cached instance on subsequent calls', () => {
      adapter.getCloudinary();
      adapter.getCloudinary();
      
      // Config should only be called once
      expect(mockCloudinary.config).toHaveBeenCalledTimes(1);
    });

    test('should return cloudinary instance', () => {
      const instance = adapter.getCloudinary();
      expect(instance).toBe(mockCloudinary);
    });
  });

  describe('upload()', () => {
    test('should upload file successfully', async () => {
      const mockResult = {
        secure_url: 'https://cloudinary.com/image.png',
        public_id: 'test-folder/User/avatar/user-avatar-123-test-1234567890'
      };

      mockCloudinary.uploader.upload_stream.mockImplementation((opts, callback) => {
        // Simulate successful upload
        setTimeout(() => callback(null, mockResult), 0);
        return {
          end: jest.fn()
        };
      });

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

      const result = await adapter.upload(file, options);

      expect(result).toEqual({
        url: mockResult.secure_url,
        key: mockResult.public_id
      });
    });

    test('should use correct folder path', async () => {
      let capturedOpts;
      mockCloudinary.uploader.upload_stream.mockImplementation((opts, callback) => {
        capturedOpts = opts;
        setTimeout(() => callback(null, {
          secure_url: 'https://cloudinary.com/image.png',
          public_id: 'test-id'
        }), 0);
        return { end: jest.fn() };
      });

      const file = {
        buffer: Buffer.from('test'),
        originalname: 'test.png',
        mimetype: 'image/png',
        size: 4
      };
      const options = {
        modelName: 'Product',
        fieldName: 'image',
        recordId: 456
      };

      await adapter.upload(file, options);

      expect(capturedOpts.folder).toBe('test-folder/Product/image');
    });

    test('should handle upload without base folder', async () => {
      const adapter = new CloudinaryStorageAdapter({
        cloudName: 'test',
        apiKey: 'key',
        apiSecret: 'secret'
      });

      let capturedOpts;
      mockCloudinary.uploader.upload_stream.mockImplementation((opts, callback) => {
        capturedOpts = opts;
        setTimeout(() => callback(null, {
          secure_url: 'https://cloudinary.com/image.png',
          public_id: 'test-id'
        }), 0);
        return { end: jest.fn() };
      });

      const file = {
        buffer: Buffer.from('test'),
        originalname: 'test.png',
        mimetype: 'image/png',
        size: 4
      };
      const options = {
        modelName: 'User',
        fieldName: 'avatar',
        recordId: 1
      };

      await adapter.upload(file, options);

      expect(capturedOpts.folder).toBe('User/avatar');
    });

    test('should set resource_type to auto', async () => {
      let capturedOpts;
      mockCloudinary.uploader.upload_stream.mockImplementation((opts, callback) => {
        capturedOpts = opts;
        setTimeout(() => callback(null, {
          secure_url: 'https://cloudinary.com/file',
          public_id: 'test-id'
        }), 0);
        return { end: jest.fn() };
      });

      const file = {
        buffer: Buffer.from('test'),
        originalname: 'test.pdf',
        mimetype: 'application/pdf',
        size: 4
      };
      const options = {
        modelName: 'Document',
        fieldName: 'file',
        recordId: 1
      };

      await adapter.upload(file, options);

      expect(capturedOpts.resource_type).toBe('auto');
    });

    test('should handle upload errors', async () => {
      mockCloudinary.uploader.upload_stream.mockImplementation((opts, callback) => {
        setTimeout(() => callback(new Error('Upload failed'), null), 0);
        return { end: jest.fn() };
      });

      const file = {
        buffer: Buffer.from('test'),
        originalname: 'test.png',
        mimetype: 'image/png',
        size: 4
      };
      const options = {
        modelName: 'User',
        fieldName: 'avatar',
        recordId: 1
      };

      await expect(adapter.upload(file, options)).rejects.toThrow('Cloudinary upload failed');
    });

    test('should merge custom upload options', async () => {
      const adapter = new CloudinaryStorageAdapter({
        ...mockConfig,
        uploadOptions: {
          quality: 'auto',
          fetch_format: 'auto'
        }
      });

      let capturedOpts;
      mockCloudinary.uploader.upload_stream.mockImplementation((opts, callback) => {
        capturedOpts = opts;
        setTimeout(() => callback(null, {
          secure_url: 'https://cloudinary.com/image.png',
          public_id: 'test-id'
        }), 0);
        return { end: jest.fn() };
      });

      const file = {
        buffer: Buffer.from('test'),
        originalname: 'test.png',
        mimetype: 'image/png',
        size: 4
      };
      const options = {
        modelName: 'User',
        fieldName: 'avatar',
        recordId: 1
      };

      await adapter.upload(file, options);

      expect(capturedOpts.quality).toBe('auto');
      expect(capturedOpts.fetch_format).toBe('auto');
    });
  });

  describe('delete()', () => {
    test('should delete file successfully', async () => {
      mockCloudinary.uploader.destroy.mockResolvedValue({ result: 'ok' });

      const result = await adapter.delete('test-folder/User/avatar/test-123');

      expect(result).toBe(true);
      expect(mockCloudinary.uploader.destroy).toHaveBeenCalledWith(
        'test-folder/User/avatar/test-123',
        expect.objectContaining({
          resource_type: 'image',
          invalidate: true
        })
      );
    });

    test('should try raw resource type if image not found', async () => {
      mockCloudinary.uploader.destroy
        .mockResolvedValueOnce({ result: 'not found' })
        .mockResolvedValueOnce({ result: 'ok' });

      const result = await adapter.delete('test-folder/Document/file/test-123');

      expect(result).toBe(true);
      expect(mockCloudinary.uploader.destroy).toHaveBeenCalledTimes(2);
      expect(mockCloudinary.uploader.destroy).toHaveBeenLastCalledWith(
        'test-folder/Document/file/test-123',
        expect.objectContaining({
          resource_type: 'raw',
          invalidate: true
        })
      );
    });

    test('should return false for empty key', async () => {
      const result = await adapter.delete('');
      expect(result).toBe(false);
      expect(mockCloudinary.uploader.destroy).not.toHaveBeenCalled();
    });

    test('should return false for null key', async () => {
      const result = await adapter.delete(null);
      expect(result).toBe(false);
      expect(mockCloudinary.uploader.destroy).not.toHaveBeenCalled();
    });

    test('should return true for 404 errors', async () => {
      const error = new Error('Not found');
      error.http_code = 404;
      mockCloudinary.uploader.destroy.mockRejectedValue(error);

      const result = await adapter.delete('non-existent-key');

      expect(result).toBe(true);
    });

    test('should throw other errors', async () => {
      const error = new Error('Server error');
      error.http_code = 500;
      mockCloudinary.uploader.destroy.mockRejectedValue(error);

      await expect(adapter.delete('test-key')).rejects.toThrow('Server error');
    });
  });

  describe('getUrl()', () => {
    test('should generate URL for key', () => {
      mockCloudinary.url.mockReturnValue('https://cloudinary.com/image.png');

      const url = adapter.getUrl('test-folder/User/avatar/test-123');

      expect(url).toBe('https://cloudinary.com/image.png');
      expect(mockCloudinary.url).toHaveBeenCalledWith(
        'test-folder/User/avatar/test-123',
        expect.objectContaining({
          secure: true,
          resource_type: 'auto'
        })
      );
    });

    test('should return empty string for empty key', () => {
      const url = adapter.getUrl('');
      expect(url).toBe('');
      expect(mockCloudinary.url).not.toHaveBeenCalled();
    });

    test('should return empty string for null key', () => {
      const url = adapter.getUrl(null);
      expect(url).toBe('');
      expect(mockCloudinary.url).not.toHaveBeenCalled();
    });
  });

  describe('getTransformedUrl()', () => {
    test('should generate transformed URL', () => {
      mockCloudinary.url.mockReturnValue('https://cloudinary.com/transformed.png');

      const url = adapter.getTransformedUrl('test-key', {
        width: 300,
        height: 300,
        crop: 'fill'
      });

      expect(url).toBe('https://cloudinary.com/transformed.png');
      expect(mockCloudinary.url).toHaveBeenCalledWith('test-key', {
        secure: true,
        width: 300,
        height: 300,
        crop: 'fill'
      });
    });

    test('should return empty string for empty key', () => {
      const url = adapter.getTransformedUrl('');
      expect(url).toBe('');
    });
  });

  describe('getThumbnailUrl()', () => {
    test('should generate thumbnail URL with default size', () => {
      mockCloudinary.url.mockReturnValue('https://cloudinary.com/thumb.png');

      const url = adapter.getThumbnailUrl('test-key');

      expect(url).toBe('https://cloudinary.com/thumb.png');
      expect(mockCloudinary.url).toHaveBeenCalledWith('test-key', {
        secure: true,
        width: 200,
        height: 200,
        crop: 'fill',
        gravity: 'auto'
      });
    });

    test('should generate thumbnail URL with custom size', () => {
      mockCloudinary.url.mockReturnValue('https://cloudinary.com/thumb.png');

      const url = adapter.getThumbnailUrl('test-key', 150, 150);

      expect(mockCloudinary.url).toHaveBeenCalledWith('test-key', {
        secure: true,
        width: 150,
        height: 150,
        crop: 'fill',
        gravity: 'auto'
      });
    });
  });

  describe('exists()', () => {
    test('should return true if file exists', async () => {
      mockCloudinary.api.resource.mockResolvedValue({ public_id: 'test-key' });

      const exists = await adapter.exists('test-key');

      expect(exists).toBe(true);
      expect(mockCloudinary.api.resource).toHaveBeenCalledWith('test-key');
    });

    test('should return false if file does not exist', async () => {
      const error = new Error('Not found');
      error.http_code = 404;
      mockCloudinary.api.resource.mockRejectedValue(error);

      const exists = await adapter.exists('non-existent-key');

      expect(exists).toBe(false);
    });

    test('should throw other errors', async () => {
      const error = new Error('Server error');
      error.http_code = 500;
      mockCloudinary.api.resource.mockRejectedValue(error);

      await expect(adapter.exists('test-key')).rejects.toThrow('Server error');
    });
  });

  describe('getMetadata()', () => {
    test('should return file metadata', async () => {
      const mockMetadata = {
        public_id: 'test-key',
        format: 'png',
        width: 800,
        height: 600,
        bytes: 12345
      };
      mockCloudinary.api.resource.mockResolvedValue(mockMetadata);

      const metadata = await adapter.getMetadata('test-key');

      expect(metadata).toEqual(mockMetadata);
      expect(mockCloudinary.api.resource).toHaveBeenCalledWith('test-key');
    });
  });
});
