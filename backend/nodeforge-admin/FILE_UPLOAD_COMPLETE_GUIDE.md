# NodeForge Admin - Complete File Upload Guide

## 🎉 Overview

NodeForge Admin provides **automatic file upload functionality** with zero configuration required. The framework handles everything:

- ✅ **Automatic Authentication** - All upload routes are automatically protected with JWT
- ✅ **Automatic CORS** - CORS headers automatically added to all routes
- ✅ **Automatic Routes** - Upload/delete endpoints created automatically
- ✅ **Multiple Storage Options** - Local, Cloudinary, S3, or custom adapters
- ✅ **File Validation** - Size limits, MIME type checking
- ✅ **Database Integration** - Automatic URL and key storage
- ✅ **UI Integration** - React UI automatically shows file upload widgets

**No manual route creation, no manual middleware setup, no manual authentication - it just works!**

---

## 📋 Table of Contents

1. [Quick Start](#quick-start)
2. [Storage Adapters](#storage-adapters)
3. [Configuration](#configuration)
4. [Automatic Features](#automatic-features)
5. [Usage Examples](#usage-examples)
6. [API Reference](#api-reference)
7. [Troubleshooting](#troubleshooting)

---

## 🚀 Quick Start

### Step 1: Install Dependencies

```bash
# Core dependency (required)
npm install multer

# Storage adapters (install what you need)
npm install cloudinary          # For Cloudinary
npm install @aws-sdk/client-s3  # For Amazon S3
```

### Step 2: Configure Storage Adapter

```javascript
const { AdminCore, SequelizeAdapter, CloudinaryStorageAdapter } = require('nodeforge-admin');

const admin = new AdminCore({
  basePath: '/admin',
  auth: {
    enabled: true,
    jwtSecret: process.env.JWT_SECRET
  }
});

// Initialize admin
await admin.init(new SequelizeAdapter(sequelize));

// Register Cloudinary storage adapter
const cloudinaryAdapter = new CloudinaryStorageAdapter({
  cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  apiKey: process.env.CLOUDINARY_API_KEY,
  apiSecret: process.env.CLOUDINARY_API_SECRET,
  folder: 'my-app'
});

admin.configureStorage('cloudinary', cloudinaryAdapter);
```

### Step 3: Configure Model with File Field

```javascript
admin.configureModel('Product', {
  fields: {
    image: {
      widget: 'file',
      type: 'file',
      storage: 'cloudinary',
      maxSize: 5 * 1024 * 1024,  // 5MB
      accept: ['image/jpeg', 'image/png', 'image/webp'],
      label: 'Product Image'
    }
  }
});

// Optional: Explicit file field configuration
admin.configureFileField('Product', 'image', {
  storage: 'cloudinary',
  maxSize: 5 * 1024 * 1024,
  accept: ['image/jpeg', 'image/png', 'image/webp']
});
```

### Step 4: That's It!

The framework automatically:
- ✅ Creates upload endpoint: `POST /api/admin/Product/:id/upload/image`
- ✅ Creates delete endpoint: `DELETE /api/admin/Product/:id/upload/image`
- ✅ Protects routes with JWT authentication
- ✅ Adds CORS headers
- ✅ Validates file size and type
- ✅ Stores file URL and key in database
- ✅ Shows file upload widget in React UI

---

## 🗄️ Storage Adapters

### Local Storage

Store files on your server's filesystem.

**Pros:**
- ✅ Simple setup
- ✅ No external dependencies
- ✅ Fast for development
- ✅ No API costs

**Cons:**
- ❌ Not suitable for distributed systems
- ❌ Requires serving static files
- ❌ No built-in CDN
- ❌ Manual backup required

**Configuration:**

```javascript
const { LocalStorageAdapter } = require('nodeforge-admin');

const localAdapter = new LocalStorageAdapter({
  uploadDir: './uploads',  // Directory to store files
  baseUrl: '/uploads'      // Public URL prefix
});

admin.configureStorage('local', localAdapter);

// Serve static files (required for local storage)
app.use('/uploads', express.static('uploads'));
```

**Environment Variables:**

```env
# Not required for local storage
```

---

### Cloudinary

Store files on Cloudinary's cloud storage with automatic image optimization.

**Pros:**
- ✅ Automatic image optimization
- ✅ Built-in CDN
- ✅ Image transformations
- ✅ No server storage needed
- ✅ Automatic backups

**Cons:**
- ❌ Requires external account
- ❌ API rate limits on free tier
- ❌ Costs for high usage

**Configuration:**

```javascript
const { CloudinaryStorageAdapter } = require('nodeforge-admin');

const cloudinaryAdapter = new CloudinaryStorageAdapter({
  cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  apiKey: process.env.CLOUDINARY_API_KEY,
  apiSecret: process.env.CLOUDINARY_API_SECRET,
  folder: 'my-app',  // Optional: organize files in folders
  uploadOptions: {   // Optional: additional Cloudinary options
    resource_type: 'auto',
    quality: 'auto',
    fetch_format: 'auto'
  }
});

admin.configureStorage('cloudinary', cloudinaryAdapter);
```

**Environment Variables:**

```env
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

**Get Credentials:**
1. Sign up at https://cloudinary.com
2. Go to Dashboard
3. Copy Cloud Name, API Key, and API Secret

---

### Amazon S3

Store files on Amazon S3 with high scalability.

**Pros:**
- ✅ Highly scalable
- ✅ Reliable (99.999999999% durability)
- ✅ Can integrate with CloudFront CDN
- ✅ Fine-grained access control
- ✅ Versioning support

**Cons:**
- ❌ Requires AWS account
- ❌ More complex setup
- ❌ Costs based on storage and bandwidth

**Configuration:**

```javascript
const { S3StorageAdapter } = require('nodeforge-admin');

const s3Adapter = new S3StorageAdapter({
  bucket: process.env.AWS_S3_BUCKET,
  region: process.env.AWS_REGION,
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  prefix: 'my-app/',  // Optional: prefix for all files
  acl: 'public-read', // Optional: file permissions
  uploadOptions: {}   // Optional: additional S3 options
});

admin.configureStorage('s3', s3Adapter);
```

**Environment Variables:**

```env
AWS_S3_BUCKET=your-bucket-name
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
```

**Get Credentials:**
1. Sign up at https://aws.amazon.com
2. Create S3 bucket
3. Create IAM user with S3 permissions
4. Generate access keys

---

### Custom Storage Adapter

Create your own storage adapter for any service.

```javascript
const { StorageAdapter } = require('nodeforge-admin');

class MyCustomAdapter extends StorageAdapter {
  constructor(config) {
    super(config);
    this.apiKey = config.apiKey;
  }

  validateConfig() {
    if (!this.apiKey) {
      throw new Error('apiKey is required');
    }
    return true;
  }

  async upload(file, options) {
    // Upload file to your storage service
    const { modelName, fieldName, recordId } = options;
    
    // Your upload logic here
    const response = await yourStorageService.upload(file.buffer);
    
    // Return URL and key
    return {
      url: response.publicUrl,
      key: response.fileId
    };
  }

  async delete(key) {
    // Delete file from your storage service
    await yourStorageService.delete(key);
    return true;
  }

  getUrl(key) {
    // Return public URL for file
    return `https://your-cdn.com/${key}`;
  }
}

// Register custom adapter
admin.configureStorage('custom', new MyCustomAdapter({
  apiKey: process.env.CUSTOM_API_KEY
}));
```

---

## ⚙️ Configuration

### Model Configuration

```javascript
admin.configureModel('Product', {
  // Display configuration
  listDisplay: ['name', 'price', 'image'],
  
  // File field configuration
  fields: {
    image: {
      widget: 'file',           // Required: marks as file field
      type: 'file',             // Required: field type
      storage: 'cloudinary',    // Storage adapter to use
      maxSize: 5 * 1024 * 1024, // Max file size (5MB)
      accept: [                 // Accepted MIME types
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/svg+xml'
      ],
      label: 'Product Image',   // Field label in UI
      helpText: 'Upload product image (max 5MB)'
    },
    manual: {
      widget: 'file',
      type: 'file',
      storage: 's3',            // Different storage per field
      maxSize: 10 * 1024 * 1024,
      accept: ['application/pdf'],
      label: 'User Manual'
    }
  }
});
```

### File Field Configuration

```javascript
// Alternative: Explicit file field configuration
admin.configureFileField('Product', 'image', {
  storage: 'cloudinary',
  maxSize: 5 * 1024 * 1024,
  accept: ['image/jpeg', 'image/png', 'image/webp'],
  label: 'Product Image',
  cloudinary: {  // Storage-specific options
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
    folder: 'products'
  }
});
```

### Database Schema

Your model needs two fields for each file:

```javascript
const Product = sequelize.define('Product', {
  name: DataTypes.STRING,
  price: DataTypes.DECIMAL,
  
  // File URL (public URL for display)
  image: DataTypes.STRING,
  
  // File key (storage identifier for deletion)
  imageKey: DataTypes.STRING
});
```

**Important:** The framework automatically manages both fields:
- `image` - Stores the public URL
- `imageKey` - Stores the storage key for deletion

---

## 🤖 Automatic Features

### 1. Automatic Authentication

All file upload routes are automatically protected with JWT authentication.

```javascript
// You configure auth once
const admin = new AdminCore({
  auth: {
    enabled: true,
    jwtSecret: process.env.JWT_SECRET
  }
});

// Framework automatically:
// ✅ Protects upload routes with JWT
// ✅ Validates tokens on every request
// ✅ Extracts user from token
// ✅ Passes user to hooks
```

**No manual authentication middleware needed!**

### 2. Automatic CORS

CORS headers are automatically added to all routes.

```javascript
// Framework automatically adds:
// Access-Control-Allow-Origin: *
// Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS
// Access-Control-Allow-Headers: Content-Type, Authorization
```

**No manual CORS configuration needed!**

### 3. Automatic Routes

Upload and delete routes are automatically created.

```javascript
// Framework automatically creates:
// POST   /api/admin/Product/:id/upload/image
// DELETE /api/admin/Product/:id/upload/image
```

**No manual route creation needed!**

### 4. Automatic Validation

File size and MIME type validation is automatic.

```javascript
// Framework automatically:
// ✅ Checks file size against maxSize
// ✅ Validates MIME type against accept list
// ✅ Returns 400 error if validation fails
```

**No manual validation needed!**

### 5. Automatic Database Updates

File URLs and keys are automatically stored in database.

```javascript
// Framework automatically:
// ✅ Stores file URL in `image` field
// ✅ Stores storage key in `imageKey` field
// ✅ Deletes old file when new file uploaded
// ✅ Updates database in transaction
```

**No manual database updates needed!**

### 6. Automatic UI Integration

React UI automatically shows file upload widgets.

```javascript
// Framework automatically:
// ✅ Detects file fields from schema
// ✅ Renders file upload widget
// ✅ Shows image preview
// ✅ Handles upload progress
// ✅ Shows upload errors
```

**No manual UI code needed!**

---

## 💡 Usage Examples

### Example 1: Basic Image Upload

```javascript
// Model
const Product = sequelize.define('Product', {
  name: DataTypes.STRING,
  image: DataTypes.STRING,
  imageKey: DataTypes.STRING
});

// Configuration
admin.configureModel('Product', {
  fields: {
    image: {
      widget: 'file',
      storage: 'cloudinary',
      maxSize: 5 * 1024 * 1024,
      accept: ['image/*']
    }
  }
});

// That's it! Framework handles everything else.
```

### Example 2: Multiple File Fields

```javascript
// Model
const Article = sequelize.define('Article', {
  title: DataTypes.STRING,
  thumbnail: DataTypes.STRING,
  thumbnailKey: DataTypes.STRING,
  attachment: DataTypes.STRING,
  attachmentKey: DataTypes.STRING
});

// Configuration
admin.configureModel('Article', {
  fields: {
    thumbnail: {
      widget: 'file',
      storage: 'cloudinary',  // Images on Cloudinary
      accept: ['image/*'],
      label: 'Thumbnail'
    },
    attachment: {
      widget: 'file',
      storage: 's3',          // Documents on S3
      accept: ['application/pdf'],
      label: 'PDF Attachment'
    }
  }
});
```

### Example 3: With Hooks

```javascript
// Auto-approve uploaded files
admin.registerHook('Product', {
  beforeCreate: async (ctx) => {
    if (ctx.data.image) {
      ctx.data.imageApproved = true;
      ctx.data.imageApprovedAt = new Date();
      ctx.data.imageApprovedBy = ctx.user?.id;
    }
    return ctx.data;
  },
  
  beforeUpdate: async (ctx) => {
    // If image changed, reset approval
    if (ctx.data.image && ctx.data.image !== ctx.instance?.image) {
      ctx.data.imageApproved = false;
      ctx.data.imageApprovedAt = null;
      ctx.data.imageApprovedBy = null;
    }
    return ctx.data;
  }
});
```

### Example 4: Programmatic Upload

```javascript
const uploadManager = admin.getUploadManager();

// Upload a file programmatically
const result = await uploadManager.handleUpload(file, {
  modelName: 'Product',
  fieldName: 'image',
  recordId: productId,
  storage: 'cloudinary'  // Optional: override default
});

console.log('File URL:', result.url);
console.log('Storage Key:', result.key);

// Delete a file programmatically
await uploadManager.handleDelete(fileKey, {
  modelName: 'Product',
  fieldName: 'image'
});
```

### Example 5: Custom Validation

```javascript
admin.registerHook('Product', {
  beforeCreate: async (ctx) => {
    // Custom validation for uploaded files
    if (ctx.data.image) {
      // Check if image dimensions are valid (example)
      const dimensions = await getImageDimensions(ctx.data.image);
      if (dimensions.width < 800 || dimensions.height < 600) {
        throw new Error('Image must be at least 800x600 pixels');
      }
    }
    return ctx.data;
  }
});
```

---

## 📚 API Reference

### AdminCore Methods

#### `configureStorage(name, adapter)`

Register a storage adapter.

```javascript
admin.configureStorage('cloudinary', cloudinaryAdapter);
admin.configureStorage('s3', s3Adapter);
admin.configureStorage('custom', customAdapter);
```

#### `configureFileField(modelName, fieldName, options)`

Configure a file field for a model.

```javascript
admin.configureFileField('Product', 'image', {
  storage: 'cloudinary',
  maxSize: 5 * 1024 * 1024,
  accept: ['image/*'],
  label: 'Product Image'
});
```

#### `getUploadManager()`

Get the UploadManager instance for programmatic uploads.

```javascript
const uploadManager = admin.getUploadManager();
```

### UploadManager Methods

#### `handleUpload(file, options)`

Upload a file.

**Parameters:**
- `file` - File object from multer
- `options.modelName` - Model name
- `options.fieldName` - Field name
- `options.recordId` - Record ID
- `options.storage` - Storage adapter name (optional)

**Returns:** `Promise<{url: string, key: string}>`

```javascript
const result = await uploadManager.handleUpload(file, {
  modelName: 'Product',
  fieldName: 'image',
  recordId: 123
});
```

#### `handleDelete(key, options)`

Delete a file.

**Parameters:**
- `key` - Storage key
- `options.storage` - Storage adapter name (optional)
- `options.modelName` - Model name (for field lookup)
- `options.fieldName` - Field name (for field lookup)

**Returns:** `Promise<boolean>`

```javascript
await uploadManager.handleDelete('file-key', {
  modelName: 'Product',
  fieldName: 'image'
});
```

### Storage Adapter Interface

All storage adapters must implement:

```javascript
class StorageAdapter {
  // Validate configuration
  validateConfig() {
    return true;
  }

  // Upload a file
  async upload(file, options) {
    return { url, key };
  }

  // Delete a file
  async delete(key) {
    return true;
  }

  // Get public URL for a key
  getUrl(key) {
    return 'https://...';
  }

  // Generate safe filename
  generateSafeFilename(originalName, options) {
    return 'safe-filename.jpg';
  }
}
```

---

## 🔧 Troubleshooting

### Files Not Uploading

**Check:**
1. ✅ Multer is installed: `npm install multer`
2. ✅ Storage adapter package is installed
3. ✅ Environment variables are set correctly
4. ✅ File size is within `maxSize` limit
5. ✅ MIME type is in `accept` list
6. ✅ Record exists (files can only be uploaded to existing records)
7. ✅ User is authenticated (check JWT token)

**Debug:**
```javascript
// Check if upload manager is configured
const uploadManager = admin.getUploadManager();
console.log('Upload manager:', uploadManager);

// Check if storage adapter is registered
const adapter = uploadManager.getStorage('cloudinary');
console.log('Storage adapter:', adapter);
```

### Files Not Displaying

**For Local Storage:**
1. ✅ Ensure static file serving is configured:
   ```javascript
   app.use('/uploads', express.static('uploads'));
   ```
2. ✅ Check `baseUrl` matches your static route
3. ✅ Verify file exists in upload directory

**For Cloudinary:**
1. ✅ Verify credentials are correct
2. ✅ Check Cloudinary dashboard for uploaded files
3. ✅ Ensure files are public-readable

**For S3:**
1. ✅ Verify bucket permissions
2. ✅ Check ACL is set to `public-read`
3. ✅ Ensure bucket policy allows public access

### Authentication Errors

**Error:** `401 Unauthorized`

**Solution:**
1. ✅ Ensure auth is enabled in AdminCore config
2. ✅ Check JWT token is valid
3. ✅ Verify token is sent in Authorization header:
   ```
   Authorization: Bearer <token>
   ```

### CORS Errors

**Error:** `CORS policy: No 'Access-Control-Allow-Origin' header`

**Solution:**
Framework automatically adds CORS headers. If still getting errors:

1. ✅ Check if custom CORS middleware is conflicting
2. ✅ Verify frontend is sending correct headers
3. ✅ Check browser console for actual error

### File Size Errors

**Error:** `File size exceeds maximum allowed size`

**Solution:**
1. ✅ Increase `maxSize` in field configuration
2. ✅ Check actual file size
3. ✅ Verify multer limits:
   ```javascript
   // Increase multer limits if needed
   const multer = require('multer');
   const upload = multer({
     limits: {
       fileSize: 10 * 1024 * 1024  // 10MB
     }
   });
   ```

### Storage Adapter Errors

**Error:** `Storage adapter not found`

**Solution:**
1. ✅ Verify adapter is registered:
   ```javascript
   admin.configureStorage('cloudinary', cloudinaryAdapter);
   ```
2. ✅ Check storage name matches in field config:
   ```javascript
   fields: {
     image: {
       storage: 'cloudinary'  // Must match registered name
     }
   }
   ```

### Database Errors

**Error:** `Column 'imageKey' doesn't exist`

**Solution:**
Add the key field to your model:
```javascript
const Product = sequelize.define('Product', {
  image: DataTypes.STRING,
  imageKey: DataTypes.STRING  // Add this field
});
```

---

## 🎯 Best Practices

### 1. Security

```javascript
// ✅ DO: Validate file types
accept: ['image/jpeg', 'image/png']

// ❌ DON'T: Accept all files
accept: ['*/*']

// ✅ DO: Set reasonable size limits
maxSize: 5 * 1024 * 1024  // 5MB

// ❌ DON'T: Allow unlimited size
maxSize: Infinity
```

### 2. Storage Selection

```javascript
// ✅ DO: Use Cloudinary for images
fields: {
  photo: {
    storage: 'cloudinary',  // Automatic optimization
    accept: ['image/*']
  }
}

// ✅ DO: Use S3 for documents
fields: {
  document: {
    storage: 's3',  // Better for large files
    accept: ['application/pdf']
  }
}
```

### 3. Environment Variables

```javascript
// ✅ DO: Use environment variables
cloudName: process.env.CLOUDINARY_CLOUD_NAME

// ❌ DON'T: Hardcode credentials
cloudName: 'my-cloud-name'  // Never commit this!
```

### 4. Error Handling

```javascript
// ✅ DO: Handle upload errors
admin.registerHook('Product', {
  afterCreate: async (ctx) => {
    if (ctx.data.image) {
      try {
        // Process image
        await processImage(ctx.data.image);
      } catch (error) {
        console.error('Image processing failed:', error);
        // Don't fail the whole operation
      }
    }
  }
});
```

### 5. Cleanup

```javascript
// ✅ DO: Clean up old files
admin.registerHook('Product', {
  beforeUpdate: async (ctx) => {
    // Delete old file when uploading new one
    if (ctx.data.image && ctx.instance.imageKey) {
      const uploadManager = admin.getUploadManager();
      await uploadManager.handleDelete(ctx.instance.imageKey, {
        modelName: 'Product',
        fieldName: 'image'
      });
    }
  }
});
```

---

## 📖 Complete Example

Here's a complete working example:

```javascript
// server.js
require('dotenv').config();
const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');
const { 
  AdminCore, 
  SequelizeAdapter, 
  CloudinaryStorageAdapter,
  ExpressAdapter
} = require('nodeforge-admin');

// Initialize Express
const app = express();
app.use(express.json());

// Initialize Sequelize
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: './database.db'
});

// Define Models
const Product = sequelize.define('Product', {
  name: DataTypes.STRING,
  price: DataTypes.DECIMAL,
  image: DataTypes.STRING,
  imageKey: DataTypes.STRING
});

const AdminUser = sequelize.define('AdminUser', {
  username: DataTypes.STRING,
  password: DataTypes.STRING,
  email: DataTypes.STRING,
  role: DataTypes.STRING
});

// Initialize Admin
const admin = new AdminCore({
  basePath: '/admin',
  auth: {
    enabled: true,
    jwtSecret: process.env.JWT_SECRET,
    userModel: AdminUser,
    initialAdmin: {
      username: 'admin',
      password: 'admin123',
      email: 'admin@example.com',
      role: 'SUPER_ADMIN'
    }
  }
});

// Initialize with Sequelize
await admin.init(new SequelizeAdapter(sequelize));

// Configure Cloudinary Storage
const cloudinaryAdapter = new CloudinaryStorageAdapter({
  cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  apiKey: process.env.CLOUDINARY_API_KEY,
  apiSecret: process.env.CLOUDINARY_API_SECRET,
  folder: 'products'
});
admin.configureStorage('cloudinary', cloudinaryAdapter);

// Configure Product Model
admin.configureModel('Product', {
  listDisplay: ['name', 'price', 'image'],
  searchFields: ['name'],
  fields: {
    image: {
      widget: 'file',
      type: 'file',
      storage: 'cloudinary',
      maxSize: 5 * 1024 * 1024,
      accept: ['image/jpeg', 'image/png', 'image/webp'],
      label: 'Product Image'
    }
  }
});

// Create Express Router
const expressAdapter = new ExpressAdapter(admin, { cors: true });
const adminRouter = expressAdapter.createRouter(express);
app.use('/api/admin', adminRouter);

// Sync database and start server
await sequelize.sync();
app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
  console.log('Admin API: http://localhost:3000/api/admin');
  console.log('Login: POST http://localhost:3000/api/admin/auth/login');
  console.log('Credentials: admin / admin123');
});
```

**.env file:**
```env
JWT_SECRET=your-secret-key-change-in-production
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

**Test the API:**
```bash
# 1. Login
curl -X POST http://localhost:3000/api/admin/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# 2. Create product
curl -X POST http://localhost:3000/api/admin/Product \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Product","price":99.99}'

# 3. Upload image
curl -X POST http://localhost:3000/api/admin/Product/1/upload/image \
  -H "Authorization: Bearer <token>" \
  -F "file=@product.jpg"

# 4. Get product with image
curl http://localhost:3000/api/admin/Product/1 \
  -H "Authorization: Bearer <token>"
```

---

## 🎓 Summary

NodeForge Admin's file upload system is designed to be:

1. **Zero Configuration** - Works out of the box
2. **Automatic** - Auth, CORS, routes, validation all automatic
3. **Flexible** - Multiple storage options
4. **Secure** - Built-in authentication and validation
5. **Easy** - Simple configuration, no boilerplate

**You configure once, framework handles everything else!**

---

## 📞 Support

- **Documentation**: [Full Docs](./README.md)
- **Examples**: [File Upload Examples](./examples/)
- **Issues**: [GitHub Issues](https://github.com/your-org/nodeforge-admin/issues)
- **Discord**: [Join Community](https://discord.gg/nodeforge)

---

## 📄 License

MIT
