/**
 * User Admin Configuration
 */

module.exports = {
  // Display configuration
  listDisplay: ['id', 'name', 'email', 'role', 'active'],
  searchFields: ['name', 'email'],
  sortableFields: ['id', 'name', 'email', 'createdAt'],
  filterFields: ['role', 'active'],
  defaultSort: '-id',
  pageSize: 20,
  
  // Field customization
  fields: {
    email: {
      widget: 'text',
      validation: {
        required: true,
        email: true
      }
    },
    role: {
      widget: 'select',
      options: [
        { value: 'ADMIN', label: 'Administrator' },
        { value: 'EDITOR', label: 'Editor' },
        { value: 'VIEWER', label: 'Viewer' }
      ]
    },
    active: {
      widget: 'checkbox'
    }
  },
  
  // Hooks
  hooks: {
    beforeCreate: async (ctx) => {
      console.log(`Creating user: ${ctx.data.name}`);
    },
    afterCreate: async (ctx) => {
      console.log(`User created with ID: ${ctx.result.id}`);
    }
  }
};
