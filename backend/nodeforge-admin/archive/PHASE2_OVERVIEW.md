# NodeForge Admin - Phase 2: Extensibility

## Overview

**Phase**: 2 of 4  
**Focus**: Extensibility & Customization  
**Duration**: 4-6 weeks  
**Status**: 🔜 Ready to Start  
**Prerequisites**: ✅ Phase 1 Complete (98% stable)

---

## 🎯 Phase 2 Goal

**Make the framework customizable and extensible.**

Phase 1 gave us a solid foundation with core CRUD operations. Phase 2 adds the ability to customize behavior without modifying framework code.

---

## 📋 Features to Implement

### 1. Lifecycle Hook System ⭐

**What**: Allow developers to inject custom logic at specific points in the operation lifecycle.

**Hook Types**:
```javascript
// Model-level hooks
Admin.register(User, {
  hooks: {
    beforeCreate: async (data, context) => {
      // Hash password before saving
      data.password = await bcrypt.hash(data.password, 10);
      return data;
    },
    
    afterCreate: async (record, context) => {
      // Send welcome email
      await emailService.sendWelcome(record.email);
    },
    
    beforeUpdate: async (id, data, context) => {
      // Validate business rules
      if (data.role === 'ADMIN' && !context.user.isSuperAdmin) {
        throw new Error('Only super admins can create admins');
      }
      return data;
    },
    
    afterUpdate: async (record, context) => {
      // Log audit trail
      await auditLog.record('user.updated', record);
    },
    
    beforeDelete: async (id, context) => {
      // Prevent deletion of last admin
      const adminCount = await User.count({ where: { role: 'ADMIN' } });
      if (adminCount === 1) {
        throw new Error('Cannot delete last admin');
      }
    },
    
    afterDelete: async (id, context) => {
      // Clean up related data
      await UserSession.destroy({ where: { userId: id } });
    }
  }
});
```

**Implementation**:
- `src/hooks/HookManager.js` - Manages hook registration and execution
- `src/hooks/HookContext.js` - Context passed to hooks
- Integration with OperationPipeline stages 2 & 5

**Why It Matters**: Hooks enable custom business logic without modifying framework code. Essential for real-world applications.

---

### 2. Model Configuration System ⭐

**What**: Per-model customization of admin panel behavior.

**Configuration Options**:
```javascript
Admin.register(Product, {
  // List view configuration
  listDisplay: ['id', 'name', 'price', 'category', 'stock'],
  
  // Search configuration
  searchFields: ['name', 'description', 'sku'],
  
  // Filtering
  filterFields: ['category', 'inStock', 'featured'],
  
  // Sorting
  defaultSort: '-createdAt',
  sortableFields: ['name', 'price', 'createdAt'],
  
  // Field visibility
  readonlyFields: ['id', 'createdAt', 'updatedAt'],
  hiddenFields: ['internalNotes'],
  
  // Pagination
  pageSize: 25,
  
  // Relations
  searchableRelations: ['category'], // Allow searching in related models
  
  // Custom labels
  labels: {
    singular: 'Product',
    plural: 'Products',
    fields: {
      sku: 'SKU Code',
      inStock: 'Available'
    }
  }
});
```

**Implementation**:
- `src/config/ModelConfigManager.js` - Stores and validates config
- `src/config/ConfigValidator.js` - Validates configuration
- `src/config/ConfigMerger.js` - Merges with defaults

**Why It Matters**: Makes the admin panel adapt to your data model without code changes.

---

### 3. Field Customization Engine ⭐

**What**: Custom widgets and rendering for specific fields.

