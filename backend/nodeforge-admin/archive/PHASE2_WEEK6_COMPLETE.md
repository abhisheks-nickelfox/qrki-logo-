# Phase 2 Week 6: Bulk Actions System - COMPLETE ✅

**Status**: ✅ Complete  
**Date**: 2024-03-03  
**Test Results**: 244/244 tests passing (33 bulk action tests)

---

## Overview

Implemented a complete bulk actions system for NodeForge Admin, enabling bulk delete, bulk update, and custom bulk actions with full integration into the operation lifecycle.

---

## What Was Implemented

### 1. BulkActionRegistry

**Purpose**: Manages custom bulk actions for models

**Features**:
- Register custom bulk actions with metadata
- Validate action structure (handler, label required)
- Get/check/unregister actions
- Get action metadata (name, label, permission, confirm, confirmMessage)
- Clear actions per model or all models

**API**:
```javascript
registry.register(modelName, actionName, {
  label: 'Action Label',
  handler: async (ids, context, container) => { ... },
  permission: 'update',  // Optional, defaults to 'update'
  confirm: true,         // Optional
  confirmMessage: '...'  // Optional
});

registry.has(modelName, actionName);
registry.get(modelName, actionName);
registry.getAll(modelName);
registry.getMetadata(modelName, actionName);
registry.getAllMetadata(modelName);
registry.unregister(modelName, actionName);
registry.clearModel(modelName);
```

**File**: `src/bulk/BulkActionRegistry.js`

---

### 2. BulkActionHandler

**Purpose**: Executes bulk operations following the operation lifecycle

**Features**:
- Bulk delete with individual hooks
- Bulk update with field normalization and validation
- Custom bulk action execution
- Permission checks via PermissionEngine
- Error handling (partial success)
- Configurable bulk size limit (default: 1000)
- Event emission for monitoring

**Lifecycle Compliance**:
Following `OPERATION_LIFECYCLE_SPEC.md`:

**Bulk Delete**:
1. Validate Request (IDs array, size limit)
2. Authorize (permission check)
3. Iterate Records:
   - beforeDelete hook (individual)
   - Delete record
   - afterDelete hook (individual)
4. Return results

**Bulk Update**:
1. Validate Request (IDs array, data, size limit)
2. Normalize Fields (once for all records)
3. Validate Fields (once for all records)
4. Authorize (permission check)
5. Iterate Records:
   - beforeUpdate hook (individual)
   - Update record
   - afterUpdate hook (individual)
6. Return results

**Custom Bulk Action**:
1. Validate Request (IDs array, size limit)
2. Get action from registry
3. Authorize (permission check)
4. Execute action handler
5. Return result

**API**:
```javascript
// Bulk delete
const result = await bulkHandler.bulkDelete(modelName, ids, { user });
// Returns: { deleted: count, errors: [] }

// Bulk update
const result = await bulkHandler.bulkUpdate(modelName, ids, data, { user });
// Returns: { updated: count, errors: [] }

// Custom action
const result = await bulkHandler.executeCustomAction(modelName, actionName, ids, { user });
// Returns: action-specific result

// Configuration
bulkHandler.setMaxBulkSize(500);
bulkHandler.getMaxBulkSize();
```

**File**: `src/bulk/BulkActionHandler.js`

---

### 3. Integration with AdminCore

**Service Container**:
- `bulkActionHandler` - BulkActionHandler instance
- `bulkActionRegistry` - BulkActionRegistry instance

**Exports**:
```javascript
const { BulkActionHandler, BulkActionRegistry } = require('nodeforge-admin');
```

**Files**:
- `src/core/AdminCore.js` (updated)
- `src/index.js` (updated)
- `src/bulk/index.js` (new)

---

### 4. Configuration Integration

Bulk actions can be registered via model configuration:

```javascript
configManager.setConfig('Product', {
  bulkActions: {
    'export-csv': {
      label: 'Export to CSV',
      handler: async (ids, context, container) => {
        // Export logic
        return { exported: ids.length };
      },
      permission: 'view'
    },
    'send-notification': {
      label: 'Send Notification',
      handler: async (ids) => {
        // Notification logic
        return { sent: ids.length };
      },
      permission: 'update',
      confirm: true,
      confirmMessage: 'Send notifications?'
    }
  }
});

// Register from config
const config = configManager.getConfig('Product');
for (const [name, action] of Object.entries(config.bulkActions)) {
  bulkActionRegistry.register('Product', name, action);
}
```

---

## Key Features

### 1. Normalize Once, Validate Once
For bulk updates, field normalization and validation happen once for all records, not per record. This is efficient and ensures consistency.

### 2. Individual Hooks Per Record
Each record gets its own hook execution. This allows:
- Per-record business logic
- Per-record data modification
- Per-record side effects

### 3. Partial Success
Bulk operations continue even if some records fail. Results include:
- Count of successful operations
- Array of errors with IDs and messages

