/**
 * Hook System Example
 * Demonstrates lifecycle hooks for custom business logic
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
  role: {
    type: DataTypes.STRING,
    defaultValue: 'VIEWER'
  },
  status: {
    type: DataTypes.STRING,
    defaultValue: 'active'
  }
});

const Product = sequelize.define('Product', {
  name: DataTypes.STRING,
  sku: DataTypes.STRING,
  price: DataTypes.FLOAT,
  stock: DataTypes.INTEGER,
  status: DataTypes.STRING
});

async function main() {
  await sequelize.sync();

  // Initialize admin
  const admin = new AdminCore();
  const adapter = new SequelizeAdapter(sequelize);
  admin.init(adapter);

  console.log('=== Hook System Examples ===\n');

  // Get hook manager for manual hook registration
  const hookManager = admin.get('hookManager');

  // Example 1: Password hashing with beforeCreate
  console.log('Example 1: Password Hashing');
  hookManager.register('User', {
    beforeCreate: async (ctx) => {
      console.log('  → beforeCreate: Hashing password...');
      // In real app, use bcrypt
      const hashedPassword = `hashed_${ctx.data.password}`;
      return {
        ...ctx.data,
        password: hashedPassword
      };
    },
    afterCreate: async (ctx) => {
      console.log(`  → afterCreate: User created with ID ${ctx.result.id}`);
      console.log(`  → Password was hashed: ${ctx.result.password}`);
    }
  });

  const user1 = await admin.execute('create', 'User', {
    data: {
      name: 'John Doe',
      email: 'john@example.com',
      password: 'secret123'
    }
  });
  console.log(`  ✓ Created user: ${user1.response.data.name}\n`);

  // Example 2: Auto-generate SKU with beforeCreate
  console.log('Example 2: Auto-generate SKU');
  hookManager.register('Product', {
    beforeCreate: async (ctx) => {
      console.log('  → beforeCreate: Generating SKU...');
      const sku = `SKU-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
      return {
        ...ctx.data,
        sku,
        status: 'active'
      };
    },
    afterCreate: async (ctx) => {
      console.log(`  → afterCreate: Product created with SKU ${ctx.result.sku}`);
    }
  });

  const product1 = await admin.execute('create', 'Product', {
    data: {
      name: 'Laptop',
      price: 999.99,
      stock: 10
    }
  });
  console.log(`  ✓ Created product: ${product1.response.data.name} (${product1.response.data.sku})\n`);

  // Example 3: Auto-update status based on stock
  console.log('Example 3: Auto-update Status Based on Stock');
  hookManager.clearHooks('Product');
  hookManager.register('Product', {
    beforeUpdate: async (ctx) => {
      if (ctx.data.stock !== undefined) {
        console.log(`  → beforeUpdate: Stock changed to ${ctx.data.stock}`);
        const newStatus = ctx.data.stock > 0 ? 'in_stock' : 'out_of_stock';
        console.log(`  → Setting status to: ${newStatus}`);
        return {
          ...ctx.data,
          status: newStatus
        };
      }
    },
    afterUpdate: async (ctx) => {
      console.log(`  → afterUpdate: Product status is now ${ctx.result.status}`);
    }
  });

  const updated = await admin.execute('update', 'Product', {
    params: { id: product1.response.data.id },
    data: { stock: 0 }
  });
  console.log(`  ✓ Updated product status: ${updated.response.data.status}\n`);

  // Example 4: Validation with beforeUpdate
  console.log('Example 4: Validation with Hooks');
  hookManager.clearHooks('User');
  hookManager.register('User', {
    beforeUpdate: async (ctx) => {
      console.log('  → beforeUpdate: Validating role change...');
      if (ctx.data.role === 'ADMIN') {
        // Check if user making the change is authorized
        if (!ctx.user || ctx.user.role !== 'SUPER_ADMIN') {
          throw new Error('Only super admins can create admin users');
        }
      }
    }
  });

  try {
    await admin.execute('update', 'User', {
      params: { id: user1.response.data.id },
      data: { role: 'ADMIN' },
      user: { id: 1, role: 'EDITOR' } // Not a super admin
    });
  } catch (error) {
    console.log(`  ✗ Update blocked: ${error.message}\n`);
  }

  // Example 5: Prevent deletion with beforeDelete
  console.log('Example 5: Prevent Deletion');
  hookManager.register('Product', {
    beforeDelete: async (ctx) => {
      console.log('  → beforeDelete: Checking if product can be deleted...');
      // In real app, check if product has orders
      const hasOrders = false; // Simulate check
      if (hasOrders) {
        throw new Error('Cannot delete product with existing orders');
      }
      console.log('  → Product can be deleted');
    },
    afterDelete: async (ctx) => {
      console.log(`  → afterDelete: Product ${ctx.params.id} was deleted`);
      console.log('  → Cleaning up related data...');
    }
  });

  await admin.execute('delete', 'Product', {
    params: { id: product1.response.data.id }
  });
  console.log('  ✓ Product deleted successfully\n');

  // Example 6: Multiple hooks in sequence
  console.log('Example 6: Multiple Hooks in Sequence');
  hookManager.clearHooks('User');
  
  hookManager.register('User', {
    beforeCreate: async (ctx) => {
      console.log('  → Hook 1: Setting default role');
      return { ...ctx.data, role: 'VIEWER' };
    }
  });
  
  hookManager.register('User', {
    beforeCreate: async (ctx) => {
      console.log('  → Hook 2: Setting default status');
      return { ...ctx.data, status: 'active' };
    }
  });
  
  hookManager.register('User', {
    afterCreate: async (ctx) => {
      console.log('  → Hook 3: Sending welcome email (simulated)');
      console.log(`  → Email sent to: ${ctx.result.email}`);
    }
  });

  const user2 = await admin.execute('create', 'User', {
    data: {
      name: 'Jane Smith',
      email: 'jane@example.com',
      password: 'secret456'
    }
  });
  console.log(`  ✓ Created user with multiple hooks: ${user2.response.data.name}\n`);

  // Example 7: Access to services in hooks
  console.log('Example 7: Access to Services in Hooks');
  hookManager.clearHooks('Product');
  hookManager.register('Product', {
    afterCreate: async (ctx) => {
      console.log('  → afterCreate: Accessing framework services...');
      
      // Get model metadata
      const metadata = ctx.getModelMetadata();
      console.log(`  → Model: ${metadata.modelName}`);
      console.log(`  → Fields: ${metadata.fields.map(f => f.name).join(', ')}`);
      
      // Emit custom event
      await ctx.emit('product:created', {
        productId: ctx.result.id,
        productName: ctx.result.name
      });
      console.log('  → Custom event emitted');
    }
  });

  // Listen for custom event
  admin.on('product:created', async (data) => {
    console.log(`  → Event received: Product ${data.productName} created`);
  });

  await admin.execute('create', 'Product', {
    data: {
      name: 'Mouse',
      price: 29.99,
      stock: 50
    }
  });
  console.log('  ✓ Product created with service access\n');

  console.log('=== All Examples Complete ===');
}

main().catch(console.error);
