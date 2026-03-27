/**
 * Test script to verify search functionality works with config-based search fields
 */

const { Sequelize, DataTypes } = require('sequelize');
const AdminCore = require('./src/core/AdminCore');
const SequelizeAdapter = require('./src/adapters/orm/SequelizeAdapter');

async function testSearchWithConfig() {
  // Create in-memory SQLite database
  const sequelize = new Sequelize('sqlite::memory:', { logging: false });

  // Define a test model
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false
    },
    age: {
      type: DataTypes.INTEGER
    }
  });

  // Sync database
  await sequelize.sync();

  // Create test data
  await User.create({ name: 'John Doe', email: 'john@example.com', age: 30 });
  await User.create({ name: 'Jane Smith', email: 'jane@example.com', age: 25 });

  // Initialize NodeForge Admin
  const admin = new AdminCore();
  const adapter = new SequelizeAdapter(sequelize);
  
  await admin.init(adapter);

  // Configure User model with search fields in CONFIG (not metadata)
  admin.configureModel('User', {
    searchFields: ['name', 'email']
  });

  // Debug: Check if config was set
  const userConfig = admin.getModelConfig('User');
  console.log('User model config:', JSON.stringify(userConfig, null, 2));

  console.log('=== Testing search with config-based search fields ===');

  // Test search functionality
  try {
    console.log('Executing search with params:', { search: 'john' });
    const result = await admin.execute('findAll', 'User', {
      params: { search: 'john' }
    });

    console.log('Search result:', JSON.stringify(result, null, 2));
    
    if (result.response && result.response.success && result.response.data.length > 0) {
      console.log('✅ Search functionality working with config-based search fields!');
      console.log(`Found ${result.response.data.length} result(s) for search term "john"`);
      
      // Verify the result contains "john"
      const foundJohn = result.response.data.some(record => 
        record.name.toLowerCase().includes('john') || 
        record.email.toLowerCase().includes('john')
      );
      
      if (foundJohn) {
        console.log('✅ Search results are correct - found records containing "john"');
      } else {
        console.log('❌ Search results are incorrect - no records contain "john"');
      }
    } else {
      console.log('❌ Search functionality not working - no results found');
      console.log('Result structure:', {
        hasResponse: !!result.response,
        success: result.response?.success,
        dataLength: result.response?.data?.length
      });
    }
  } catch (error) {
    console.error('❌ Search functionality failed:', error.message);
  }

  // Test auto-detection when no config
  console.log('\n=== Testing auto-detection when no search fields configured ===');
  
  // Clear search fields config
  admin.configureModel('User', {
    searchFields: []
  });

  try {
    const result = await admin.execute('findAll', 'User', {
      params: { search: 'jane' }
    });

    console.log('Auto-detection result:', JSON.stringify(result, null, 2));
    
    if (result.response && result.response.success && result.response.data.length > 0) {
      console.log('✅ Auto-detection working!');
      console.log(`Found ${result.response.data.length} result(s) for search term "jane"`);
      
      // Verify the result contains "jane"
      const foundJane = result.response.data.some(record => 
        record.name.toLowerCase().includes('jane') || 
        record.email.toLowerCase().includes('jane')
      );
      
      if (foundJane) {
        console.log('✅ Auto-detection results are correct - found records containing "jane"');
      } else {
        console.log('❌ Auto-detection results are incorrect - no records contain "jane"');
      }
    } else {
      console.log('❌ Auto-detection not working - no results found');
      console.log('Result structure:', {
        hasResponse: !!result.response,
        success: result.response?.success,
        dataLength: result.response?.data?.length
      });
    }
  } catch (error) {
    console.error('❌ Auto-detection failed:', error.message);
  }

  await sequelize.close();
}

testSearchWithConfig().catch(console.error);