**Widget Types**:
```javascript
Admin.register(Product, {
  fields: {
    description: {
      widget: 'richtext',
      options: {
        toolbar: ['bold', 'italic', 'link'],
        maxLength: 5000
      }
    },
    
    category: {
      widget: 'select',
      options: {
        choices: async () => {
          return await Category.findAll();
        },
        displayField: 'name',
        valueField: 'id'
      }
    },
    
    tags: {
      widget: 'tags',
      options: {
        allowCreate: true,
        maxTags: 10
      }
    },
    
    price: {
      widget: 'currency',
      options: {
        currency: 'USD',
        min: 0
      }
    },
    
    image: {
      widget: 'image-upload',
      options: {
        maxSize: '5MB',
        allowedTypes: ['image/jpeg', 'image/png']
      }
    },
    
    status: {
      widget: 'radio',
      options: {
        choices: [
          { value: 'draft', label: 'Draft' },
          { value: 'published', label: 'Published' },
          { value: 'archived', label: 'Archived' }
        ]
      }
    }
  }
});
```

**Built-in Widgets**:
- `text` - Single-line text input
- `textarea` - Multi-line text
- `richtext` - WYSIWYG editor
- `number` - Number input with validation
- `currency` - Formatted currency input
- `date` - Date picker
- `datetime` - Date + time picker
- `select` - Dropdown
- `radio` - Radio buttons
- `checkbox` - Checkbox
- `tags` - Tag input
- `image-upload` - Image uploader
- `file-upload` - File uploader
- `json` - JSON editor
- `color` - Color picker

**Implementation**:
- `src/fields/FieldCustomizer.js` - Field customization engine
- `src/fields/WidgetRegistry.js` - Widget registration
- `src/fields/widgets/` - Built-in widgets

**Why It Matters**: Different data types need different UI controls. This makes forms user-friendly.

---

### 4. Advanced Search & Filters ⭐

**What**: Enhanced search capabilities beyond basic string matching.

**Features**:
```javascript
// Advanced filter syntax
GET /admin/products?filter[price][gte]=100&filter[price][lte]=500
GET /admin/products?filter[category][in]=electronics,computers
GET /admin/products?filter[name][like]=%laptop%
GET /admin/products?filter[inStock]=true

// Full-text search
GET /admin/products?search=gaming laptop

// Search in relations
GET /admin/products?search=electronics&searchRelations=category

// Combined filters
GET /admin/products?filter[price][gte]=100&filter[category]=electronics&search=laptop
```

**Filter Operators**:
- `eq` - Equals
- `ne` - Not equals
- `gt` - Greater than
- `gte` - Greater than or equal
- `lt` - Less than
- `lte` - Less than or equal
- `like` - Pattern matching
- `in` - In array
- `notIn` - Not in array
- `between` - Between two values
- `isNull` - Is null
- `isNotNull` - Is not null

**Implementation**:
- Already exists in Phase 1 (FilterParser, SearchParser)
- Enhance with relation search
- Add filter UI components

**Why It Matters**: Users need to find data quickly. Advanced filters are essential for large datasets.

---

### 5. Sorting System ⭐

**What**: Multi-field sorting with UI controls.

**Features**:
```javascript
// Single field sort
GET /admin/products?sort=name

// Descending sort
GET /admin/products?sort=-price

// Multi-field sort
GET /admin/products?sort=category,-price,name

// Sort by relation
GET /admin/products?sort=category.name
```

**Implementation**:
- Already exists in Phase 1 (SortParser)
- Add UI controls for sorting
- Add sort indicators in list view

**Why It Matters**: Sorting helps users organize and analyze data.

---

### 6. Basic Bulk Actions ⭐

**What**: Perform operations on multiple records at once.

**Built-in Actions**:
```javascript
// Bulk delete
POST /admin/products/bulk-delete
{
  "ids": [1, 2, 3, 4, 5]
}

// Bulk update
POST /admin/products/bulk-update
{
  "ids": [1, 2, 3],
  "data": {
    "status": "published"
  }
}
```

