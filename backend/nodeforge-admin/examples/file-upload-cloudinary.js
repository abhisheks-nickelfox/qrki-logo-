/**
 * Cloudinary File Upload Example
 * Demonstrates file upload with Cloudinary storage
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

// Define Product model with image field
const Product = sequelize.define('Product', {
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  image: {
    type: DataTypes.STRING,
    allowNull: true
  },
  imageKey: {
    type: DataTypes.STRING,
    allowNull: true
  }
});

// Initialize Admin with Cloudinary configuration
const admin = new AdminCore({
  basePath: '/admin',
  upload: {
    defaultStorage: 'cloudinary',
    cloudinary: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
      apiSecret: process.env.CLOUDINARY_API_SECRET,
      folder: 'products'  // Optional: organize uploads in folders
    }
  }
});

async function start() {
  // Sync database
  await sequelize.sync({ alter: true });

  // Initialize admin
  await admin.init(new SequelizeAdapter(sequelize));

  // Configure Product model with file field
  admin.register('Product', Product, {
    fields: {
      image: {
        widget: 'file',
        storage: 'cloudinary',
        maxSize: 10 * 1024 * 1024,  // 10MB
        accept: ['image/jpeg', 'image/png', 'image/webp'],
        label: 'Product Image'
      }
    },
    listDisplay: ['id', 'name', 'price', 'image']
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
    console.log('Using Cloudinary for image storage');
  });
}

start().catch(console.error);
