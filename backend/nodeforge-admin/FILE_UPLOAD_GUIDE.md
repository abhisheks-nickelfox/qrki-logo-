# NodeForge Admin - File Upload Guide

## Table of Contents

1. [Getting Started](#getting-started)
2. [Configuration](#configuration)
3. [Storage Adapters](#storage-adapters)
4. [Usage Examples](#usage-examples)
5. [API Reference](#api-reference)
6. [Troubleshooting](#troubleshooting)

## Getting Started

NodeForge Admin provides built-in file upload functionality with support for multiple storage backends including local filesystem, Cloudinary, and Amazon S3.

### Basic Setup

1. **Install required dependencies:**

```bash
npm install multer  # Required for file uploads
```

2. **Configure file uploads in your admin initialization:**

```javascript
const { AdminCore, SequelizeAdapter } = require('@nickelfox/nodeforge-admin');

const admin = new AdminCore({
  upload: {
    defaultStorage: 'local',  // Default storage adapter
    local: {
      uploadDir: './uploads',  // Directory for uploaded files
      baseUrl: '/uploads'      // Public URL prefix
    }
  }
});

await admin.init(new SequelizeAdapter(sequelize));
```

3. **Configure a model with file fields:**

```javascript
admin.register('User', User, {
  fields: {
    avatar: {
      widget: 'file',
      storage: 'local',
      maxSize: 5 * 1024 * 1024,  // 5MB
      accept: ['image/*']
    }
  }
});
```

4. **Serve uploaded files (for local storage):**

```javascript
const express = require('express');
const app = express();

// Serve static files from uploads directory
app.use('/uploads', express.static('uploads'));
```

That's it! Your admin panel now supports file uploads.

## Configuration

### Upload Configuration Options

```javascript
{
  upload: {
    // Default storage adapter to use
    defaultStorage: 'local',
    
    // Local filesystem storage
    local: {
      uploadDir: './uploads',     // Upload directory
      baseUrl: '/uploads',        // Public URL prefix
      createDirs: true            // Auto-create directories
    },
    
    // Cloudinary storage (optional)
    cloudinary: {
      cloudName: 'your-cloud-name',
      apiKey: 'your-api-key',
      apiSecret: 'your-api-secret',
      folder: 'nodeforge'         // Optional folder prefix
    },
    
    // Amazon S3 storage (optional)
    s3: {
      bucket: 'your-bucket-name',
      region: 'us-east-1',
      accessKeyId: 'your-access-key',
      secretAccessKey: 'your-secret-key',
      acl: 'public-read'          // Optional ACL
    }
  }
}
```

### Field Configuration Options

```javascript
{
  fields: {
    fieldName: {
      widget: 'file',              // Required: marks field as file upload
      storage: 'local',            // Storage adapter to use
      maxSize: 5 * 1024 * 1024,   // Max file size in bytes (5MB)
      accept: ['image/*'],         // Accepted MIME types
      label: 'Profile Picture',    // Field label
      required: false              // Whether field is required
    }
  }
}
```

### Accepted MIME Types

You can specify accepted file types using MIME type patterns:

```javascript
// Accept all images
accept: ['image/*']

// Accept specific image types
accept: ['image/jpeg', 'image/png', 'image/gif']

// Accept documents
accept: [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]

// Accept any file type
accept: ['*/*']
```

## Storage Adapters

### Local Storage

Stores files on the local filesystem.

**Pros:**
- Simple setup
- No external dependencies
- Fast for development

**Cons:**
- Not suitable for distributed systems
- Requires serving static files
- No built-in CDN

**Configuration:**

```javascript
{
  upload: {
    local: {
      uploadDir: './uploads',
      baseUrl: '/uploads'
    }
  }
}
```

**Serving Files:**

```javascript
app.use('/uploads', express.static('uploads'));
```

### Cloudinary

Stores files on Cloudinary's cloud storage with automatic image optimization.

**Pros:**
- Automatic image optimization
- Built-in CDN
- Image transformations
- No server storage needed

**Cons:**
- Requires external account
- API rate limits on free tier

**Setup:**

1. Install Cloudinary SDK:
```bash
npm install cloudinary
```

2. Configure:
```javascript
{
  upload: {
    cloudinary: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
      apiSecret: process.env.CLOUDINARY_API_SECRET,
      folder: 'my-app'
    }
  }
}
```

### Amazon S3

Stores files on Amazon S3 with high scalability.

**Pros:**
- Highly scalable
- Reliable
- Can integrate with CloudFront CDN
- Fine-grained access control

**Cons:**
- Requires AWS account
- More complex setup
- Costs based on storage and bandwidth

**Setup:**

1. Install AWS SDK:
```bash
npm install @aws-sdk/client-s3
```

2. Configure:
```javascript
{
  upload: {
    s3: {
      bucket: process.env.AWS_S3_BUCKET,
      region: process.env.AWS_REGION,
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      acl: 'public-read'
    }
  }
}
```

### Custom Storage Adapter

You can create custom storage adapters by extending the `StorageAdapter` base class:

```javascript
const { StorageAdapter } = require('@nickelfox/nodeforge-admin');

class MyCustomAdapter extends StorageAdapter {
  async upload(file, options) {
    // Upload file to your storage
    // Return { url, key }
    return {
      url: 'https://example.com/file.jpg',
      key: 'unique-file-key'
    };
  }

  async delete(key) {
    // Delete file from your storage
    return true;
  }

  getUrl(key) {
    // Return public URL for file
    return `https://example.com/${key}`;
  }
}

// Register custom adapter
admin.configureStorage('custom', new MyCustomAdapter());
```

## Usage Examples

### Basic File Upload

```javascript
// Model definition
const User = sequelize.define('User', {
  name: DataTypes.STRING,
  avatar: DataTypes.STRING,
  avatarKey: DataTypes.STRING  // Auto-managed by NodeForge
});

// Admin configuration
admin.register('User', User, {
  fields: {
    avatar: {
      widget: 'file',
      maxSize: 2 * 1024 * 1024,  // 2MB
      accept: ['image/*']
    }
  }
});
```

### Multiple File Fields

```javascript
admin.register('Product', Product, {
  fields: {
    image: {
      widget: 'file',
      storage: 'cloudinary',
      accept: ['image/*'],
      label: 'Product Image'
    },
    manual: {
      widget: 'file',
      storage: 's3',
      accept: ['application/pdf'],
      label: 'User Manual'
    }
  }
});
```

### Different Storage Per Field

```javascript
admin.register('Article', Article, {
  fields: {
    thumbnail: {
      widget: 'file',
      storage: 'cloudinary',  // Use Cloudinary for images
      accept: ['image/*']
    },
    attachment: {
      widget: 'file',
      storage: 's3',          // Use S3 for documents
      accept: ['application/pdf', 'application/msword']
    }
  }
});
```

### Programmatic File Upload

```javascript
const uploadManager = admin.getUploadManager();

// Upload a file
const result = await uploadManager.handleUpload(file, {
  modelName: 'User',
  fieldName: 'avatar',
  recordId: userId,
  storage: 'cloudinary'  // Optional: override default
});

console.log(result.url);  // Public URL
console.log(result.key);  // Storage key

// Delete a file
await uploadManager.handleDelete(fileKey, {
  modelName: 'User',
  fieldName: 'avatar'
});
```

## API Reference

### AdminCore Methods

#### `configureStorage(name, adapter)`

Register a storage adapter.

```javascript
admin.configureStorage('custom', new MyStorageAdapter());
```

#### `configureFileField(modelName, fieldName, options)`

Configure a file field for a model.

```javascript
admin.configureFileField('User', 'avatar', {
  storage: 'cloudinary',
  maxSize: 5 * 1024 * 1024,
  accept: ['image/*']
});
```

#### `getUploadManager()`

Get the UploadManager instance.

```javascript
const uploadManager = admin.getUploadManager();
```

### UploadManager Methods

#### `registerStorage(name, adapter)`

Register a storage adapter.

#### `registerFileField(modelName, fieldName, fileField)`

Register a file field configuration.

#### `handleUpload(file, options)`

Upload a file.

**Parameters:**
- `file`: File object from multer
- `options.modelName`: Model name
- `options.fieldName`: Field name
- `options.recordId`: Record ID
- `options.storage`: Storage adapter name (optional)

**Returns:** `{ url, key }`

#### `handleDelete(key, options)`

Delete a file.

**Parameters:**
- `key`: Storage key
- `options.storage`: Storage adapter name (optional)
- `options.modelName`: Model name (for field lookup)
- `options.fieldName`: Field name (for field lookup)

### FileField Class

```javascript
const { FileField } = require('@nickelfox/nodeforge-admin');

const fileField = new FileField({
  storage: 'local',
  maxSize: 5 * 1024 * 1024,
  accept: ['image/*'],
  label: 'Avatar',
  required: false
});

// Validate a file
fileField.validate(file);  // Throws ValidationError if invalid
```

## Troubleshooting

### Files not uploading

**Check:**
1. Multer is installed: `npm install multer`
2. Upload directory exists and is writable (for local storage)
3. File size is within limits
4. MIME type is accepted
5. Record ID is provided (files can only be uploaded to existing records)

### Files not displaying

**For local storage:**
1. Ensure static file serving is configured:
   ```javascript
   app.use('/uploads', express.static('uploads'));
   ```
2. Check `baseUrl` matches your static route

**For Cloudinary/S3:**
1. Verify credentials are correct
2. Check bucket/folder permissions
3. Ensure files are public-readable

### Upload fails with "Record ID is missing"

Files can only be uploaded to existing database records. Save the record first, then upload files.

**Solution:**
1. Create/save the record
2. Then upload files using the record's ID

### CORS errors

If uploading from a different domain:

```javascript
const cors = require('cors');
app.use(cors({
  origin: 'https://your-frontend-domain.com',
  credentials: true
}));
```

### Large file uploads timing out

Increase timeout limits:

```javascript
// Express timeout
app.use((req, res, next) => {
  req.setTimeout(300000);  // 5 minutes
  next();
});

// Multer file size limit
{
  upload: {
    local: {
      maxSize: 50 * 1024 * 1024  // 50MB
    }
  }
}
```

### Memory issues with large files

Multer uses memory storage by default. For large files, consider:
1. Using streaming uploads
2. Increasing Node.js memory: `node --max-old-space-size=4096 server.js`
3. Using direct-to-storage uploads (future feature)

## Best Practices

1. **Always validate file types** - Don't rely on client-side validation alone
2. **Set reasonable file size limits** - Prevent abuse and server overload
3. **Use appropriate storage** - Images on Cloudinary, documents on S3
4. **Clean up old files** - Implement cleanup for replaced/deleted files
5. **Secure your uploads** - Validate, sanitize, and scan uploaded files
6. **Use environment variables** - Never commit API keys to version control
7. **Monitor storage usage** - Track and alert on storage costs
8. **Implement rate limiting** - Prevent upload abuse

## Migration Guide

### From Custom Implementation

If you have an existing custom file upload implementation:

1. **Identify file fields** in your models
2. **Add field configuration** to admin setup
3. **Update database schema** to include `*Key` fields for storage keys
4. **Migrate existing files** to new storage (if changing storage)
5. **Update file URLs** in database if needed
6. **Remove custom upload routes** - NodeForge handles this now
7. **Test thoroughly** before deploying

### Example Migration

**Before:**
```javascript
// Custom route
app.post('/upload-avatar/:userId', upload.single('avatar'), async (req, res) => {
  // Custom upload logic
});
```

**After:**
```javascript
// Just configure the field
admin.register('User', User, {
  fields: {
    avatar: {
      widget: 'file',
      accept: ['image/*']
    }
  }
});
// NodeForge automatically creates the upload route
```

## Support

For issues, questions, or feature requests:
- GitHub Issues: https://github.com/your-repo/nodeforge-admin
- Documentation: https://nodeforge-admin.dev
- Discord: https://discord.gg/nodeforge
