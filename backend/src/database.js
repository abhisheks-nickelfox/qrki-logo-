/**
 * Database Configuration - Sequelize
 * Supports multiple database types for existing databases
 */

require('dotenv').config();
const { Sequelize } = require('sequelize');

// Database configuration based on dialect
function createDatabaseConfig() {
  const dialect = process.env.DB_DIALECT || 'sqlite';
  
  const baseConfig = {
    dialect,
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: parseInt(process.env.DB_POOL_MAX) || 5,
      min: parseInt(process.env.DB_POOL_MIN) || 0,
      acquire: parseInt(process.env.DB_POOL_ACQUIRE) || 30000,
      idle: parseInt(process.env.DB_POOL_IDLE) || 10000
    }
  };

  switch (dialect) {
    case 'sqlite':
      return {
        ...baseConfig,
        storage: process.env.DB_STORAGE || './database.db'
      };
      
    case 'postgres':
    case 'postgresql':
      return {
        ...baseConfig,
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT) || 5432,
        database: process.env.DB_NAME || 'nodeforge_admin',
        username: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || '',
        dialectOptions: {
          ssl: process.env.DB_SSL === 'true' ? {
            require: true,
            rejectUnauthorized: false
          } : false
        }
      };
      
    case 'mysql':
    case 'mariadb':
      return {
        ...baseConfig,
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT) || 3306,
        database: process.env.DB_NAME || 'nodeforge_admin',
        username: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        dialectOptions: {
          charset: 'utf8mb4',
          collate: 'utf8mb4_unicode_ci'
        }
      };
      
    case 'mssql':
      return {
        ...baseConfig,
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT) || 1433,
        database: process.env.DB_NAME || 'nodeforge_admin',
        username: process.env.DB_USER || 'sa',
        password: process.env.DB_PASSWORD || '',
        dialectOptions: {
          options: {
            encrypt: process.env.DB_ENCRYPT === 'true',
            trustServerCertificate: process.env.DB_TRUST_CERT === 'true'
          }
        }
      };
      
    default:
      throw new Error(`Unsupported database dialect: ${dialect}`);
  }
}

const config = createDatabaseConfig();
const sequelize = new Sequelize(config);

module.exports = sequelize;

// Test database connection
async function testConnection() {
  try {
    await sequelize.authenticate();
    console.log('✓ Database connection established successfully');
    return true;
  } catch (error) {
    console.error('✗ Unable to connect to database:', error.message);
    return false;
  }
}

// Export both sequelize instance and test function
module.exports = sequelize;
module.exports.testConnection = testConnection;