**Custom Actions**:
```javascript
Admin.register(Product, {
  bulkActions: {
    'mark-featured': {
      label: 'Mark as Featured',
      handler: async (ids, context) => {
        await Product.update(
          { featured: true },
          { where: { id: ids } }
        );
      },
      permission: 'update'
    },
    
    'export-csv': {
      label: 'Export to CSV',
      handler: async (ids, context) => {
        const products = await Product.findAll({ where: { id: ids } });
        return generateCSV(products);
      },
      permission: 'view'
    }
  }
});
```

**Implementation**:
- `src/bulk/BulkActionHandler.js` - Handles bulk operations
- `src/bulk/BulkActionRegistry.js` - Registers custom actions
- No transactions yet (Phase 3)

**Why It Matters**: Bulk operations save time when managing large datasets.

---

## 🏗️ Architecture Changes

### New Components

```
src/
├── hooks/
│   ├── HookManager.js           # Manages hook registration
│   ├── HookContext.js           # Context passed to hooks
│   └── HookExecutor.js          # Executes hooks with error handling
│
├── config/
│   ├── ModelConfigManager.js    # Stores model configurations
│   ├── ConfigValidator.js       # Validates config structure
│   ├── ConfigMerger.js          # Merges with defaults
│   └── ConfigSchema.js          # Configuration schema
│
├── fields/
│   ├── FieldCustomizer.js       # Field customization engine
│   ├── WidgetRegistry.js        # Widget registration
│   ├── FieldRenderer.js         # Renders fields based on config
│   └── widgets/
│       ├── TextWidget.js
│       ├── SelectWidget.js
│       ├── DateWidget.js
│       ├── RichTextWidget.js
│       └── ... (more widgets)
│
└── bulk/
    ├── BulkActionHandler.js     # Handles bulk operations
    ├── BulkActionRegistry.js    # Registers custom actions
    └── BulkActionValidator.js   # Validates bulk requests
```

### Updated Components

**OperationPipeline** - Add hook execution:
```javascript
// Stage 2: PreHook (already exists)
async _preHook(ctx) {
  const hookManager = this.container.resolve('hookManager');
  await hookManager.execute(`before${capitalize(ctx.operation)}`, ctx);
}

// Stage 6: PostHook (already exists)
async _postHook(ctx) {
  const hookManager = this.container.resolve('hookManager');
  await hookManager.execute(`after${capitalize(ctx.operation)}`, ctx);
}
```

**ModelRegistry** - Store configurations:
```javascript
register(modelName, model, adapter, config = {}) {
  // Existing code...
  
  // Store configuration
  const configManager = this.container.resolve('configManager');
  configManager.setConfig(modelName, config);
}
```

---

## 📊 Implementation Order

### Week 1-2: Hook System
1. Create HookManager
2. Create HookContext
3. Integrate with OperationPipeline
4. Add hook execution to stages 2 & 5
5. Write tests for hooks
6. Document hook API

### Week 3: Model Configuration
1. Create ModelConfigManager
2. Create ConfigValidator
3. Create ConfigMerger
4. Update ModelRegistry to store configs
5. Write tests for configuration
6. Document configuration options

### Week 4: Field Customization
1. Create FieldCustomizer
2. Create WidgetRegistry
3. Implement 5 basic widgets (text, select, date, checkbox, textarea)
4. Create FieldRenderer
5. Write tests for widgets
6. Document widget API

### Week 5: Advanced Search & Sorting
1. Enhance FilterParser for relation search
2. Add filter UI components
3. Add sort UI components
4. Write tests for advanced search
5. Document search API

### Week 6: Bulk Actions
1. Create BulkActionHandler
2. Create BulkActionRegistry
3. Implement bulk delete
4. Implement bulk update
5. Write tests for bulk actions
6. Document bulk action API

---

## 🧪 Testing Strategy

### Hook Tests
```javascript
describe('HookManager', () => {
  test('should execute beforeCreate hook');
  test('should execute afterCreate hook');
  test('should pass context to hooks');
  test('should handle hook errors');
  test('should execute hooks in order');
  test('should allow hooks to modify data');
});
```

