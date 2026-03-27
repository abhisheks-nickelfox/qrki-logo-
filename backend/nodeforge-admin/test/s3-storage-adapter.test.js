/**
 * S3StorageAdapter Tests
 */

const S3StorageAdapter = require('../src/storage/S3StorageAdapter');

// Create mock S3 client
const mockS3Client = {
  send: jest.fn()
};

const mockS3ClientConstructor = jest.fn(() => mockS3Client);
const mockGetSignedUrl = jest.fn();

// Mock AWS SDK modules
jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: mockS3ClientConstructor,
  PutObjectCommand: jest.fn(params => ({ _params: params })),
  DeleteObjectCommand: jest.fn(params => ({ _params: params })),
  GetObjectCommand: jest.fn(params => ({ _params: params })),
  HeadObjectCommand: jest.fn(params => ({ _params: params })),
  ListObjectsV2Command: jest.fn(params => ({ _params: params })),
  CopyObjectCommand: jest.fn(params => ({ _params: params }))
}), { virtual: true });

jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: mockGetSignedUrl
}), { virtual: true });

describe('S3StorageAdapter', () => {
  let adapter;
  const mockConfig = {
    bucket: 'test-bucket',
    region: 'us-east-1',
    accessKeyId: 'test-access-key',
    secretAccessKey: 'test-secret-key',
    prefix: 'uploads'
  };

  beforeEach(() => {
    adapter = new S3StorageAdapter(mockConfig);
    jest.clearAllMocks();
  });

  describe('Constructor', () => {
    test('should create adapter with config', () => {
      expect(adapter.bucket).toBe('test-bucket');
      expect(adapter.region).toBe('us-east-1');
      expect(adapter.accessKeyId).toBe('test-access-key');
      expect(adapter.secretAccessKey).toBe('test-secret-key');
      expect(adapter.prefix).toBe('uploads');
    });

    test('should use empty prefix by default', () => {
      const adapter = new S3StorageAdapter({
        bucket: 'test',
        region: 'us-east-1',
        accessKeyId: 'key',
        secretAccessKey: 'secret'
      });
      expect(adapter.prefix).toBe('');
    });

    test('should use public-read ACL by default', () => {
      expect(adapter.acl).toBe('public-read');
    });

    test('should accept custom ACL', () => {
      const adapter = new S3StorageAdapter({
        ...mockConfig,
        acl: 'private'
      });
      expect(adapter.acl).toBe('private');
    });

    test('should accept custom endpoint', () => {
      const adapter = new S3StorageAdapter({
        ...mockConfig,
        endpoint: 'https://minio.example.com'
      });
      expect(adapter.endpoint).toBe('https://minio.example.com');
    });

    test('should accept upload options', () => {
      const uploadOptions = { ServerSideEncryption: 'AES256' };
      const adapter = new S3StorageAdapter({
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

    test('should throw error if bucket is missing', () => {
      const adapter = new S3StorageAdapter({
        region: 'us-east-1',
        accessKeyId: 'key',
        secretAccessKey: 'secret'
      });
      expect(() => adapter.validateConfig()).toThrow('bucket is required');
    });

    test('should throw error if region is missing', () => {
      const adapter = new S3StorageAdapter({
        bucket: 'test',
        accessKeyId: 'key',
        secretAccessKey: 'secret'
      });
      expect(() => adapter.validateConfig()).toThrow('region is required');
    });

    test('should throw error if accessKeyId is missing', () => {
      const adapter = new S3StorageAdapter({
        bucket: 'test',
        region: 'us-east-1',
        secretAccessKey: 'secret'
      });
      expect(() => adapter.validateConfig()).toThrow('accessKeyId is required');
    });

    test('should throw error if secretAccessKey is missing', () => {
      const adapter = new S3StorageAdapter({
        bucket: 'test',
        region: 'us-east-1',
        accessKeyId: 'key'
      });
      expect(() => adapter.validateConfig()).toThrow('secretAccessKey is required');
    });
  });

  describe('getS3Client()', () => {
    test('should create S3 client on first call', () => {
      adapter.getS3Client();
      
      expect(mockS3ClientConstructor).toHaveBeenCalledWith({
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'test-access-key',
          secretAccessKey: 'test-secret-key'
        }
      });
    });

    test('should return cached instance on subsequent calls', () => {
      adapter.getS3Client();
      adapter.getS3Client();
      
      expect(mockS3ClientConstructor).toHaveBeenCalledTimes(1);
    });

    test('should configure custom endpoint', () => {
      const adapter = new S3StorageAdapter({
        ...mockConfig,
        endpoint: 'https://minio.example.com'
      });
      
      adapter.getS3Client();
      
      expect(mockS3ClientConstructor).toHaveBeenCalledWith({
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'test-access-key',
          secretAccessKey: 'test-secret-key'
        },
        endpoint: 'https://minio.example.com',
        forcePathStyle: true
      });
    });

    test('should return S3 client instance', () => {
      const client = adapter.getS3Client();
      expect(client).toBe(mockS3Client);
    });
  });

  describe('upload()', () => {
    test('should upload file successfully', async () => {
      mockS3Client.send.mockResolvedValue({});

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

      expect(result).toHaveProperty('url');
      expect(result).toHaveProperty('key');
      expect(result.key).toContain('uploads/User/avatar/');
      expect(mockS3Client.send).toHaveBeenCalled();
    });

    test('should use correct S3 key structure', async () => {
      mockS3Client.send.mockResolvedValue({});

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

      const result = await adapter.upload(file, options);

      expect(result.key).toMatch(/^uploads\/Product\/image\/Product-image-456-test-\d+\.png$/);
    });

    test('should handle upload without prefix', async () => {
      const adapter = new S3StorageAdapter({
        bucket: 'test',
        region: 'us-east-1',
        accessKeyId: 'key',
        secretAccessKey: 'secret'
      });

      mockS3Client.send.mockResolvedValue({});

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

      const result = await adapter.upload(file, options);

      expect(result.key).toMatch(/^User\/avatar\/User-avatar-1-test-\d+\.png$/);
    });

    test('should set correct content type', async () => {
      let capturedCommand;
      mockS3Client.send.mockImplementation(command => {
        capturedCommand = command;
        return Promise.resolve({});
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

      expect(capturedCommand._params.ContentType).toBe('application/pdf');
    });

    test('should set ACL', async () => {
      let capturedCommand;
      mockS3Client.send.mockImplementation(command => {
        capturedCommand = command;
        return Promise.resolve({});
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

      expect(capturedCommand._params.ACL).toBe('public-read');
    });

    test('should merge custom upload options', async () => {
      const adapter = new S3StorageAdapter({
        ...mockConfig,
        uploadOptions: {
          ServerSideEncryption: 'AES256',
          CacheControl: 'max-age=31536000'
        }
      });

      let capturedCommand;
      mockS3Client.send.mockImplementation(command => {
        capturedCommand = command;
        return Promise.resolve({});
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

      expect(capturedCommand._params.ServerSideEncryption).toBe('AES256');
      expect(capturedCommand._params.CacheControl).toBe('max-age=31536000');
    });

    test('should handle upload errors', async () => {
      mockS3Client.send.mockRejectedValue(new Error('Upload failed'));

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

      await expect(adapter.upload(file, options)).rejects.toThrow('S3 upload failed');
    });
  });

  describe('delete()', () => {
    test('should delete file successfully', async () => {
      mockS3Client.send.mockResolvedValue({});

      const result = await adapter.delete('uploads/User/avatar/test-123.png');

      expect(result).toBe(true);
      expect(mockS3Client.send).toHaveBeenCalled();
    });

    test('should return false for empty key', async () => {
      const result = await adapter.delete('');
      expect(result).toBe(false);
      expect(mockS3Client.send).not.toHaveBeenCalled();
    });

    test('should return false for null key', async () => {
      const result = await adapter.delete(null);
      expect(result).toBe(false);
      expect(mockS3Client.send).not.toHaveBeenCalled();
    });

    test('should return true for 404 errors', async () => {
      const error = new Error('Not found');
      error.name = 'NoSuchKey';
      mockS3Client.send.mockRejectedValue(error);

      const result = await adapter.delete('non-existent-key');

      expect(result).toBe(true);
    });

    test('should return true for 404 status code', async () => {
      const error = new Error('Not found');
      error.$metadata = { httpStatusCode: 404 };
      mockS3Client.send.mockRejectedValue(error);

      const result = await adapter.delete('non-existent-key');

      expect(result).toBe(true);
    });

    test('should throw other errors', async () => {
      const error = new Error('Server error');
      error.$metadata = { httpStatusCode: 500 };
      mockS3Client.send.mockRejectedValue(error);

      await expect(adapter.delete('test-key')).rejects.toThrow('Server error');
    });
  });

  describe('getUrl()', () => {
    test('should generate standard S3 URL', () => {
      const url = adapter.getUrl('uploads/User/avatar/test-123.png');
      expect(url).toBe('https://test-bucket.s3.us-east-1.amazonaws.com/uploads/User/avatar/test-123.png');
    });

    test('should generate URL with custom endpoint', () => {
      const adapter = new S3StorageAdapter({
        ...mockConfig,
        endpoint: 'https://minio.example.com'
      });

      const url = adapter.getUrl('uploads/User/avatar/test-123.png');
      expect(url).toBe('https://minio.example.com/test-bucket/uploads/User/avatar/test-123.png');
    });

    test('should handle endpoint with trailing slash', () => {
      const adapter = new S3StorageAdapter({
        ...mockConfig,
        endpoint: 'https://minio.example.com/'
      });

      const url = adapter.getUrl('uploads/test.png');
      expect(url).toBe('https://minio.example.com/test-bucket/uploads/test.png');
    });

    test('should return empty string for empty key', () => {
      const url = adapter.getUrl('');
      expect(url).toBe('');
    });

    test('should return empty string for null key', () => {
      const url = adapter.getUrl(null);
      expect(url).toBe('');
    });
  });

  describe('getSignedUrl()', () => {
    test('should generate signed URL', async () => {
      mockGetSignedUrl.mockResolvedValue('https://signed-url.example.com');

      const url = await adapter.getSignedUrl('uploads/private/file.pdf');

      expect(url).toBe('https://signed-url.example.com');
      expect(mockGetSignedUrl).toHaveBeenCalled();
    });

    test('should use default expiration', async () => {
      mockGetSignedUrl.mockResolvedValue('https://signed-url.example.com');

      await adapter.getSignedUrl('test-key');

      expect(mockGetSignedUrl).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        { expiresIn: 3600 }
      );
    });

    test('should use custom expiration', async () => {
      mockGetSignedUrl.mockResolvedValue('https://signed-url.example.com');

      await adapter.getSignedUrl('test-key', 7200);

      expect(mockGetSignedUrl).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        { expiresIn: 7200 }
      );
    });

    test('should return empty string for empty key', async () => {
      const url = await adapter.getSignedUrl('');
      expect(url).toBe('');
      expect(mockGetSignedUrl).not.toHaveBeenCalled();
    });
  });

  describe('exists()', () => {
    test('should return true if file exists', async () => {
      mockS3Client.send.mockResolvedValue({});

      const exists = await adapter.exists('test-key');

      expect(exists).toBe(true);
      expect(mockS3Client.send).toHaveBeenCalled();
    });

    test('should return false if file does not exist', async () => {
      const error = new Error('Not found');
      error.name = 'NotFound';
      mockS3Client.send.mockRejectedValue(error);

      const exists = await adapter.exists('non-existent-key');

      expect(exists).toBe(false);
    });

    test('should return false for 404 status code', async () => {
      const error = new Error('Not found');
      error.$metadata = { httpStatusCode: 404 };
      mockS3Client.send.mockRejectedValue(error);

      const exists = await adapter.exists('non-existent-key');

      expect(exists).toBe(false);
    });

    test('should throw other errors', async () => {
      const error = new Error('Server error');
      error.$metadata = { httpStatusCode: 500 };
      mockS3Client.send.mockRejectedValue(error);

      await expect(adapter.exists('test-key')).rejects.toThrow('Server error');
    });
  });

  describe('getMetadata()', () => {
    test('should return file metadata', async () => {
      mockS3Client.send.mockResolvedValue({
        ContentType: 'image/png',
        ContentLength: 12345,
        LastModified: new Date('2024-01-01'),
        ETag: '"abc123"',
        Metadata: { custom: 'value' }
      });

      const metadata = await adapter.getMetadata('test-key');

      expect(metadata).toEqual({
        contentType: 'image/png',
        contentLength: 12345,
        lastModified: new Date('2024-01-01'),
        etag: '"abc123"',
        metadata: { custom: 'value' }
      });
    });
  });

  describe('listFiles()', () => {
    test('should list files in prefix', async () => {
      mockS3Client.send.mockResolvedValue({
        Contents: [
          { Key: 'uploads/file1.png', Size: 100, LastModified: new Date(), ETag: '"abc"' },
          { Key: 'uploads/file2.png', Size: 200, LastModified: new Date(), ETag: '"def"' }
        ]
      });

      const files = await adapter.listFiles('uploads/');

      expect(files).toHaveLength(2);
      expect(files[0].key).toBe('uploads/file1.png');
      expect(files[1].key).toBe('uploads/file2.png');
    });

    test('should handle empty results', async () => {
      mockS3Client.send.mockResolvedValue({});

      const files = await adapter.listFiles('empty/');

      expect(files).toEqual([]);
    });

    test('should use default maxKeys', async () => {
      let capturedCommand;
      mockS3Client.send.mockImplementation(command => {
        capturedCommand = command;
        return Promise.resolve({ Contents: [] });
      });

      await adapter.listFiles('test/');

      expect(capturedCommand._params.MaxKeys).toBe(1000);
    });

    test('should use custom maxKeys', async () => {
      let capturedCommand;
      mockS3Client.send.mockImplementation(command => {
        capturedCommand = command;
        return Promise.resolve({ Contents: [] });
      });

      await adapter.listFiles('test/', 500);

      expect(capturedCommand._params.MaxKeys).toBe(500);
    });
  });

  describe('copy()', () => {
    test('should copy file successfully', async () => {
      mockS3Client.send.mockResolvedValue({});

      const result = await adapter.copy('source/file.png', 'destination/file.png');

      expect(result).toBe(true);
      expect(mockS3Client.send).toHaveBeenCalled();
    });

    test('should use correct copy source format', async () => {
      let capturedCommand;
      mockS3Client.send.mockImplementation(command => {
        capturedCommand = command;
        return Promise.resolve({});
      });

      await adapter.copy('source/file.png', 'destination/file.png');

      expect(capturedCommand._params.CopySource).toBe('test-bucket/source/file.png');
      expect(capturedCommand._params.Key).toBe('destination/file.png');
    });

    test('should preserve ACL on copy', async () => {
      let capturedCommand;
      mockS3Client.send.mockImplementation(command => {
        capturedCommand = command;
        return Promise.resolve({});
      });

      await adapter.copy('source/file.png', 'destination/file.png');

      expect(capturedCommand._params.ACL).toBe('public-read');
    });
  });
});
