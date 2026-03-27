/**
 * Configuration System Tests
 * Tests for ModelConfigManager, ConfigValidator, and ConfigMerger
 */

const { AdminCore, SequelizeAdapter, ModelConfigManager } = require('../src');
const { ConfigValidator, ConfigMerger } = require('../src/config');
const { Sequelize, DataTypes } = require('sequelize');

describe('NodeForge Admin - Configuration System', () => {
  let sequelize;
  let admin;
  let User;
  let Product;

  beforeAll(async () => {
    // Setup in-memory database
    sequelize = new Sequelize({
      dialect: 'sqlite',
      storage: ':memory:',
      logging: false
    });

    // Define test models
    User = sequelize.define('User', {
      name: DataTypes.STRING,
      email: DataTypes.STRING,
      password: DataTypes.STRING,
      role: DataTypes.STRING,
      status: DataTypes.STRING
    });

    Product = sequelize.define('Product', {
      name: DataTypes.STRING,
      sku: DataTypes.STRING,
      price: DataTypes.FLOAT,
      stock: DataTypes.INTEGER,
      category: DataTypes.STRING,
      status: DataTypes.STRING
    });

    await sequelize.sync();

    // Initialize admin
    admin = new AdminCore();
    const adapter = new SequelizeAdapter(sequelize);
    admin.init(adapter);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('ConfigValidator', () => {
    let validator;

    beforeEach(() => {
      validator = new ConfigValidator();
    });

    test('should validate valid configuration', () => {
      const config = {
        listDisplay: ['id', 'name', 'email'],
        searchFields: ['name', 'email'],
        pageSize: 25
      };

      const result = validator.validate(config, 'User');
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should reject invalid configuration type', () => {
      const result = validator.validate('not an object', 'User');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Configuration must be an object');
    });

    test('should reject unknown configuration key', () => {
      const config = {
        unknownKey: 'value'
      };

      const result = validator.validate(config, 'User');
      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('Unknown configuration key');
    });

    test('should reject invalid type for listDisplay', () => {
      const config = {
        listDisplay: 'not an array'
      };

      const result = validator.validate(config, 'User');
      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('listDisplay must be an array');
    });

    test('should reject invalid array items', () => {
      const config = {
        listDisplay: ['name', 123, 'email']
      };

      const result = validator.validate(config, 'User');
      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('must be a string');
    });

    test('should reject pageSize below minimum', () => {
      const config = {
        pageSize: 0
      };

      const result = validator.validate(config, 'User');
      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('must be at least 1');
    });

    test('should reject pageSize above maximum', () => {
      const config = {
        pageSize: 200
      };

      const result = validator.validate(config, 'User');
      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('must be at most 100');
    });

    test('should validate nested labels object', () => {
      const config = {
        labels: {
          singular: 'User',
          plural: 'Users',
          fields: {
            email: 'Email Address'
          }
        }
      };

      const result = validator.validate(config, 'User');
      expect(result.valid).toBe(true);
    });

    test('should throw on validateOrThrow with invalid config', () => {
      const config = {
        pageSize: 'invalid'
      };

      expect(() => {
        validator.validateOrThrow(config, 'User');
      }).toThrow('Invalid configuration');
    });

    test('should validate field names against metadata', () => {
      const config = {
        listDisplay: ['id', 'name', 'invalidField']
      };

      const metadata = {
        fields: [
          { name: 'id' },
          { name: 'name' },
          { name: 'email' }
        ]
      };

      const errors = validator.validateFieldNames(config, metadata);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('Unknown field "invalidField"');
    });
  });

  describe('ConfigMerger', () => {
    let merger;

    beforeEach(() => {
      merger = new ConfigMerger();
    });

    test('should merge with defaults', () => {
      const userConfig = {
        listDisplay: ['id', 'name']
      };

      const merged = merger.merge(userConfig);
      expect(merged.listDisplay).toEqual(['id', 'name']);
      expect(merged.pageSize).toBe(25); // Default value
      expect(merged.searchFields).toEqual([]); // Default value
    });

    test('should deep merge nested objects', () => {
      const userConfig = {
        labels: {
          singular: 'User'
        }
      };

      const merged = merger.merge(userConfig);
      expect(merged.labels.singular).toBe('User');
      expect(merged.labels.plural).toBeNull(); // Default value
      expect(merged.labels.fields).toEqual({}); // Default value
    });

    test('should replace arrays instead of merging', () => {
      const userConfig = {
        listDisplay: ['id', 'name']
      };

      const merged = merger.merge(userConfig);
      expect(merged.listDisplay).toEqual(['id', 'name']);
      expect(merged.listDisplay).not.toContain('email');
    });

    test('should skip null and undefined values', () => {
      const userConfig = {
        listDisplay: null,
        searchFields: undefined,
        pageSize: 50
      };

      const merged = merger.merge(userConfig);
      expect(merged.listDisplay).toEqual([]); // Default
      expect(merged.searchFields).toEqual([]); // Default
      expect(merged.pageSize).toBe(50); // User value
    });

    test('should merge multiple configs', () => {
      const config1 = { listDisplay: ['id'] };
      const config2 = { searchFields: ['name'] };
      const config3 = { pageSize: 50 };

      const merged = merger.mergeMultiple(config1, config2, config3);
      expect(merged.listDisplay).toEqual(['id']);
      expect(merged.searchFields).toEqual(['name']);
      expect(merged.pageSize).toBe(50);
    });

    test('should calculate diff from defaults', () => {
      const config = {
        listDisplay: ['id', 'name'],
        searchFields: [],
        pageSize: 25
      };

      const merged = merger.merge(config);
      const diff = merger.diff(merged);
      
      expect(diff.listDisplay).toEqual(['id', 'name']);
      expect(diff.searchFields).toBeUndefined(); // Same as default
      expect(diff.pageSize).toBeUndefined(); // Same as default
    });
  });

  describe('ModelConfigManager', () => {
    let configManager;

    beforeEach(() => {
      configManager = new ModelConfigManager();
    });

    test('should set and get configuration', () => {
      const config = {
        listDisplay: ['id', 'name', 'email'],
        searchFields: ['name', 'email']
      };

      configManager.setConfig('User', config);
      const retrieved = configManager.getConfig('User');

      expect(retrieved.listDisplay).toEqual(['id', 'name', 'email']);
      expect(retrieved.searchFields).toEqual(['name', 'email']);
    });

    test('should return default config for unregistered model', () => {
      const config = configManager.getConfig('UnknownModel');
      expect(config.pageSize).toBe(25);
      expect(config.listDisplay).toEqual([]);
    });

    test('should check if model has configuration', () => {
      configManager.setConfig('User', { listDisplay: ['id'] });
      
      expect(configManager.hasConfig('User')).toBe(true);
      expect(configManager.hasConfig('UnknownModel')).toBe(false);
    });

    test('should update existing configuration', () => {
      configManager.setConfig('User', { listDisplay: ['id'] });
      configManager.updateConfig('User', { searchFields: ['name'] });

      const config = configManager.getConfig('User');
      expect(config.listDisplay).toEqual(['id']);
      expect(config.searchFields).toEqual(['name']);
    });

    test('should delete configuration', () => {
      configManager.setConfig('User', { listDisplay: ['id'] });
      configManager.deleteConfig('User');

      expect(configManager.hasConfig('User')).toBe(false);
    });

    test('should clear all configurations', () => {
      configManager.setConfig('User', { listDisplay: ['id'] });
      configManager.setConfig('Product', { listDisplay: ['name'] });
      configManager.clearAll();

      expect(configManager.hasConfig('User')).toBe(false);
      expect(configManager.hasConfig('Product')).toBe(false);
    });

    test('should get all configurations', () => {
      configManager.setConfig('User', { listDisplay: ['id'] });
      configManager.setConfig('Product', { listDisplay: ['name'] });

      const all = configManager.getAll();
      expect(all).toHaveProperty('User');
      expect(all).toHaveProperty('Product');
    });

    test('should get list configuration', () => {
      configManager.setConfig('User', {
        listDisplay: ['id', 'name'],
        defaultSort: '-createdAt',
        pageSize: 50
      });

      const listConfig = configManager.getListConfig('User');
      expect(listConfig.listDisplay).toEqual(['id', 'name']);
      expect(listConfig.defaultSort).toBe('-createdAt');
      expect(listConfig.pageSize).toBe(50);
    });

    test('should get search configuration', () => {
      configManager.setConfig('User', {
        searchFields: ['name', 'email'],
        searchableRelations: ['posts']
      });

      const searchConfig = configManager.getSearchConfig('User');
      expect(searchConfig.searchFields).toEqual(['name', 'email']);
      expect(searchConfig.searchableRelations).toEqual(['posts']);
    });

    test('should check if field is readonly', () => {
      configManager.setConfig('User', {
        readonlyFields: ['id', 'createdAt']
      });

      expect(configManager.isFieldReadonly('User', 'id')).toBe(true);
      expect(configManager.isFieldReadonly('User', 'name')).toBe(false);
    });

    test('should check if field is hidden', () => {
      configManager.setConfig('User', {
        hiddenFields: ['password']
      });

      expect(configManager.isFieldHidden('User', 'password')).toBe(true);
      expect(configManager.isFieldHidden('User', 'name')).toBe(false);
    });

    test('should check if field is searchable', () => {
      configManager.setConfig('User', {
        searchFields: ['name', 'email']
      });

      expect(configManager.isFieldSearchable('User', 'name')).toBe(true);
      expect(configManager.isFieldSearchable('User', 'password')).toBe(false);
    });

    test('should get field label', () => {
      configManager.setConfig('User', {
        labels: {
          fields: {
            email: 'Email Address',
            name: 'Full Name'
          }
        }
      });

      expect(configManager.getFieldLabel('User', 'email')).toBe('Email Address');
      expect(configManager.getFieldLabel('User', 'name')).toBe('Full Name');
      expect(configManager.getFieldLabel('User', 'password')).toBe('password');
    });

    test('should get model label', () => {
      configManager.setConfig('User', {
        labels: {
          singular: 'User',
          plural: 'Users'
        }
      });

      expect(configManager.getModelLabel('User')).toBe('User');
      expect(configManager.getModelLabel('User', true)).toBe('Users');
    });

    test('should export configuration as JSON', () => {
      configManager.setConfig('User', {
        listDisplay: ['id', 'name']
      });

      const json = configManager.exportConfig('User');
      expect(typeof json).toBe('string');
      
      const parsed = JSON.parse(json);
      expect(parsed.listDisplay).toEqual(['id', 'name']);
    });

    test('should import configuration from JSON', () => {
      const json = JSON.stringify({
        listDisplay: ['id', 'name'],
        searchFields: ['name']
      });

      configManager.importConfig('User', json);
      const config = configManager.getConfig('User');

      expect(config.listDisplay).toEqual(['id', 'name']);
      expect(config.searchFields).toEqual(['name']);
    });

    test('should throw on invalid JSON import', () => {
      expect(() => {
        configManager.importConfig('User', 'invalid json');
      }).toThrow('Failed to import configuration');
    });
  });

  describe('Integration with AdminCore', () => {
    test('should register model with configuration', () => {
      const configManager = admin.get('configManager');
      const modelRegistry = admin.get('modelRegistry');
      configManager.clearAll(); // Clear previous configs
      
      // Create a new model for testing
      const TestUser = sequelize.define('TestUser', {
        name: DataTypes.STRING,
        email: DataTypes.STRING
      });
      
      admin.register('TestUser', TestUser, {
        listDisplay: ['id', 'name', 'email'],
        searchFields: ['name', 'email'],
        filterFields: ['role', 'status'],
        pageSize: 50
      });

      const config = admin.getModelConfig('TestUser');
      expect(config.listDisplay).toEqual(['id', 'name', 'email']);
      expect(config.searchFields).toEqual(['name', 'email']);
      expect(config.pageSize).toBe(50);
    });

    test('should validate field names on registration', () => {
      const metadata = admin.getModelMetadata('Product');
      const configManager = admin.get('configManager');
      
      expect(() => {
        configManager.setConfig('Product', {
          listDisplay: ['id', 'name', 'invalidField']
        }, metadata);
      }).toThrow('Invalid field names');
    });

    test('should access config manager from admin', () => {
      const configManager = admin.get('configManager');
      expect(configManager).toBeInstanceOf(ModelConfigManager);
    });

    test('should merge configuration with defaults', () => {
      const configManager = admin.get('configManager');
      configManager.clearAll();
      
      // Create a new model for testing
      const TestProduct = sequelize.define('TestProduct', {
        name: DataTypes.STRING,
        price: DataTypes.FLOAT
      });
      
      admin.register('TestProduct', TestProduct, {
        listDisplay: ['id', 'name']
        // Other fields should use defaults
      });

      const config = admin.getModelConfig('TestProduct');
      expect(config.listDisplay).toEqual(['id', 'name']);
      expect(config.pageSize).toBe(25); // Default
      expect(config.searchFields).toEqual([]); // Default
    });
  });

  describe('Configuration Helpers', () => {
    let configManager;

    beforeEach(() => {
      configManager = new ModelConfigManager();
      configManager.setConfig('Product', {
        listDisplay: ['id', 'name', 'price'],
        searchFields: ['name', 'sku'],
        filterFields: ['category', 'status'],
        sortableFields: ['name', 'price', 'createdAt'],
        defaultSort: '-createdAt',
        readonlyFields: ['id', 'createdAt'],
        hiddenFields: ['internalNotes'],
        pageSize: 50,
        labels: {
          singular: 'Product',
          plural: 'Products',
          fields: {
            sku: 'SKU Code',
            price: 'Price (USD)'
          }
        }
      });
    });

    test('should get filter configuration', () => {
      const filterConfig = configManager.getFilterConfig('Product');
      expect(filterConfig.filterFields).toEqual(['category', 'status']);
    });

    test('should get sort configuration', () => {
      const sortConfig = configManager.getSortConfig('Product');
      expect(sortConfig.sortableFields).toEqual(['name', 'price', 'createdAt']);
      expect(sortConfig.defaultSort).toBe('-createdAt');
    });

    test('should get field visibility', () => {
      const visibility = configManager.getFieldVisibility('Product');
      expect(visibility.readonlyFields).toEqual(['id', 'createdAt']);
      expect(visibility.hiddenFields).toEqual(['internalNotes']);
    });

    test('should check if field is filterable', () => {
      expect(configManager.isFieldFilterable('Product', 'category')).toBe(true);
      expect(configManager.isFieldFilterable('Product', 'name')).toBe(false);
    });

    test('should check if field is sortable', () => {
      expect(configManager.isFieldSortable('Product', 'price')).toBe(true);
      expect(configManager.isFieldSortable('Product', 'sku')).toBe(false);
    });

    test('should get labels', () => {
      const labels = configManager.getLabels('Product');
      expect(labels.singular).toBe('Product');
      expect(labels.plural).toBe('Products');
      expect(labels.fields.sku).toBe('SKU Code');
    });
  });

  describe('Immutability & Caching', () => {
    let configManager;

    beforeEach(() => {
      configManager = new ModelConfigManager();
    });

    test('should return frozen (immutable) configuration', () => {
      configManager.setConfig('Product', {
        listDisplay: ['id', 'name']
      });

      const config = configManager.getConfig('Product');
      
      // Object should be frozen
      expect(Object.isFrozen(config)).toBe(true);
      
      // Attempting to modify should fail silently (or throw in strict mode)
      expect(() => {
        config.listDisplay = ['id'];
      }).not.toThrow(); // In non-strict mode, fails silently
      
      // Value should remain unchanged
      expect(config.listDisplay).toEqual(['id', 'name']);
    });

    test('should deep freeze nested objects', () => {
      configManager.setConfig('Product', {
        labels: {
          singular: 'Product',
          fields: {
            name: 'Product Name'
          }
        }
      });

      const config = configManager.getConfig('Product');
      
      // Nested objects should be frozen
      expect(Object.isFrozen(config.labels)).toBe(true);
      expect(Object.isFrozen(config.labels.fields)).toBe(true);
      
      // Attempting to modify nested objects should fail
      const originalValue = config.labels.singular;
      config.labels.singular = 'Modified';
      expect(config.labels.singular).toBe(originalValue);
    });

    test('should deep freeze arrays', () => {
      configManager.setConfig('Product', {
        listDisplay: ['id', 'name']
      });

      const config = configManager.getConfig('Product');
      
      // Arrays should be frozen
      expect(Object.isFrozen(config.listDisplay)).toBe(true);
      
      // Attempting to modify array should fail
      const originalLength = config.listDisplay.length;
      expect(() => {
        config.listDisplay.push('price');
      }).toThrow(); // Arrays throw when frozen
      
      expect(config.listDisplay.length).toBe(originalLength);
    });

    test('should cache merged configuration', () => {
      configManager.setConfig('Product', {
        listDisplay: ['id', 'name']
      });

      // Get config twice
      const config1 = configManager.getConfig('Product');
      const config2 = configManager.getConfig('Product');
      
      // Should return same frozen object (cached)
      expect(config1).toBe(config2);
    });

    test('should invalidate cache when config is updated', () => {
      configManager.setConfig('Product', {
        listDisplay: ['id', 'name']
      });

      const config1 = configManager.getConfig('Product');
      
      // Update config
      configManager.setConfig('Product', {
        listDisplay: ['id', 'name', 'price']
      });

      const config2 = configManager.getConfig('Product');
      
      // Should be different objects (cache invalidated)
      expect(config1).not.toBe(config2);
      expect(config1.listDisplay).toEqual(['id', 'name']);
      expect(config2.listDisplay).toEqual(['id', 'name', 'price']);
    });

    test('should invalidate cache when config is deleted', () => {
      configManager.setConfig('Product', {
        listDisplay: ['id', 'name']
      });

      configManager.getConfig('Product'); // Cache it
      
      // Delete config
      configManager.deleteConfig('Product');
      
      // Should return default config (new frozen object)
      const config = configManager.getConfig('Product');
      expect(config.listDisplay).toEqual([]); // Default value
    });

    test('should clear all caches when clearAll is called', () => {
      configManager.setConfig('Product', { listDisplay: ['id'] });
      configManager.setConfig('User', { listDisplay: ['name'] });

      // Cache both
      configManager.getConfig('Product');
      configManager.getConfig('User');
      
      // Clear all
      configManager.clearAll();
      
      // Should return default configs
      expect(configManager.getConfig('Product').listDisplay).toEqual([]);
      expect(configManager.getConfig('User').listDisplay).toEqual([]);
    });

    test('should prevent modification of returned config', () => {
      configManager.setConfig('Product', {
        listDisplay: ['id', 'name'],
        searchFields: ['name']
      });

      const config = configManager.getConfig('Product');
      
      // Try to modify
      const originalListDisplay = [...config.listDisplay];
      const originalSearchFields = [...config.searchFields];
      
      // These should fail silently or throw
      try {
        config.listDisplay = [];
        config.searchFields.push('description');
        config.newField = 'test';
      } catch (e) {
        // Expected in strict mode or for frozen arrays
      }
      
      // Values should remain unchanged
      expect(config.listDisplay).toEqual(originalListDisplay);
      expect(config.searchFields).toEqual(originalSearchFields);
      expect(config.newField).toBeUndefined();
    });
  });
});
