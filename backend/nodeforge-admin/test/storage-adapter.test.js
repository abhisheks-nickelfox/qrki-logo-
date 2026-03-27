/**
 * StorageAdapter Tests
 * Tests for the abstract StorageAdapter base class
 */

const StorageAdapter = require('../src/storage/StorageAdapter');

// Create a concrete implementation for testing
class TestStorageAdapter extends StorageAdapter {
  async upload(file, options) {
    return {
      url: 'https://example.com/file.png',
      key: 'test-key-123'
    };
  }

  async delete(key) {
    return true;
  }

  getUrl(key) {
    return `https://example.com/${key}`;
  }
}

describe('StorageAdapter', () => {
  describe('Constructor', () => {
    test('should throw error when instantiated directly', () => {
      expect(() => new StorageAdapter()).toThrow('StorageAdapter is abstract');
    });

    test('should allow subclass instantiation', () => {
      expect(() => new TestStorageAdapter()).not.toThrow();
    });

    test('should store config', () => {
      const config = { apiKey: 'test123' };
      const adapter = new TestStorageAdapter(config);
      expect(adapter.config).toEqual(config);
    });

    test('should use empty config by default', () => {
      const adapter = new TestStorageAdapter();
      expect(adapter.config).toEqual({});
    });
  });

  describe('Abstract methods', () => {
    class IncompleteAdapter extends StorageAdapter {}

    test('should throw error if upload() not implemented', async () => {
      const adapter = new IncompleteAdapter();
      await expect(adapter.upload({}, {})).rejects.toThrow('upload() must be implemented');
    });

    test('should throw error if delete() not implemented', async () => {
      const adapter = new IncompleteAdapter();
      await expect(adapter.delete('key')).rejects.toThrow('delete() must be implemented');
    });

    test('should throw error if getUrl() not implemented', () => {
      const adapter = new IncompleteAdapter();
      expect(() => adapter.getUrl('key')).toThrow('getUrl() must be implemented');
    });
  });

  describe('validateConfig()', () => {
    test('should return true by default', () => {
      const adapter = new TestStorageAdapter();
      expect(adapter.validateConfig()).toBe(true);
    });

    test('should be overridable in subclass', () => {
      class CustomAdapter extends StorageAdapter {
        validateConfig() {
          if (!this.config.apiKey) {
            throw new Error('apiKey is required');
          }
          return true;
        }

        async upload() { return { url: '', key: '' }; }
        async delete() { return true; }
        getUrl() { return ''; }
      }

      const adapter = new CustomAdapter({ apiKey: 'test' });
      expect(adapter.validateConfig()).toBe(true);

      const invalidAdapter = new CustomAdapter({});
      expect(() => invalidAdapter.validateConfig()).toThrow('apiKey is required');
    });
  });

  describe('generateSafeFilename()', () => {
    let adapter;

    beforeEach(() => {
      adapter = new TestStorageAdapter();
      // Mock Date.now() for consistent testing
      jest.spyOn(Date, 'now').mockReturnValue(1234567890);
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    test('should generate safe filename from original', () => {
      const result = adapter.generateSafeFilename('My Test File.png');
      expect(result).toBe('my-test-file-1234567890.png');
    });

    test('should remove dangerous characters', () => {
      const result = adapter.generateSafeFilename('test<>:"|?*.png');
      expect(result).toBe('test-1234567890.png');
    });

    test('should handle multiple consecutive dashes', () => {
      const result = adapter.generateSafeFilename('test---file.png');
      expect(result).toBe('test-file-1234567890.png');
    });

    test('should handle leading/trailing dashes', () => {
      const result = adapter.generateSafeFilename('-test-file-.png');
      expect(result).toBe('test-file-1234567890.png');
    });

    test('should preserve underscores', () => {
      const result = adapter.generateSafeFilename('test_file_name.png');
      expect(result).toBe('test_file_name-1234567890.png');
    });

    test('should handle files without extension', () => {
      const result = adapter.generateSafeFilename('testfile');
      expect(result).toBe('testfile-1234567890');
    });

    test('should add prefix when provided', () => {
      const result = adapter.generateSafeFilename('test.png', { prefix: 'avatar' });
      expect(result).toBe('avatar-test-1234567890.png');
    });

    test('should add suffix when provided', () => {
      const result = adapter.generateSafeFilename('test.png', { suffix: 'thumb' });
      expect(result).toBe('test-1234567890-thumb.png');
    });

    test('should add both prefix and suffix', () => {
      const result = adapter.generateSafeFilename('test.png', { 
        prefix: 'user123', 
        suffix: 'original' 
      });
      expect(result).toBe('user123-test-1234567890-original.png');
    });

    test('should handle complex extensions', () => {
      const result = adapter.generateSafeFilename('archive.tar.gz');
      expect(result).toBe('archive-tar-1234567890.gz');
    });

    test('should convert to lowercase', () => {
      const result = adapter.generateSafeFilename('MyTestFile.PNG');
      expect(result).toBe('mytestfile-1234567890.png');
    });
  });

  describe('getExtension()', () => {
    let adapter;

    beforeEach(() => {
      adapter = new TestStorageAdapter();
    });

    test('should extract extension with dot', () => {
      expect(adapter.getExtension('file.png')).toBe('.png');
      expect(adapter.getExtension('document.pdf')).toBe('.pdf');
      expect(adapter.getExtension('archive.tar.gz')).toBe('.gz');
    });

    test('should return empty string for files without extension', () => {
      expect(adapter.getExtension('README')).toBe('');
      expect(adapter.getExtension('Makefile')).toBe('');
    });

    test('should handle hidden files', () => {
      expect(adapter.getExtension('.gitignore')).toBe('');
      expect(adapter.getExtension('.env.local')).toBe('.local');
    });

    test('should handle files with dots in name', () => {
      expect(adapter.getExtension('my.test.file.png')).toBe('.png');
    });
  });

  describe('getMimeCategory()', () => {
    let adapter;

    beforeEach(() => {
      adapter = new TestStorageAdapter();
    });

    test('should categorize images', () => {
      expect(adapter.getMimeCategory('image/png')).toBe('image');
      expect(adapter.getMimeCategory('image/jpeg')).toBe('image');
      expect(adapter.getMimeCategory('image/svg+xml')).toBe('image');
    });

    test('should categorize videos', () => {
      expect(adapter.getMimeCategory('video/mp4')).toBe('video');
      expect(adapter.getMimeCategory('video/mpeg')).toBe('video');
      expect(adapter.getMimeCategory('video/quicktime')).toBe('video');
    });

    test('should categorize audio', () => {
      expect(adapter.getMimeCategory('audio/mpeg')).toBe('audio');
      expect(adapter.getMimeCategory('audio/wav')).toBe('audio');
    });

    test('should categorize documents', () => {
      expect(adapter.getMimeCategory('application/pdf')).toBe('document');
      expect(adapter.getMimeCategory('application/msword')).toBe('document');
      expect(adapter.getMimeCategory('application/vnd.openxmlformats-officedocument.wordprocessingml.document')).toBe('document');
      expect(adapter.getMimeCategory('application/vnd.ms-excel')).toBe('document');
      expect(adapter.getMimeCategory('text/plain')).toBe('document');
      expect(adapter.getMimeCategory('text/csv')).toBe('document');
    });

    test('should categorize unknown types as other', () => {
      expect(adapter.getMimeCategory('application/octet-stream')).toBe('other');
      expect(adapter.getMimeCategory('application/zip')).toBe('other');
    });

    test('should handle null/undefined', () => {
      expect(adapter.getMimeCategory(null)).toBe('other');
      expect(adapter.getMimeCategory(undefined)).toBe('other');
    });
  });

  describe('Concrete implementation', () => {
    let adapter;

    beforeEach(() => {
      adapter = new TestStorageAdapter();
    });

    test('should implement upload()', async () => {
      const file = {
        buffer: Buffer.from('test'),
        originalname: 'test.png',
        mimetype: 'image/png',
        size: 1024
      };
      const options = {
        modelName: 'User',
        fieldName: 'avatar',
        recordId: 1
      };

      const result = await adapter.upload(file, options);
      
      expect(result).toHaveProperty('url');
      expect(result).toHaveProperty('key');
      expect(typeof result.url).toBe('string');
      expect(typeof result.key).toBe('string');
    });

    test('should implement delete()', async () => {
      const result = await adapter.delete('test-key');
      expect(typeof result).toBe('boolean');
    });

    test('should implement getUrl()', () => {
      const url = adapter.getUrl('test-key');
      expect(typeof url).toBe('string');
      expect(url).toContain('test-key');
    });
  });
});