### Configuration Tests
```javascript
describe('ModelConfigManager', () => {
  test('should store model configuration');
  test('should validate configuration');
  test('should merge with defaults');
  test('should reject invalid config');
  test('should handle missing config');
});
```

### Field Customization Tests
```javascript
describe('FieldCustomizer', () => {
  test('should register custom widget');
  test('should render field with widget');
  test('should validate widget options');
  test('should handle unknown widget');
});
```

### Bulk Action Tests
```javascript
describe('BulkActionHandler', () => {
  test('should delete multiple records');
  test('should update multiple records');
  test('should execute custom bulk action');
  test('should validate permissions');
  test('should handle errors gracefully');
});
```

**Target**: 100+ tests for Phase 2

---

## 📚 Documentation Deliverables

1. **Hook API Guide** - How to use lifecycle hooks
2. **Configuration Reference** - All configuration options
3. **Widget Development Guide** - How to create custom widgets
4. **Bulk Action Guide** - How to create custom bulk actions
5. **Migration Guide** - Upgrading from Phase 1 to Phase 2
6. **Examples** - Real-world usage examples

---

## 🎯 Success Criteria

Phase 2 is complete when:

- [ ] Hooks work correctly (beforeCreate, afterCreate, etc.)
- [ ] Events fire properly through EventBus
- [ ] Model configuration is validated and applied
- [ ] Custom widgets render correctly
- [ ] Bulk delete works on multiple records
- [ ] Bulk update works on multiple records
- [ ] Custom bulk actions can be registered
- [ ] Search works across multiple fields
- [ ] Filters support all operators
- [ ] Sorting works on multiple fields
- [ ] All tests pass (100+ tests)
- [ ] Documentation is complete
- [ ] Example app demonstrates all features

---

## 🚫 What's NOT in Phase 2

### Deferred to Phase 3:
- **Transaction-safe bulk operations** - Phase 3
- **Plugin system** - Phase 3
- **Audit logging** - Phase 3
- **Soft delete** - Phase 3
- **Object-level permissions** - Phase 3
- **CLI tool** - Phase 3

### Deferred to Phase 4:
- **Caching layer** - Phase 4
- **Query optimization** - Phase 4
- **Performance monitoring** - Phase 4
- **Rate limiting** - Phase 4

---

## 💡 Usage Examples

### Example 1: E-commerce Product Management

```javascript
const { AdminCore, SequelizeAdapter } = require('nodeforge-admin');

const admin = new AdminCore();
const adapter = new SequelizeAdapter(sequelize);
admin.init(adapter);

// Register Product with full customization
admin.register(Product, {
  // List view
  listDisplay: ['image', 'name', 'price', 'stock', 'status'],
  searchFields: ['name', 'description', 'sku'],
  filterFields: ['category', 'status', 'inStock'],
  defaultSort: '-createdAt',
  
  // Field customization
  fields: {
    description: {
      widget: 'richtext'
    },
    price: {
      widget: 'currency',
      options: { currency: 'USD' }
    },
    image: {
      widget: 'image-upload',
      options: { maxSize: '2MB' }
    },
    category: {
      widget: 'select',
      options: {
        choices: async () => await Category.findAll()
      }
    }
  },
  
  // Hooks
  hooks: {
    beforeCreate: async (data) => {
      // Generate SKU
      data.sku = generateSKU(data.name);
      return data;
    },
    
    afterUpdate: async (record) => {
      // Update search index
      await searchIndex.update(record);
    }
  },
  
  // Bulk actions
  bulkActions: {
    'mark-featured': {
      label: 'Mark as Featured',
      handler: async (ids) => {
        await Product.update({ featured: true }, { where: { id: ids } });
      }
    }
  }
});
```

### Example 2: User Management with Validation

