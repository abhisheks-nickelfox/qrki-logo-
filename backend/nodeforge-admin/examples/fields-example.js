/**
 * Field Customization Example
 * Demonstrates how to use the field customization system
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
const Product = sequelize.define('Product', {
  name: DataTypes.STRING,
  description: DataTypes.TEXT,
  price: DataTypes.FLOAT,
  category: DataTypes.STRING,
  tags: DataTypes.JSON,
  inStock: DataTypes.BOOLEAN,
  releaseDate: DataTypes.DATE,
  status: DataTypes.STRING
});

const Category = sequelize.define('Category', {
  name: DataTypes.STRING
});

// Initialize admin
const admin = new AdminCore();
const adapter = new SequelizeAdapter(sequelize);

async function main() {
  await sequelize.sync();
  
  // Initialize admin first
  admin.init(adapter);

  // Update configuration for Product (already auto-registered)
  const configManager = admin.get('configManager');
  configManager.setConfig('Product', {
    fields: {
      name: {
        widget: 'text',
        options: {
          maxLength: 100,
          placeholder: 'Enter product name',
          required: true
        },
        helpText: 'The name of the product (max 100 characters)'
      },
      
      description: {
        widget: 'textarea',
        options: {
          rows: 10,
          maxLength: 5000,
          placeholder: 'Enter product description'
        },
        helpText: 'Detailed description of the product'
      },
      
      inStock: {
        widget: 'checkbox',
        options: {
          label: 'Available in stock'
        }
      },
      
      releaseDate: {
        widget: 'date',
        options: {
          min: '2024-01-01',
          max: '2025-12-31'
        },
        helpText: 'Product release date'
      }
    }
  });

  // Example 1: Basic Field Customization
  console.log('\n=== Example 1: Basic Field Customization ===\n');

  // Get field customizer
  const fieldCustomizer = admin.get('fieldCustomizer');

  // Render a single field
  const nameField = fieldCustomizer.renderField('Product', 'name', 'Gaming Laptop');
  console.log('Rendered name field:', JSON.stringify(nameField, null, 2));

  // Example 2: Field Validation
  console.log('\n=== Example 2: Field Validation ===\n');

  // Validate a field
  const validationResult = fieldCustomizer.validateField('Product', 'name', 'ab');
  console.log('Validation result (too short):', validationResult);

  // Validate all fields
  const allFieldsValidation = fieldCustomizer.validateAllFields('Product', {
    name: '',
    description: 'A great product',
    price: 999.99
  });
  console.log('All fields validation:', allFieldsValidation);

  // Example 3: Field Normalization
  console.log('\n=== Example 3: Field Normalization ===\n');

  configManager.setConfig('User', {
    fields: {
      username: {
        widget: 'text',
        options: {
          trim: true,
          transform: 'lowercase'
        }
      },
      email: {
        widget: 'text',
        options: {
          trim: true,
          transform: 'lowercase'
        }
      },
      isActive: {
        widget: 'checkbox'
      }
    }
  });

  // Normalize fields
  const normalized = fieldCustomizer.normalizeAllFields('User', {
    username: '  JohnDoe  ',
    email: '  JOHN@EXAMPLE.COM  ',
    isActive: 'true'
  });
  console.log('Normalized data:', normalized);

  // Example 4: Select Widget with Choices
  console.log('\n=== Example 4: Select Widget with Choices ===\n');

  configManager.setConfig('Order', {
    fields: {
      status: {
        widget: 'select',
        options: {
          choices: [
            { value: 'pending', label: 'Pending' },
            { value: 'processing', label: 'Processing' },
            { value: 'shipped', label: 'Shipped' },
            { value: 'delivered', label: 'Delivered' }
          ],
          required: true
        }
      },
      priority: {
        widget: 'select',
        options: {
          choices: ['low', 'medium', 'high', 'urgent'],
          required: true
        }
      }
    }
  });

  const statusField = fieldCustomizer.renderField('Order', 'status', 'pending');
  console.log('Status field:', JSON.stringify(statusField, null, 2));

  // Example 5: Custom Widget Registration
  console.log('\n=== Example 5: Custom Widget Registration ===\n');

  const widgetRegistry = admin.get('widgetRegistry');

  // Register a custom email widget
  widgetRegistry.register('email', {
    render(fieldName, value, options = {}) {
      return {
        type: 'email',
        name: fieldName,
        value: value || '',
        placeholder: options.placeholder || 'Enter email',
        required: options.required || false
      };
    },

    validate(value, options = {}) {
      const errors = [];

      if (options.required && !value) {
        errors.push('Email is required');
      }

      if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        errors.push('Invalid email format');
      }

      return { valid: errors.length === 0, errors };
    },

    normalize(value) {
      return value ? value.trim().toLowerCase() : null;
    },

    optionsSchema: {
      placeholder: { type: 'string' },
      required: { type: 'boolean' }
    }
  });

  // Use custom widget
  configManager.setConfig('Contact', {
    fields: {
      email: {
        widget: 'email',
        options: {
          required: true,
          placeholder: 'your@email.com'
        }
      }
    }
  });

  const emailField = fieldCustomizer.renderField('Contact', 'email', 'test@example.com');
  console.log('Custom email field:', JSON.stringify(emailField, null, 2));

  // Validate email
  const emailValidation = fieldCustomizer.validateField('Contact', 'email', 'invalid-email');
  console.log('Email validation:', emailValidation);

  // Example 6: Render All Fields
  console.log('\n=== Example 6: Render All Fields ===\n');

  const metadata = {
    fields: [
      { name: 'id' },
      { name: 'name' },
      { name: 'description' },
      { name: 'price' },
      { name: 'inStock' },
      { name: 'releaseDate' }
    ]
  };

  const productData = {
    id: 1,
    name: 'Gaming Laptop',
    description: 'High-performance gaming laptop',
    price: 1299.99,
    inStock: true,
    releaseDate: new Date('2024-06-15')
  };

  const allFields = fieldCustomizer.renderAllFields('Product', productData, metadata);
  console.log(`\nRendered ${allFields.length} fields:`);
  allFields.forEach(field => {
    console.log(`- ${field.label} (${field.widget}): ${field.value}`);
  });

  // Example 7: Custom Field Labels
  console.log('\n=== Example 7: Custom Field Labels ===\n');

  configManager.setConfig('Invoice', {
    labels: {
      fields: {
        invoiceNumber: 'Invoice #',
        totalAmount: 'Total Amount (USD)',
        dueDate: 'Payment Due Date'
      }
    },
    fields: {
      invoiceNumber: { widget: 'text' },
      totalAmount: { widget: 'text' },
      dueDate: { widget: 'date' }
    }
  });

  const invoiceNumberField = fieldCustomizer.renderField('Invoice', 'invoiceNumber', 'INV-001');
  console.log('Invoice number field label:', invoiceNumberField.label);

  // Example 8: Readonly and Hidden Fields
  console.log('\n=== Example 8: Readonly and Hidden Fields ===\n');

  configManager.setConfig('Product', {
    readonlyFields: ['id', 'createdAt'],
    hiddenFields: ['internalNotes'],
    fields: {
      name: { widget: 'text' },
      description: { widget: 'textarea' }
    }
  });

  const productMetadata = {
    fields: [
      { name: 'id' },
      { name: 'name' },
      { name: 'description' },
      { name: 'internalNotes' }
    ]
  };

  const productFields = fieldCustomizer.renderAllFields('Product', {
    id: 1,
    name: 'Product',
    description: 'Description',
    internalNotes: 'Secret notes'
  }, productMetadata);

  console.log('Visible fields:', productFields.map(f => f.name));
  console.log('Readonly fields:', productFields.filter(f => f.readonly).map(f => f.name));

  console.log('\n=== All Examples Complete ===\n');
}

main().catch(console.error);
