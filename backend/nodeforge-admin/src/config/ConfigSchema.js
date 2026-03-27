/**
 * ConfigSchema - Defines the structure and validation rules for model configuration
 */

const CONFIG_SCHEMA = {
  // List view configuration
  listDisplay: {
    type: 'array',
    items: 'string',
    description: 'Fields to display in list view',
    default: []
  },

  // Search configuration
  searchFields: {
    type: 'array',
    items: 'string',
    description: 'Fields to search in',
    default: []
  },

  // Filter configuration
  filterFields: {
    type: 'array',
    items: 'string',
    description: 'Fields that can be filtered',
    default: []
  },

  // Sorting configuration
  defaultSort: {
    type: 'string',
    description: 'Default sort field (prefix with - for descending)',
    default: null
  },

  sortableFields: {
    type: 'array',
    items: 'string',
    description: 'Fields that can be sorted',
    default: []
  },

  // Field visibility
  readonlyFields: {
    type: 'array',
    items: 'string',
    description: 'Fields that cannot be edited',
    default: []
  },

  hiddenFields: {
    type: 'array',
    items: 'string',
    description: 'Fields to hide from UI',
    default: []
  },

  // Pagination
  pageSize: {
    type: 'number',
    description: 'Default page size',
    default: 25,
    min: 1,
    max: 100
  },

  // Relations
  searchableRelations: {
    type: 'array',
    items: 'string',
    description: 'Relations to include in search',
    default: []
  },

  // Labels
  labels: {
    type: 'object',
    description: 'Custom labels for model and fields',
    default: {},
    schema: {
      singular: {
        type: 'string',
        description: 'Singular label for model'
      },
      plural: {
        type: 'string',
        description: 'Plural label for model'
      },
      fields: {
        type: 'object',
        description: 'Custom field labels'
      }
    }
  },

  // Hooks (already handled by HookManager)
  hooks: {
    type: 'object',
    description: 'Lifecycle hooks',
    default: {}
  },

  // Field customization (for Phase 2 Week 4)
  fields: {
    type: 'object',
    description: 'Field-specific configuration',
    default: {}
  },

  // Bulk actions (for Phase 2 Week 6)
  bulkActions: {
    type: 'object',
    description: 'Custom bulk actions',
    default: {}
  },

  // Field naming configuration
  fieldNaming: {
    type: 'object',
    description: 'Field naming convention configuration',
    default: {},
    schema: {
      enabled: {
        type: 'boolean',
        description: 'Enable field name normalization',
        default: true
      },
      preserveOriginal: {
        type: 'boolean',
        description: 'Preserve original field names for database queries',
        default: true
      },
      customMappings: {
        type: 'object',
        description: 'Custom field name mappings',
        default: {}
      }
    }
  }
};

const DEFAULT_CONFIG = {
  listDisplay: [],
  searchFields: [],
  filterFields: [],
  defaultSort: null,
  sortableFields: [],
  readonlyFields: [],
  hiddenFields: [],
  pageSize: 25,
  searchableRelations: [],
  labels: {
    singular: null,
    plural: null,
    fields: {}
  },
  hooks: {},
  fields: {},
  bulkActions: {},
  fieldNaming: {
    enabled: true,
    preserveOriginal: true,
    customMappings: {}
  }
};

module.exports = {
  CONFIG_SCHEMA,
  DEFAULT_CONFIG
};
