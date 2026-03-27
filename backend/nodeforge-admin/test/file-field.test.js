/**
 * FileField Tests
 * Tests for file upload field validation and configuration
 */

const FileField = require('../src/fields/FileField');
const { ValidationError } = require('../src/errors');

describe('FileField', () => {
  describe('Constructor', () => {
    test('should create FileField with default options', () => {
      const field = new FileField();
      
      expect(field.type).toBe('file');
      expect(field.storage).toBe('local');
      expect(field.maxSize).toBe(5 * 1024 * 1024); // 5MB
      expect(field.accept).toEqual(['*/*']);
      expect(field.multiple).toBe(false);
      expect(field.preview).toBe(true);
      expect(field.label).toBe('File');
      expect(field.required).toBe(false);
    });

    test('should create FileField with custom options', () => {
      const field = new FileField({
        storage: 'cloudinary',
        maxSize: 10 * 1024 * 1024,
        accept: ['image/png', 'image/jpeg'],
        multiple: true,
        preview: false,
        label: 'Profile Picture',
        required: true
      });
      
      expect(field.storage).toBe('cloudinary');
      expect(field.maxSize).toBe(10 * 1024 * 1024);
      expect(field.accept).toEqual(['image/png', 'image/jpeg']);
      expect(field.multiple).toBe(true);
      expect(field.preview).toBe(false);
      expect(field.label).toBe('Profile Picture');
      expect(field.required).toBe(true);
    });
  });

  describe('validate()', () => {
    describe('Required validation', () => {
      test('should pass when file is provided and field is required', () => {
        const field = new FileField({ required: true });
        const file = {
          size: 1024,
          mimetype: 'image/png',
          originalname: 'test.png'
        };
        
        expect(() => field.validate(file)).not.toThrow();
      });

      test('should throw error when file is missing and field is required', () => {
        const field = new FileField({ required: true });
        
        expect(() => field.validate(null)).toThrow(ValidationError);
        expect(() => field.validate(null)).toThrow('File is required');
      });

      test('should pass when file is missing and field is not required', () => {
        const field = new FileField({ required: false });
        
        expect(() => field.validate(null)).not.toThrow();
      });
    });

    describe('File size validation', () => {
      test('should pass when file size is within limit', () => {
        const field = new FileField({ maxSize: 5 * 1024 * 1024 });
        const file = {
          size: 2 * 1024 * 1024, // 2MB
          mimetype: 'image/png',
          originalname: 'test.png'
        };
        
        expect(() => field.validate(file)).not.toThrow();
      });

      test('should pass when file size equals limit', () => {
        const field = new FileField({ maxSize: 5 * 1024 * 1024 });
        const file = {
          size: 5 * 1024 * 1024, // Exactly 5MB
          mimetype: 'image/png',
          originalname: 'test.png'
        };
        
        expect(() => field.validate(file)).not.toThrow();
      });

      test('should throw error when file size exceeds limit', () => {
        const field = new FileField({ maxSize: 5 * 1024 * 1024 });
        const file = {
          size: 10 * 1024 * 1024, // 10MB
          mimetype: 'image/png',
          originalname: 'test.png'
        };
        
        expect(() => field.validate(file)).toThrow(ValidationError);
        expect(() => field.validate(file)).toThrow('File size exceeds maximum allowed size');
      });

      test('should include size details in error', () => {
        const field = new FileField({ maxSize: 5 * 1024 * 1024 });
        const file = {
          size: 10 * 1024 * 1024,
          mimetype: 'image/png',
          originalname: 'test.png'
        };
        
        try {
          field.validate(file);
          fail('Should have thrown ValidationError');
        } catch (error) {
          expect(error).toBeInstanceOf(ValidationError);
          expect(error.details.code).toBe('FILE_TOO_LARGE');
          expect(error.details.maxSize).toBe(5 * 1024 * 1024);
          expect(error.details.actualSize).toBe(10 * 1024 * 1024);
        }
      });
    });

    describe('MIME type validation', () => {
      test('should pass when accept is wildcard', () => {
        const field = new FileField({ accept: ['*/*'] });
        const file = {
          size: 1024,
          mimetype: 'application/pdf',
          originalname: 'test.pdf'
        };
        
        expect(() => field.validate(file)).not.toThrow();
      });

      test('should pass when MIME type matches exactly', () => {
        const field = new FileField({ accept: ['image/png', 'image/jpeg'] });
        const file = {
          size: 1024,
          mimetype: 'image/png',
          originalname: 'test.png'
        };
        
        expect(() => field.validate(file)).not.toThrow();
      });

      test('should pass when MIME type matches wildcard pattern', () => {
        const field = new FileField({ accept: ['image/*'] });
        const file = {
          size: 1024,
          mimetype: 'image/png',
          originalname: 'test.png'
        };
        
        expect(() => field.validate(file)).not.toThrow();
      });

      test('should pass for multiple wildcard patterns', () => {
        const field = new FileField({ accept: ['image/*', 'video/*'] });
        
        const imageFile = {
          size: 1024,
          mimetype: 'image/jpeg',
          originalname: 'test.jpg'
        };
        const videoFile = {
          size: 1024,
          mimetype: 'video/mp4',
          originalname: 'test.mp4'
        };
        
        expect(() => field.validate(imageFile)).not.toThrow();
        expect(() => field.validate(videoFile)).not.toThrow();
      });

      test('should throw error when MIME type does not match', () => {
        const field = new FileField({ accept: ['image/png', 'image/jpeg'] });
        const file = {
          size: 1024,
          mimetype: 'application/pdf',
          originalname: 'test.pdf'
        };
        
        expect(() => field.validate(file)).toThrow(ValidationError);
        expect(() => field.validate(file)).toThrow('File type \'application/pdf\' is not allowed');
      });

      test('should include MIME type details in error', () => {
        const field = new FileField({ accept: ['image/*'] });
        const file = {
          size: 1024,
          mimetype: 'application/pdf',
          originalname: 'test.pdf'
        };
        
        try {
          field.validate(file);
          fail('Should have thrown ValidationError');
        } catch (error) {
          expect(error).toBeInstanceOf(ValidationError);
          expect(error.details.code).toBe('INVALID_FILE_TYPE');
          expect(error.details.accept).toEqual(['image/*']);
          expect(error.details.actualType).toBe('application/pdf');
        }
      });
    });

    describe('Filename validation', () => {
      test('should pass with valid filename', () => {
        const field = new FileField();
        const file = {
          size: 1024,
          mimetype: 'image/png',
          originalname: 'my-test-file_123.png'
        };
        
        expect(() => field.validate(file)).not.toThrow();
      });

      test('should throw error with dangerous characters', () => {
        const field = new FileField();
        const dangerousNames = [
          'test<script>.png',
          'test>file.png',
          'test:file.png',
          'test|file.png',
          'test?file.png',
          'test*file.png',
          'test"file.png'
        ];
        
        dangerousNames.forEach(name => {
          const file = {
            size: 1024,
            mimetype: 'image/png',
            originalname: name
          };
          
          expect(() => field.validate(file)).toThrow(ValidationError);
          expect(() => field.validate(file)).toThrow('Filename contains invalid characters');
        });
      });

      test('should allow safe filenames with dots and dashes', () => {
        const field = new FileField();
        const safeNames = [
          'my-file.png',
          'test_file_123.jpg',
          'document.v2.pdf',
          'file-name-2024.txt'
        ];
        
        safeNames.forEach(name => {
          const file = {
            size: 1024,
            mimetype: 'image/png',
            originalname: name
          };
          
          expect(() => field.validate(file)).not.toThrow();
        });
      });

      test('should include filename in error', () => {
        const field = new FileField();
        const file = {
          size: 1024,
          mimetype: 'image/png',
          originalname: 'test<script>.png'
        };
        
        try {
          field.validate(file);
          fail('Should have thrown ValidationError');
        } catch (error) {
          expect(error).toBeInstanceOf(ValidationError);
          expect(error.details.code).toBe('INVALID_FILENAME');
          expect(error.details.filename).toBe('test<script>.png');
        }
      });
    });

    describe('Combined validation', () => {
      test('should validate all rules together', () => {
        const field = new FileField({
          maxSize: 2 * 1024 * 1024,
          accept: ['image/*'],
          required: true
        });
        
        const validFile = {
          size: 1 * 1024 * 1024,
          mimetype: 'image/png',
          originalname: 'valid-file.png'
        };
        
        expect(() => field.validate(validFile)).not.toThrow();
      });

      test('should fail on first validation error', () => {
        const field = new FileField({
          maxSize: 1 * 1024 * 1024,
          accept: ['image/*']
        });
        
        const invalidFile = {
          size: 5 * 1024 * 1024, // Too large
          mimetype: 'application/pdf', // Wrong type
          originalname: 'test<>.pdf' // Invalid name
        };
        
        // Should fail on size first
        expect(() => field.validate(invalidFile)).toThrow('File size exceeds');
      });
    });
  });

  describe('getConfig()', () => {
    test('should return field configuration', () => {
      const field = new FileField({
        storage: 'cloudinary',
        maxSize: 10 * 1024 * 1024,
        accept: ['image/*'],
        multiple: true,
        preview: false,
        label: 'Avatar',
        required: true
      });
      
      const config = field.getConfig();
      
      expect(config).toEqual({
        type: 'file',
        storage: 'cloudinary',
        maxSize: 10 * 1024 * 1024,
        accept: ['image/*'],
        multiple: true,
        preview: false,
        label: 'Avatar',
        required: true
      });
    });
  });

  describe('formatBytes()', () => {
    test('should format 0 bytes', () => {
      const field = new FileField();
      expect(field.formatBytes(0)).toBe('0 Bytes');
    });

    test('should format bytes', () => {
      const field = new FileField();
      expect(field.formatBytes(500)).toBe('500 Bytes');
    });

    test('should format kilobytes', () => {
      const field = new FileField();
      expect(field.formatBytes(1024)).toBe('1 KB');
      expect(field.formatBytes(1536)).toBe('1.5 KB');
    });

    test('should format megabytes', () => {
      const field = new FileField();
      expect(field.formatBytes(1024 * 1024)).toBe('1 MB');
      expect(field.formatBytes(5 * 1024 * 1024)).toBe('5 MB');
      expect(field.formatBytes(2.5 * 1024 * 1024)).toBe('2.5 MB');
    });

    test('should format gigabytes', () => {
      const field = new FileField();
      expect(field.formatBytes(1024 * 1024 * 1024)).toBe('1 GB');
      expect(field.formatBytes(1.5 * 1024 * 1024 * 1024)).toBe('1.5 GB');
    });
  });

  describe('Static helper methods', () => {
    describe('isImage()', () => {
      test('should return true for image MIME types', () => {
        expect(FileField.isImage('image/png')).toBe(true);
        expect(FileField.isImage('image/jpeg')).toBe(true);
        expect(FileField.isImage('image/gif')).toBe(true);
        expect(FileField.isImage('image/svg+xml')).toBe(true);
      });

      test('should return false for non-image MIME types', () => {
        expect(FileField.isImage('application/pdf')).toBe(false);
        expect(FileField.isImage('video/mp4')).toBe(false);
        expect(FileField.isImage('text/plain')).toBe(false);
      });

      test('should return false for null/undefined', () => {
        expect(FileField.isImage(null)).toBe(false);
        expect(FileField.isImage(undefined)).toBe(false);
      });
    });

    describe('isVideo()', () => {
      test('should return true for video MIME types', () => {
        expect(FileField.isVideo('video/mp4')).toBe(true);
        expect(FileField.isVideo('video/mpeg')).toBe(true);
        expect(FileField.isVideo('video/quicktime')).toBe(true);
      });

      test('should return false for non-video MIME types', () => {
        expect(FileField.isVideo('image/png')).toBe(false);
        expect(FileField.isVideo('application/pdf')).toBe(false);
      });

      test('should return false for null/undefined', () => {
        expect(FileField.isVideo(null)).toBe(false);
        expect(FileField.isVideo(undefined)).toBe(false);
      });
    });

    describe('isDocument()', () => {
      test('should return true for document MIME types', () => {
        expect(FileField.isDocument('application/pdf')).toBe(true);
        expect(FileField.isDocument('application/msword')).toBe(true);
        expect(FileField.isDocument('application/vnd.openxmlformats-officedocument.wordprocessingml.document')).toBe(true);
        expect(FileField.isDocument('application/vnd.ms-excel')).toBe(true);
        expect(FileField.isDocument('text/plain')).toBe(true);
        expect(FileField.isDocument('text/csv')).toBe(true);
      });

      test('should return false for non-document MIME types', () => {
        expect(FileField.isDocument('image/png')).toBe(false);
        expect(FileField.isDocument('video/mp4')).toBe(false);
      });

      test('should return false for null/undefined', () => {
        expect(FileField.isDocument(null)).toBe(false);
        expect(FileField.isDocument(undefined)).toBe(false);
      });
    });
  });
});
