/**
 * Product Admin Configuration
 */

module.exports = {
  // Display configuration
  listDisplay: ['id', 'name', 'sku', 'price', 'stock', 'published'],
  searchFields: ['name', 'sku', 'description'],
  sortableFields: ['id', 'name', 'price', 'stock', 'createdAt'],
  filterFields: ['published', 'categoryId'],
  defaultSort: '-createdAt',
  pageSize: 20,
  
  // Field customization
  fields: {
    name: {
      widget: 'text',
      validation: {
        required: true,
        minLength: 3
      }
    },
    sku: {
      widget: 'text',
      validation: {
        required: true,
        pattern: /^[A-Z0-9-]+$/
      }
    },
    description: {
      widget: 'textarea'
    },
    price: {
      widget: 'text',
      validation: {
        required: true,
        min: 0
      }
    },
    stock: {
      widget: 'text',
      validation: {
        min: 0
      }
    },
    published: {
      widget: 'checkbox'
    }
  },
  
  // Hooks
  hooks: {
    beforeCreate: async (ctx) => {
      // Auto-generate SKU if not provided
      if (!ctx.data.sku) {
        ctx.data.sku = `PRD-${Date.now()}`;
      }
    },
    afterUpdate: async (ctx) => {
      // Log stock changes
      if (ctx.data.stock !== undefined) {
        console.log(`Product ${ctx.params.id} stock updated to ${ctx.data.stock}`);
      }
    }
  }
};