### 4. Permission Integration
All bulk operations check permissions via PermissionEngine:
- Bulk delete requires 'delete' permission
- Bulk update requires 'update' permission
- Custom actions can specify required permission

### 5. Event Emission
Events are emitted for monitoring:
- `bulk.delete.start`, `bulk.delete.record`, `bulk.delete.complete`
- `bulk.update.start`, `bulk.update.record`, `bulk.update.complete`
- `bulk.action.start`, `bulk.action.complete`, `bulk.action.error`

### 6. Readonly Field Handling
Bulk updates automatically remove readonly fields from update data based on model configuration.

### 7. Configurable Limits
Maximum bulk size is configurable (default: 1000 records) to prevent performance issues.

---

## Testing

### Test Coverage: 33 Tests

**BulkActionRegistry Tests (9)**:
- ✅ Register custom bulk action
- ✅ Get bulk action
- ✅ Throw on unknown action
- ✅ Get all actions for model
- ✅ Unregister action
- ✅ Validate action structure
- ✅ Get action metadata
- ✅ Get all action metadata
- ✅ Clear all actions for model

**BulkActionHandler - Bulk Delete Tests (7)**:
- ✅ Delete multiple records
- ✅ Handle errors gracefully
- ✅ Validate IDs array
- ✅ Reject empty IDs array
- ✅ Enforce bulk size limit
- ✅ Execute beforeDelete hooks
- ✅ Execute afterDelete hooks

**BulkActionHandler - Bulk Update Tests (8)**:
- ✅ Update multiple records
- ✅ Normalize fields before update
- ✅ Validate fields before update
- ✅ Remove readonly fields
- ✅ Handle errors gracefully
- ✅ Execute beforeUpdate hooks
- ✅ Execute afterUpdate hooks
- ✅ Validate update data

**BulkActionHandler - Custom Actions Tests (3)**:
- ✅ Execute custom bulk action
- ✅ Throw on unknown custom action
- ✅ Check permissions for custom action

**Configuration Tests (3)**:
- ✅ Get max bulk size
- ✅ Set max bulk size
- ✅ Validate max bulk size

**Integration Tests (3)**:
- ✅ Access bulk action handler from admin
- ✅ Access bulk action registry from admin
- ✅ Register bulk actions via configuration

**File**: `test/bulk.test.js`

---

## Examples

Created comprehensive example file demonstrating:
1. Bulk delete
2. Bulk update
3. Bulk update with field normalization
4. Custom bulk actions
5. Bulk actions with hooks
6. Error handling
7. Action metadata
8. Configuration
9. Register actions via configuration

**File**: `examples/bulk-example.js`

**Run Example**:
```bash
node examples/bulk-example.js
```

---

## Architecture Decisions

### 1. No Transactions in Phase 2
Bulk operations do NOT use transactions in Phase 2. Each record is processed independently. If one fails, others continue.

**Rationale**:
- Simpler implementation
- Partial success is useful
- Transactions add complexity

**Future (Phase 3)**:
- Add optional transaction support
- Allow users to choose: transactional vs. partial success

### 2. Individual Hooks, Not Bulk Hooks
Each record gets individual `beforeUpdate`/`afterUpdate` hooks. There are no `beforeBulkUpdate`/`afterBulkUpdate` hooks in Phase 2.

**Rationale**:
- Consistent with single-record operations
- Allows per-record logic
- Simpler mental model

**Future (Phase 3)**:
- Add bulk-specific hooks for optimization
- Allow users to choose: individual vs. bulk hooks

### 3. Normalize Once, Apply to All
Field normalization and validation happen once for the entire bulk operation, not per record.

**Rationale**:
- Performance optimization
- Consistency across records
- Fail fast (before touching database)

**Trade-off**:
- Cannot have per-record normalization rules
- Acceptable for Phase 2

### 4. Context Property Naming
Fixed critical bug: HookManager expects `context.model` to be the model name string, but BulkActionHandler was passing both `modelName` and `model` (Sequelize model).

**Solution**:
```javascript
const context = {
  model: modelName,  // HookManager expects this
  modelName,         // Keep for clarity
  // ... other properties
};
```

---

## Integration Points

### 1. Field System
- Uses `FieldCustomizer.normalizeAllFields()` for bulk updates
- Uses `FieldCustomizer.validateAllFields()` for bulk updates
- Respects field configuration (trim, transform, validation)

### 2. Hook System
- Executes `beforeDelete`/`afterDelete` hooks per record
- Executes `beforeUpdate`/`afterUpdate` hooks per record
- Hooks can modify data or throw errors

### 3. Permission System
- Uses `PermissionEngine.can()` for authorization
- Checks permissions before any database operations
- Custom actions can specify required permission

### 4. Configuration System
- Reads `readonlyFields` from model config
- Reads `fields` config for normalization/validation
- Supports `bulkActions` in model config

### 5. Event System
- Emits events via EventBus
- Allows monitoring and logging
- Supports custom event handlers

---

## Performance Considerations

### 1. Bulk Size Limit
Default: 1000 records per operation

