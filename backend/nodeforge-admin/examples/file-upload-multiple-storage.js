/**
 * Multiple Storage Adapters Example
 * Demonstrates using different storage adapters for different file types
 */

const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');
const { AdminCore, SequelizeAdapter } = require('@nickelfox/nodeforge-admin');
require('dotenv').config();

// Initialize Express
const app = express();
app.use(express.json());

// Initialize Sequelize
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: './database.db',
  logging: false
});

// Define Article model with multiple file fields
const Article = sequelize.define('Article', {
  title: {
    type: DataTypes.STRING,
    allowNull: false
  },
  content: {
    type: DataTypes.TEXT
  },
  // Featured image - stored on Cloudinary for optimization
  featuredImage: {
    type: DataTypes.STRING
  },
  featuredImageKey: {
    type: DataTypes.STRING
  },
  // PDF attachment - stored on S3 for reliability
  pdfAttachment: {
    type: DataTypes.STRING
  },
  pdfAttachmentKey: {
    type: DataTypes.STRING
  },
  // Thumbnail - stored locally for quick access
  thumbnail: {
    type: DataTypes.STRING
  },
  thumbnailKey: {
    type: DataTypes.STRING
  }
});

// Initialize Admin with multiple storage adapters
const admin = new AdminCore({
  basePath: '/admin',
  upload: {
    defaultStorage: 'local',
    // Local storage for thumbnails
    local: {
      uploadDir: './uploads',
      baseUrl: '/uploads'
    },
    // Cloudinary for featured images
    cloudinary: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
      apiSecret: process.env.CLOUDINARY_API_SECRET,
      folder: 'articles'
    },
    // S3 for PDF documents
    s3: {
      bucket: process.env.AWS_S3_BUCKET,
      region: process.env.AWS_REGION,
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      acl: 'public-read'
    }
  }
});

async function start() {
  // Sync database
  await sequelize.sync({ alter: true });

  // Initialize admin
  await admin.init(new SequelizeAdapter(sequelize));

  // Configure Article model with multiple file fields
  admin.register('Article', Article, {
    fields: {
      featuredImage: {
        widget: 'file',
        storage: 'cloudinary',  // Use Cloudinary for images
        maxSize: 10 * 1024 * 1024,
        accept: ['image/jpeg', 'image/png', 'image/webp'],
        label: 'Featured Image'
      },
      pdfAttachment: {
        widget: 'file',
        storage: 's3',  // Use S3 for PDFs
        maxSize: 50 * 1024 * 1024,
        accept: ['application/pdf'],
        label: 'PDF Attachment'
      },
      thumbnail: {
        widget: 'file',
        storage: 'local',  // Use local storage for thumbnails
        maxSize: 2 * 1024 * 1024,
        accept: ['image/jpeg', 'image/png'],
        label: 'Thumbnail'
      }
    },
    listDisplay: ['id', 'title', 'featuredImage', 'pdfAttachment']
  });

  // Serve local uploads
  app.use('/uploads', express.static('uploads'));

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
    console.log('Storage configuration:');
    console.log('  - Featured images: Cloudinary');
    console.log('  - PDF attachments: Amazon S3');
    console.log('  - Thumbnails: Local filesystem');
  });
}

start().catch(console.error);
