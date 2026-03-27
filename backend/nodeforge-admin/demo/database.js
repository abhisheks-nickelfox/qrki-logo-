/**
 * Database configuration for demo application
 */

const { Sequelize } = require('sequelize');

// Initialize Sequelize with SQLite
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: './demo.db',
  logging: false
});

module.exports = sequelize;