```javascript
admin.register(User, {
  listDisplay: ['avatar', 'name', 'email', 'role', 'status'],
  searchFields: ['name', 'email'],
  filterFields: ['role', 'status', 'verified'],
  
  fields: {
    avatar: {
      widget: 'image-upload',
      options: { maxSize: '1MB' }
    },
    role: {
      widget: 'select',
      options: {
        choices: [
          { value: 'ADMIN', label: 'Administrator' },
          { value: 'EDITOR', label: 'Editor' },
          { value: 'VIEWER', label: 'Viewer' }
        ]
      }
    },
    bio: {
      widget: 'textarea',
      options: { rows: 5 }
    }
  },
  
  hooks: {
    beforeCreate: async (data) => {
      // Hash password
      data.password = await bcrypt.hash(data.password, 10);
      return data;
    },
    
    beforeUpdate: async (id, data, context) => {
      // Prevent role escalation
      if (data.role === 'ADMIN' && context.user.role !== 'SUPER_ADMIN') {
        throw new Error('Only super admins can create admins');
      }
      return data;
    },
    
    beforeDelete: async (id) => {
      // Prevent deletion of last admin
      const adminCount = await User.count({ where: { role: 'ADMIN' } });
      if (adminCount === 1) {
        throw new Error('Cannot delete last admin');
      }
    }
  },
  
  bulkActions: {
    'send-email': {
      label: 'Send Email',
      handler: async (ids, context) => {
        const users = await User.findAll({ where: { id: ids } });
        await emailService.sendBulk(users, context.emailTemplate);
      }
    }
  }
});
```

---

## 🔗 Dependencies

### Phase 1 (Required)
- ✅ ServiceContainer
- ✅ OperationPipeline
- ✅ EventBus
- ✅ ModelRegistry
- ✅ PermissionEngine
- ✅ Query System

### New Dependencies
- None - Phase 2 builds on Phase 1

---

## 📈 Estimated Effort

| Component | Complexity | Time | Tests |
|-----------|-----------|------|-------|
| Hook System | Medium | 2 weeks | 20 tests |
| Model Configuration | Low | 1 week | 15 tests |
| Field Customization | High | 2 weeks | 30 tests |
| Advanced Search | Low | 3 days | 10 tests |
| Sorting UI | Low | 2 days | 5 tests |
| Bulk Actions | Medium | 1 week | 20 tests |
| Documentation | Medium | 3 days | - |
| **Total** | - | **6 weeks** | **100 tests** |

---

## 🎓 Learning Resources

### For Developers Using the Framework
- Hook API documentation
- Configuration reference
- Widget development guide
- Example applications

### For Framework Contributors
- Architecture overview
- Code contribution guide
- Testing guidelines
- Release process

---

## ✅ Phase 2 Checklist

### Implementation
- [ ] HookManager implemented
- [ ] ModelConfigManager implemented
- [ ] FieldCustomizer implemented
- [ ] WidgetRegistry implemented
- [ ] 10+ widgets implemented
- [ ] BulkActionHandler implemented
- [ ] Advanced search working
- [ ] Sorting UI working

### Testing
- [ ] Hook tests passing
- [ ] Configuration tests passing
- [ ] Widget tests passing
- [ ] Bulk action tests passing
- [ ] Integration tests passing
- [ ] 100+ total tests passing

### Documentation
- [ ] Hook API documented
- [ ] Configuration reference complete
- [ ] Widget guide complete
- [ ] Bulk action guide complete
- [ ] Examples created
- [ ] Migration guide written

### Quality
- [ ] Code reviewed
- [ ] Performance tested
- [ ] Security reviewed
- [ ] Backward compatible with Phase 1

---

## 🚀 Next Steps

After Phase 2 completion:
1. Review and stabilize Phase 2
2. Gather user feedback
3. Plan Phase 3 (Enterprise Features)
4. Begin Phase 3 implementation

---

**Document Version**: 1.0  
**Last Updated**: 2024-03-03  
**Status**: 📋 Planning Complete - Ready to Start