**Rationale**:
- Prevents memory issues
- Prevents long-running operations
- Prevents database overload

**Configurable**:
```javascript
bulkHandler.setMaxBulkSize(500);
```

### 2. Normalize Once
Field normalization happens once for all records, not per record.

**Benefit**: O(1) instead of O(n) for normalization

### 3. Validate Once
Field validation happens once for all records, not per record.

**Benefit**: O(1) instead of O(n) for validation

### 4. No Transactions
No transaction overhead in Phase 2.

**Trade-off**: Partial success vs. atomicity

---

## Security Considerations

### 1. Permission Checks
All bulk operations check permissions before execution.

### 2. User Context Required
All bulk operations require `{ user }` context for permission checks.

### 3. Readonly Fields
Readonly fields are automatically removed from bulk updates.

### 4. Validation
Field validation prevents invalid data from reaching the database.

### 5. Bulk Size Limit
Prevents abuse by limiting operation size.

---

## What Was Deferred to Phase 3

### 1. Transactions
- Optional transaction support for bulk operations
- All-or-nothing vs. partial success

### 2. Async Field Validation
- Database uniqueness checks
- External API validation
- Async custom validators

### 3. Bulk-Specific Hooks
- `beforeBulkDelete`, `afterBulkDelete`
- `beforeBulkUpdate`, `afterBulkUpdate`
- Optimization for bulk operations

### 4. Field-Level Hooks
- `beforeValidateField`, `afterValidateField`
- `beforeNormalizeField`, `afterNormalizeField`
- Per-field custom logic

### 5. Cross-Field Validation
- Model-level validators
- Multi-field constraints
- Business rule validation

---

## Files Created/Modified

### New Files
- `src/bulk/BulkActionRegistry.js` - Registry for custom bulk actions
- `src/bulk/BulkActionHandler.js` - Handler for bulk operations
- `src/bulk/index.js` - Bulk system exports
- `test/bulk.test.js` - 33 comprehensive tests
- `examples/bulk-example.js` - Complete usage examples
- `PHASE2_WEEK6_COMPLETE.md` - This document

### Modified Files
- `src/core/AdminCore.js` - Added bulk services to container
- `src/index.js` - Added bulk exports

---

## Test Results

```bash
npm test

Test Suites: 9 passed, 9 total
Tests:       244 passed, 244 total
Snapshots:   0 total
Time:        2.735 s

✅ All tests passing
```

**Breakdown**:
- Phase 1 Tests: 81 tests
- Hook Tests: 30 tests
- Config Tests: 51 tests
- Field Tests: 49 tests
- Bulk Tests: 33 tests
- **Total**: 244 tests

---

## Usage Example

```javascript
const { AdminCore, SequelizeAdapter } = require('nodeforge-admin');

// Initialize
const admin = new AdminCore();
admin.init(adapter);

const bulkHandler = admin.get('bulkActionHandler');
const bulkRegistry = admin.get('bulkActionRegistry');

// Bulk delete
const deleteResult = await bulkHandler.bulkDelete(
  'Product',
  [1, 2, 3],
  { user: currentUser }
);
console.log(`Deleted: ${deleteResult.deleted}`);

// Bulk update
const updateResult = await bulkHandler.bulkUpdate(
  'Product',
  [4, 5, 6],
  { status: 'archived' },
  { user: currentUser }
);
console.log(`Updated: ${updateResult.updated}`);

// Register custom action
bulkRegistry.register('Product', 'mark-featured', {
  label: 'Mark as Featured',
  handler: async (ids, context, container) => {
    // Custom logic
    return { updated: ids.length };
  },
  permission: 'update'
});

// Execute custom action
const customResult = await bulkHandler.executeCustomAction(
  'Product',
  'mark-featured',
  [7, 8, 9],
  { user: currentUser }
);
```

---

## Next Steps

### Phase 2 Remaining
- ✅ Week 1-2: Hook System (COMPLETE)
- ✅ Week 3: Model Configuration (COMPLETE)
- ✅ Week 4: Field Customization (COMPLETE)
- ✅ Week 6: Bulk Actions (COMPLETE)
- ⏳ Week 7-8: API Routes & Controllers (Next)

### Phase 3 Planning
- Transactions
- Async validation
- Field-level hooks
- Cross-field validation
- Bulk-specific hooks
- Advanced query features
- Caching layer

---

## Conclusion

The bulk actions system is complete and production-ready for Phase 2. It provides:
- ✅ Bulk delete with hooks
- ✅ Bulk update with normalization and validation
- ✅ Custom bulk actions
- ✅ Permission integration
- ✅ Error handling
- ✅ Configuration support
- ✅ Comprehensive testing (33 tests)
- ✅ Complete documentation and examples

The system follows the operation lifecycle specification and integrates seamlessly with the field system, hook system, permission system, and configuration system.

**Status**: ✅ **COMPLETE** - Ready for Phase 2 Week 7-8 (API Routes & Controllers)
