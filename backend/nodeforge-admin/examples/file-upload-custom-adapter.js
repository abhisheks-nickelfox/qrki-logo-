/**
 * Custom Storage Adapter Example
 * Demonstrates creating a custom storage adapter
 */

const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');
const { AdminCore, SequelizeAdapter, StorageAdapter } = require('@nickelfox/nodeforge-admin');
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

// Initialize Express
const app = express();
app.use(express.json());

// Initialize Sequelize
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: './database.db',
  logging: false
});

/**
 * Custom Storage Adapter
 * Stores files with custom naming and organization
 */
class CustomStorageAdapter extends StorageAdapter {
  constructor(options = {}) {
    super();
    this.uploadDir = options.uploadDir || './custom-uploads';
    this.baseUrl = options.baseUrl || '/custom-uploads';
    this.organizationStrategy = options.organizationStrategy || 'date'; // 'date' or 'model'
  }

  /**
   * Generate custom file path based on organization strategy
   */
  generateFilePath(file, options) {
    const { modelName, fieldName } = options;
    const ext = path.extname(file.originalname);
    const hash = crypto.randomBytes(16).toString('hex');
    const filename = `${hash}${ext}`;

    if (this.organizationStrategy === 'date') {
      // Organize by date: uploads/2024/01/15/hash.jpg
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      return path.join(year.toString(), month, day, filename);
    } else {
      // Organize by model: uploads/User/avatar/hash.jpg
      return path.join(modelName, fieldName, filename);
    }
  }

  async upload(file, options) {
    try {
      // Generate file path
      const relativePath = this.generateFilePath(file, options);
      const fullPath = path.join(this.uploadDir, relativePath);
      const dir = path.dirname(fullPath);

      // Create directory if it doesn't exist
      await fs.mkdir(dir, { recursive: true });

      // Write file
      await fs.writeFile(fullPath, file.buffer);

      // Generate URL
      const url = `${this.baseUrl}/${relativePath.replace(/\\/g, '/')}`;

      return {
        url,
        key: relativePath
      };
    } catch (error) {
      throw new Error(`Upload failed: ${error.message}`);
    }
  }

  async delete(key) {
    try {
      const fullPath = path.join(this.uploadDir, key);
      await fs.unlink(fullPath);
      
      // Optionally clean up empty directories
      await this.cleanupEmptyDirs(path.dirname(fullPath));
      
      return true;
    } catch (error) {
      if (error.code === 'ENOENT') {
        return false; // File doesn't exist
      }
      throw new Error(`Delete failed: ${error.message}`);
    }
  }

  getUrl(key) {
    return `${this.baseUrl}/${key.replace(/\\/g, '/')}`;
  }

  /**
   * Clean up empty directories after file deletion
   */
  async cleanupEmptyDirs(dir) {
    try {
      const files = await fs.readdir(dir);
      if (files.length === 0 && dir !== this.uploadDir) {
        await fs.rmdir(dir);
        // Recursively clean parent directory
        await this.cleanupEmptyDirs(path.dirname(dir));
      }
    } catch (error) {
      // Ignore errors during cleanup
    }
  }
}

// Define User model
const User = sequelize.define('User', {
  name: DataTypes.STRING,
  email: DataTypes.STRING,
  avatar: DataTypes.STRING,
  avatarKey: DataTypes.STRING
});

// Initialize Admin with custom storage adapter
const admin = new AdminCore({
  basePath: '/admin',
  upload: {
    defaultStorage: 'custom'
  }
});

async function start() {
  // Sync database
  await sequelize.sync({ alter: true });

  // Initialize admin
  await admin.init(new SequelizeAdapter(sequelize));

  // Register custom storage adapter
  const customAdapter = new CustomStorageAdapter({
    uploadDir: './custom-uploads',
    baseUrl: '/custom-uploads',
    organizationStrategy: 'date'  // or 'model'
  });
  admin.configureStorage('custom', customAdapter);

  // Configure User model
  admin.register('User', User, {
    fields: {
      avatar: {
        widget: 'file',
        storage: 'custom',
        maxSize: 5 * 1024 * 1024,
        accept: ['image/*']
      }
    }
  });

  // Serve static files
  app.use('/custom-uploads', express.static('custom-uploads'));

  // Mount admin routes
  const { ExpressAdapter } = require('@nickelfox/nodeforge-admin');
  const expressAdapter = new ExpressAdapter(admin);
  const router = expressAdapter.createRouter(express);
  app.use('/api/admin', router);

  // Start server
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Admin API: http://localhost:${PORT}/api/admin`);
    console.log('Using custom storage adapter');
  });
}

start().catch(console.error);
