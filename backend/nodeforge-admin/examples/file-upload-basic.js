/**
 * Basic File Upload Example
 * Demonstrates simple file upload configuration with local storage
 */

const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');
const { AdminCore, SequelizeAdapter } = require('@nickelfox/nodeforge-admin');

// Initialize Express
const app = express();
app.use(express.json());

// Initialize Sequelize
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: './database.db',
  logging: false
});

// Define User model with avatar field
const User = sequelize.define('User', {
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  avatar: {
    type: DataTypes.STRING,
    allowNull: true
  },
  avatarKey: {
    type: DataTypes.STRING,
    allowNull: true
  }
});

// Initialize Admin with file upload configuration
const admin = new AdminCore({
  basePath: '/admin',
  upload: {
    defaultStorage: 'local',
    local: {
      uploadDir: './uploads',
      baseUrl: '/uploads'
    }
  }
});

async function start() {
  // Sync database
  await sequelize.sync({ alter: true });

  // Initialize admin
  await admin.init(new SequelizeAdapter(sequelize));

  // Configure User model with file field
  admin.register('User', User, {
    fields: {
      avatar: {
        widget: 'file',
        storage: 'local',
        maxSize: 5 * 1024 * 1024,  // 5MB
        accept: ['image/*'],
        label: 'Profile Picture'
      }
    },
    listDisplay: ['id', 'name', 'email', 'avatar']
  });

  // Serve static files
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
    console.log(`Uploads: http://localhost:${PORT}/uploads`);
  });
}

start().catch(console.error);
