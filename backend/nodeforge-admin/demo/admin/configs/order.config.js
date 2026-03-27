/**
 * Order Admin Configuration
 */

module.exports = {
  // Display configuration
  listDisplay: ['id', 'orderNumber', 'status', 'quantity', 'totalAmount'],
  searchFields: ['orderNumber', 'shippingAddress'],
  sortableFields: ['id', 'orderNumber', 'status', 'totalAmount', 'createdAt'],
  filterFields: ['status', 'userId', 'productId'],
  defaultSort: '-createdAt',
  pageSize: 20,
  
  // Field customization
  fields: {
    orderNumber: {
      widget: 'text',
      validation: {
        required: true
      }
    },
    status: {
      widget: 'select',
      options: [
        { value: 'PENDING', label: 'Pending' },
        { value: 'PROCESSING', label: 'Processing' },
        { value: 'SHIPPED', label: 'Shipped' },
        { value: 'DELIVERED', label: 'Delivered' },
        { value: 'CANCELLED', label: 'Cancelled' }
      ]
    },
    quantity: {
      widget: 'text',
      validation: {
        required: true,
        min: 1
      }
    },
    totalAmount: {
      widget: 'text',
      validation: {
        required: true,
        min: 0
      }
    },
    shippingAddress: {
      widget: 'textarea'
    },
    notes: {
      widget: 'textarea'
    }
  },
  
  // Hooks
  hooks: {
    beforeCreate: async (ctx) => {
      // Auto-generate order number if not provided
      if (!ctx.data.orderNumber) {
        ctx.data.orderNumber = `ORD-${Date.now()}`;
      }
    },
    afterUpdate: async (ctx) => {
      // Log status changes
      if (ctx.data.status) {
        console.log(`Order ${ctx.params.id} status changed to ${ctx.data.status}`);
      }
    }
  }
};
