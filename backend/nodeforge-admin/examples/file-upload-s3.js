/**
 * Amazon S3 File Upload Example
 * Demonstrates file upload with S3 storage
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

// Define Document model
const Document = sequelize.define('Document', {
  title: {
    type: DataTypes.STRING,
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT
  },
  file: {
    type: DataTypes.STRING,
    allowNull: true
  },
  fileKey: {
    type: DataTypes.STRING,
    allowNull: true
  },
  fileSize: {
    type: DataTypes.INTEGER
  }
});

// Initialize Admin with S3 configuration
const admin = new AdminCore({
  basePath: '/admin',
  upload: {
    defaultStorage: 's3',
    s3: {
      bucket: process.env.AWS_S3_BUCKET,
      region: process.env.AWS_REGION || 'us-east-1',
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      acl: 'public-read'  // Make files publicly accessible
    }
  }
});

async function start() {
  // Sync database
  await sequelize.sync({ alter: true });

  // Initialize admin
  await admin.init(new SequelizeAdapter(sequelize));

  // Configure Document model with file field
  admin.register('Document', Document, {
    fields: {
      file: {
        widget: 'file',
        storage: 's3',
        maxSize: 50 * 1024 * 1024,  // 50MB
        accept: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        ],
        label: 'Document File'
      }
    },
    listDisplay: ['id', 'title', 'file', 'fileSize']
  });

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
    console.log('Using Amazon S3 for file storage');
  });
}

start().catch(console.error);
