/**
 * Configuration System Example
 * Demonstrates model configuration for customizing admin panel behavior
 */

const { AdminCore, SequelizeAdapter } = require('../src');
const { Sequelize, DataTypes } = require('sequelize');

// Setup database
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: ':memory:',
  logging: false
});

// Define models
const User = sequelize.define('User', {
  name: DataTypes.STRING,
  email: DataTypes.STRING,
  password: DataTypes.STRING,
  role: DataTypes.STRING,
  status: DataTypes.STRING,
  bio: DataTypes.TEXT,
  avatar: DataTypes.STRING
});

const Product = sequelize.define('Product', {
  name: DataTypes.STRING,
  sku: DataTypes.STRING,
  description: DataTypes.TEXT,
  price: DataTypes.FLOAT,
  stock: DataTypes.INTEGER,
  category: DataTypes.STRING,
  status: DataTypes.STRING,
  featured: DataTypes.BOOLEAN,
  internalNotes: DataTypes.TEXT
});

async function main() {
  await sequelize.sync();

  // Initialize admin
  const admin = new AdminCore();
  const adapter = new SequelizeAdapter(sequelize);
  admin.init(adapter);

  console.log('=== Configuration System Examples ===\n');

  // Get config manager
  const configManager = admin.get('configManager');

  // Example 1: Basic List Configuration
  console.log('Example 1: Basic List Configuration');
  const userMetadata = admin.getModelMetadata('User');
  configManager.setConfig('User', {
    listDisplay: ['id', 'name', 'email', 'role', 'status'],
    pageSize: 50
  }, userMetadata);

  const userConfig = admin.getModelConfig('User');
  console.log('  List Display:', userConfig.listDisplay);
  console.log('  Page Size:', userConfig.pageSize);
  console.log('  ✓ User model configured\n');

  // Example 2: Search Configuration
  console.log('Example 2: Search Configuration');
  const productMetadata = admin.getModelMetadata('Product');
  configManager.setConfig('Product', {
    searchFields: ['name', 'description', 'sku'],
    searchableRelations: ['category']
  }, productMetadata);

  const productConfig = admin.getModelConfig('Product');
  console.log('  Search Fields:', productConfig.searchFields);
  console.log('  Searchable Relations:', productConfig.searchableRelations);
  console.log('  ✓ Product search configured\n');

  // Example 3: Filter Configuration
  console.log('Example 3: Filter Configuration');
  configManager.updateConfig('Product', {
    filterFields: ['category', 'status', 'featured']
  }, productMetadata);

  const filterConfig = configManager.getFilterConfig('Product');
  console.log('  Filter Fields:', filterConfig.filterFields);
  console.log('  ✓ Product filters configured\n');

  // Example 4: Sort Configuration
  console.log('Example 4: Sort Configuration');
  configManager.updateConfig('Product', {
    sortableFields: ['name', 'price', 'createdAt'],
    defaultSort: '-createdAt'
  });

  const sortConfig = configManager.getSortConfig('Product');
  console.log('  Sortable Fields:', sortConfig.sortableFields);
  console.log('  Default Sort:', sortConfig.defaultSort);
  console.log('  ✓ Product sorting configured\n');

  // Example 5: Field Visibility
  console.log('Example 5: Field Visibility');
  configManager.updateConfig('Product', {
    readonlyFields: ['id', 'sku', 'createdAt', 'updatedAt'],
    hiddenFields: ['internalNotes']
  });

  const visibility = configManager.getFieldVisibility('Product');
  console.log('  Readonly Fields:', visibility.readonlyFields);
  console.log('  Hidden Fields:', visibility.hiddenFields);
  
  console.log('  Is "sku" readonly?', configManager.isFieldReadonly('Product', 'sku'));
  console.log('  Is "internalNotes" hidden?', configManager.isFieldHidden('Product', 'internalNotes'));
  console.log('  ✓ Field visibility configured\n');

  // Example 6: Custom Labels
  console.log('Example 6: Custom Labels');
  configManager.updateConfig('Product', {
    labels: {
      singular: 'Product',
      plural: 'Products',
      fields: {
        sku: 'SKU Code',
        price: 'Price (USD)',
        stock: 'Stock Level',
        internalNotes: 'Internal Notes (Hidden)'
      }
    }
  });

  const labels = configManager.getLabels('Product');
  console.log('  Model Label (singular):', configManager.getModelLabel('Product'));
  console.log('  Model Label (plural):', configManager.getModelLabel('Product', true));
  console.log('  Field Label (sku):', configManager.getFieldLabel('Product', 'sku'));
  console.log('  Field Label (price):', configManager.getFieldLabel('Product', 'price'));
  console.log('  ✓ Custom labels configured\n');

  // Example 7: Complete Configuration
  console.log('Example 7: Complete E-commerce Product Configuration');
  const EcomProduct = sequelize.define('EcomProduct', {
    name: DataTypes.STRING,
    sku: DataTypes.STRING,
    description: DataTypes.TEXT,
    price: DataTypes.FLOAT,
    stock: DataTypes.INTEGER,
    category: DataTypes.STRING,
    status: DataTypes.STRING,
    featured: DataTypes.BOOLEAN
  });

  admin.register('EcomProduct', EcomProduct, {
    // List view
    listDisplay: ['id', 'name', 'sku', 'price', 'stock', 'status'],
    defaultSort: '-createdAt',
    pageSize: 25,
    
    // Search
    searchFields: ['name', 'description', 'sku'],
    searchableRelations: ['category'],
    
    // Filters
    filterFields: ['category', 'status', 'featured'],
    
    // Sorting
    sortableFields: ['name', 'price', 'stock', 'createdAt'],
    
    // Field visibility
    readonlyFields: ['id', 'sku', 'createdAt', 'updatedAt'],
    hiddenFields: [],
    
    // Labels
    labels: {
      singular: 'Product',
      plural: 'Products',
      fields: {
        sku: 'SKU Code',
        price: 'Price (USD)',
        stock: 'Stock Level'
      }
    }
  });

  const ecomConfig = admin.getModelConfig('EcomProduct');
  console.log('  Complete Configuration:');
  console.log('    - List Display:', ecomConfig.listDisplay.length, 'fields');
  console.log('    - Search Fields:', ecomConfig.searchFields.length, 'fields');
  console.log('    - Filter Fields:', ecomConfig.filterFields.length, 'fields');
  console.log('    - Sortable Fields:', ecomConfig.sortableFields.length, 'fields');
  console.log('    - Readonly Fields:', ecomConfig.readonlyFields.length, 'fields');
  console.log('    - Page Size:', ecomConfig.pageSize);
  console.log('  ✓ Complete configuration applied\n');

  // Example 8: Configuration Helpers
  console.log('Example 8: Configuration Helper Methods');
  console.log('  Is "name" searchable?', configManager.isFieldSearchable('EcomProduct', 'name'));
  console.log('  Is "category" filterable?', configManager.isFieldFilterable('EcomProduct', 'category'));
  console.log('  Is "price" sortable?', configManager.isFieldSortable('EcomProduct', 'price'));
  console.log('  Is "id" readonly?', configManager.isFieldReadonly('EcomProduct', 'id'));
  console.log('  ✓ Helper methods working\n');

  // Example 9: Export/Import Configuration
  console.log('Example 9: Export/Import Configuration');
  const exportedConfig = configManager.exportConfig('EcomProduct');
  console.log('  Exported config length:', exportedConfig.length, 'characters');
  
  // Import to a new model
  const ImportedProduct = sequelize.define('ImportedProduct', {
    name: DataTypes.STRING,
    price: DataTypes.FLOAT
  });
  
  admin.register('ImportedProduct', ImportedProduct, {});
  configManager.importConfig('ImportedProduct', exportedConfig);
  
  const importedConfig = admin.getModelConfig('ImportedProduct');
  console.log('  Imported list display:', importedConfig.listDisplay);
  console.log('  ✓ Configuration exported and imported\n');

  // Example 10: Configuration Validation
  console.log('Example 10: Configuration Validation');
  try {
    const productMeta = admin.getModelMetadata('Product');
    configManager.setConfig('Product', {
      listDisplay: ['id', 'name', 'nonExistentField']
    }, productMeta);
  } catch (error) {
    console.log('  ✗ Validation caught invalid field:', error.message);
  }

  try {
    configManager.setConfig('TestModel', {
      pageSize: 200 // Exceeds maximum
    });
  } catch (error) {
    console.log('  ✗ Validation caught invalid pageSize:', error.message);
  }
  console.log('  ✓ Configuration validation working\n');

  // Example 11: Get All Configurations
  console.log('Example 11: Get All Configurations');
  const allConfigs = configManager.getAll();
  console.log('  Total configured models:', Object.keys(allConfigs).length);
  console.log('  Configured models:', Object.keys(allConfigs).join(', '));
  console.log('  ✓ Retrieved all configurations\n');

  // Example 12: Configuration Merging
  console.log('Example 12: Configuration Merging with Defaults');
  const MergedProduct = sequelize.define('MergedProduct', {
    name: DataTypes.STRING,
    price: DataTypes.FLOAT
  });

  admin.register('MergedProduct', MergedProduct, {
    listDisplay: ['id', 'name']
    // All other fields will use defaults
  });

  const mergedConfig = admin.getModelConfig('MergedProduct');
  console.log('  User-provided: listDisplay =', mergedConfig.listDisplay);
  console.log('  Default: pageSize =', mergedConfig.pageSize);
  console.log('  Default: searchFields =', mergedConfig.searchFields);
  console.log('  Default: filterFields =', mergedConfig.filterFields);
  console.log('  ✓ Configuration merged with defaults\n');

  console.log('=== All Examples Complete ===');
}

main().catch(console.error);
