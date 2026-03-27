/**
 * Category Admin Configuration
 */

module.exports = {
  // Display configuration
  listDisplay: ['id', 'name', 'slug'],
  searchFields: ['name', 'slug', 'description'],
  sortableFields: ['id', 'name', 'createdAt'],
  defaultSort: 'name',
  pageSize: 20,
  
  // Field customization
  fields: {
    name: {
      widget: 'text',
      validation: {
        required: true,
        minLength: 2
      }
    },
    slug: {
      widget: 'text',
      validation: {
        required: true,
        pattern: /^[a-z0-9-]+$/
      }
    },
    description: {
      widget: 'textarea'
    }
  },
  
  // Hooks
  hooks: {
    beforeCreate: async (ctx) => {
      // Auto-generate slug from name if not provided
      if (!ctx.data.slug && ctx.data.name) {
        ctx.data.slug = ctx.data.name.toLowerCase().replace(/\s+/g, '-');
      }
    }
  }
};
