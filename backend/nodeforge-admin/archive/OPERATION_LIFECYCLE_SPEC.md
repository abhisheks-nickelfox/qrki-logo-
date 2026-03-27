# NodeForge Admin - Operation Lifecycle Specification

## Overview

This document defines the complete lifecycle for all CRUD operations in NodeForge Admin. It establishes the order of execution for normalization, validation, hooks, and persistence.

**Version**: 1.0  
**Status**: 🔒 Locked for Phase 2  
**Last Updated**: 2024-03-03

---

## Strategic Decision

**NodeForge Admin is a full CRUD orchestration framework (Option B).**

This means:
- We orchestrate the complete lifecycle from input to persistence
- We integrate normalization, validation, hooks, permissions, and persistence
- We provide a consistent, predictable flow for all operations
- We ensure data integrity at every stage

---

## Core Principles

### 1. Fail Fast
Validation happens early. If data is invalid, we stop before touching the database.

### 2. Predictable Order
Every operation follows the same stage order. No surprises.

### 3. Async-First
All stages support async operations (Promises). This enables:
- Database uniqueness checks
- External API validation
- Async custom validators
- Remote service calls

### 4. Immutable Context
Context flows through stages but system properties cannot be mutated by user code.

### 5. Separation of Concerns
- **Normalization**: Transform input to correct format
- **Validation**: Check if data is valid
- **Hooks**: Custom business logic
- **Persistence**: Save to database

---

## Operation Lifecycle Stages

### Standard CRUD Operations

All operations follow this pipeline (from `OperationPipeline.js`):

```
1. Validate Request    → Check request structure
2. Authorize           → Check permissions
3. PreHook             → beforeCreate/beforeUpdate/beforeDelete
4. Build Query         → Construct ORM query
5. Execute             → Run database operation
6. PostHook            → afterCreate/afterUpdate/afterDelete
7. Transform           → Format response
8. Respond             → Return result
```

### Enhanced Lifecycle with Field System

With the field customization system, we enhance stages 1 and 3:

```
1. Validate Request
   ├─ Parse request body
   ├─ Normalize fields      ← NEW (Field System)
   └─ Validate fields       ← NEW (Field System)

2. Authorize
   └─ Check permissions

3. PreHook
   ├─ Model-level validation ← NEW (Cross-field validation)
   └─ beforeCreate/Update/Delete hook

4. Build Query
   └─ Construct ORM query

5. Execute
   └─ Persist to database

6. PostHook
   └─ afterCreate/Update/Delete hook

7. Transform
   └─ Format response

8. Respond
   └─ Return result
```

---

## Detailed Operation Flows

### CREATE Operation

```
┌─────────────────────────────────────────────────────────────┐
│ 1. VALIDATE REQUEST                                         │
├─────────────────────────────────────────────────────────────┤
│ • Parse request body                                        │
│ • Check required fields exist                               │
│ • Check field types are correct                             │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 2. NORMALIZE FIELDS (Field System)                         │
├─────────────────────────────────────────────────────────────┤
│ • fieldCustomizer.normalizeAllFields(modelName, data)      │
│ • Trim whitespace                                           │
│ • Transform case (uppercase/lowercase)                      │
│ • Convert types (string → boolean, string → Date)          │
│ • Apply custom normalizers                                  │
│                                                             │
│ Result: ctx.data = normalizedData                          │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 3. VALIDATE FIELDS (Field System)                          │
├─────────────────────────────────────────────────────────────┤
│ • fieldCustomizer.validateAllFields(modelName, data)       │
│ • Check required fields                                     │
│ • Check field constraints (min/max length, pattern)        │
│ • Check field types                                         │
│ • Run widget validators                                     │
│                                                             │
│ If invalid: throw ValidationError, stop pipeline           │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 4. AUTHORIZE                                                │
├─────────────────────────────────────────────────────────────┤
│ • permissionEngine.check('create', modelName, user)        │
│                                                             │
│ If unauthorized: throw PermissionError, stop pipeline      │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 5. MODEL-LEVEL VALIDATION (Future - Phase 3)               │
├─────────────────────────────────────────────────────────────┤
│ • Cross-field validation                                    │
│   - startDate < endDate                                     │
│   - password === confirmPassword                            │
│ • Business rule validation                                  │
│   - Stock cannot be negative                                │
│   - Price must be > 0                                       │
│ • Async validation                                          │
│   - Email uniqueness check                                  │
│   - Foreign key existence check                             │
│   - External API validation                                 │
│                                                             │
│ If invalid: throw ValidationError, stop pipeline           │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 6. BEFORE CREATE HOOK                                       │
├─────────────────────────────────────────────────────────────┤
│ • hookManager.execute('beforeCreate', ctx)                 │
│ • Custom business logic                                     │
│   - Hash password                                           │
│   - Generate slug                                           │
│   - Set default values                                      │
│   - Derive fields                                           │
│ • Hook can modify ctx.data                                  │
│                                                             │
│ If hook throws: stop pipeline                               │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 7. BUILD QUERY                                              │
├─────────────────────────────────────────────────────────────┤
│ • queryBuilder.buildCreate(modelName, data)                │
│ • Construct ORM-specific query                              │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 8. EXECUTE (Persist to Database)                           │
├─────────────────────────────────────────────────────────────┤
│ • adapter.create(model, data)                              │
│ • Database INSERT operation                                 │
│                                                             │
│ Result: ctx.result = createdRecord                         │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 9. AFTER CREATE HOOK                                        │
├─────────────────────────────────────────────────────────────┤
│ • hookManager.execute('afterCreate', ctx)                  │
│ • Side effects only (NO database mutations)                 │
│   - Send welcome email                                      │
│   - Update search index                                     │
│   - Trigger webhooks                                        │
│   - Log audit trail                                         │
│ • Hook can modify ctx.result (response only)               │
│                                                             │
│ If hook throws: log error, continue (already persisted)    │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 10. TRANSFORM                                               │
├─────────────────────────────────────────────────────────────┤
│ • Format response                                           │
│ • Remove hidden fields                                      │
│ • Apply field labels                                        │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 11. RESPOND                                                 │
├─────────────────────────────────────────────────────────────┤
│ • Return formatted result                                   │
│ • HTTP 201 Created                                          │
└─────────────────────────────────────────────────────────────┘
```

### UPDATE Operation

```
┌─────────────────────────────────────────────────────────────┐
│ 1. VALIDATE REQUEST                                         │
├─────────────────────────────────────────────────────────────┤
│ • Parse request body                                        │
│ • Check ID is provided                                      │
│ • Check field types are correct                             │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 2. NORMALIZE FIELDS (Field System)                         │
├─────────────────────────────────────────────────────────────┤
│ • fieldCustomizer.normalizeAllFields(modelName, data)      │
│ • Same as CREATE                                            │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 3. VALIDATE FIELDS (Field System)                          │
├─────────────────────────────────────────────────────────────┤
│ • fieldCustomizer.validateAllFields(modelName, data)       │
│ • Same as CREATE                                            │
│ • Skip validation for readonly fields                       │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 4. AUTHORIZE                                                │
├─────────────────────────────────────────────────────────────┤
│ • permissionEngine.check('update', modelName, user, id)    │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 5. MODEL-LEVEL VALIDATION (Future - Phase 3)               │
├─────────────────────────────────────────────────────────────┤
│ • Same as CREATE                                            │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 6. BEFORE UPDATE HOOK                                       │
├─────────────────────────────────────────────────────────────┤
│ • hookManager.execute('beforeUpdate', ctx)                 │
│ • Custom business logic                                     │
│ • Hook receives: id, data, existingRecord                   │
│ • Hook can modify ctx.data                                  │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 7. BUILD QUERY                                              │
├─────────────────────────────────────────────────────────────┤
│ • queryBuilder.buildUpdate(modelName, id, data)            │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 8. EXECUTE (Persist to Database)                           │
├─────────────────────────────────────────────────────────────┤
│ • adapter.update(model, id, data)                          │
│ • Database UPDATE operation                                 │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 9. AFTER UPDATE HOOK                                        │
├─────────────────────────────────────────────────────────────┤
│ • hookManager.execute('afterUpdate', ctx)                  │
│ • Side effects only                                         │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 10. TRANSFORM & RESPOND                                     │
└─────────────────────────────────────────────────────────────┘
```

### DELETE Operation

```
┌─────────────────────────────────────────────────────────────┐
│ 1. VALIDATE REQUEST                                         │
├─────────────────────────────────────────────────────────────┤
│ • Check ID is provided                                      │
│ • Check ID is valid                                         │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 2. AUTHORIZE                                                │
├─────────────────────────────────────────────────────────────┤
│ • permissionEngine.check('delete', modelName, user, id)    │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 3. BEFORE DELETE HOOK                                       │
├─────────────────────────────────────────────────────────────┤
│ • hookManager.execute('beforeDelete', ctx)                 │
│ • Validation logic                                          │
│   - Prevent deletion of last admin                          │
│   - Check for dependent records                             │
│ • Hook can throw to prevent deletion                        │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 4. BUILD QUERY                                              │
├─────────────────────────────────────────────────────────────┤
│ • queryBuilder.buildDelete(modelName, id)                  │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 5. EXECUTE (Persist to Database)                           │
├─────────────────────────────────────────────────────────────┤
│ • adapter.delete(model, id)                                │
│ • Database DELETE operation                                 │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 6. AFTER DELETE HOOK                                        │
├─────────────────────────────────────────────────────────────┤
│ • hookManager.execute('afterDelete', ctx)                  │
│ • Cleanup side effects                                      │
│   - Delete related files                                    │
│   - Clear cache                                             │
│   - Update search index                                     │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 7. TRANSFORM & RESPOND                                      │
└─────────────────────────────────────────────────────────────┘
```

### BULK DELETE Operation

```
┌─────────────────────────────────────────────────────────────┐
│ 1. VALIDATE REQUEST                                         │
├─────────────────────────────────────────────────────────────┤
│ • Check IDs array is provided                               │
│ • Check IDs are valid                                       │
│ • Check bulk operation limit (max 1000 records)            │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 2. AUTHORIZE                                                │
├─────────────────────────────────────────────────────────────┤
│ • permissionEngine.check('delete', modelName, user)        │
│ • Check bulk delete permission                              │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 3. BEFORE BULK DELETE HOOK (Future - Phase 3)              │
├─────────────────────────────────────────────────────────────┤
│ • hookManager.execute('beforeBulkDelete', ctx)             │
│ • Validation logic for bulk operation                       │
│ • Hook receives: ids array                                  │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 4. ITERATE RECORDS                                          │
├─────────────────────────────────────────────────────────────┤
│ FOR EACH ID:                                                │
│   • Run beforeDelete hook (individual)                      │
│   • Delete record                                           │
│   • Run afterDelete hook (individual)                       │
│   • Collect results                                         │
│                                                             │
│ Note: No transaction in Phase 2                             │
│ Transaction support in Phase 3                              │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 5. AFTER BULK DELETE HOOK (Future - Phase 3)               │
├─────────────────────────────────────────────────────────────┤
│ • hookManager.execute('afterBulkDelete', ctx)              │
│ • Cleanup side effects                                      │
│ • Hook receives: ids array, results                         │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 6. TRANSFORM & RESPOND                                      │
├─────────────────────────────────────────────────────────────┤
│ • Return: { deleted: count, errors: [] }                   │
└─────────────────────────────────────────────────────────────┘
```

### BULK UPDATE Operation

```
┌─────────────────────────────────────────────────────────────┐
│ 1. VALIDATE REQUEST                                         │
├─────────────────────────────────────────────────────────────┤
│ • Check IDs array is provided                               │
│ • Check data object is provided                             │
│ • Check bulk operation limit (max 1000 records)            │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 2. NORMALIZE FIELDS (Field System)                         │
├─────────────────────────────────────────────────────────────┤
│ • fieldCustomizer.normalizeAllFields(modelName, data)      │
│ • Normalize once for all records                            │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 3. VALIDATE FIELDS (Field System)                          │
├─────────────────────────────────────────────────────────────┤
│ • fieldCustomizer.validateAllFields(modelName, data)       │
│ • Validate once for all records                             │
│ • If invalid: stop before touching database                 │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 4. AUTHORIZE                                                │
├─────────────────────────────────────────────────────────────┤
│ • permissionEngine.check('update', modelName, user)        │
│ • Check bulk update permission                              │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 5. MODEL-LEVEL VALIDATION (Future - Phase 3)               │
├─────────────────────────────────────────────────────────────┤
│ • Validate data object                                      │
│ • Cross-field validation                                    │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 6. BEFORE BULK UPDATE HOOK (Future - Phase 3)              │
├─────────────────────────────────────────────────────────────┤
│ • hookManager.execute('beforeBulkUpdate', ctx)             │
│ • Hook receives: ids array, data                            │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 7. ITERATE RECORDS                                          │
├─────────────────────────────────────────────────────────────┤
│ FOR EACH ID:                                                │
│   • Run beforeUpdate hook (individual)                      │
│   • Update record with normalized data                      │
│   • Run afterUpdate hook (individual)                       │
│   • Collect results                                         │
│                                                             │
│ Note: No transaction in Phase 2                             │
│ Transaction support in Phase 3                              │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 8. AFTER BULK UPDATE HOOK (Future - Phase 3)               │
├─────────────────────────────────────────────────────────────┤
│ • hookManager.execute('afterBulkUpdate', ctx)              │
│ • Hook receives: ids array, data, results                   │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ 9. TRANSFORM & RESPOND                                      │
├─────────────────────────────────────────────────────────────┤
│ • Return: { updated: count, errors: [] }                   │
└─────────────────────────────────────────────────────────────┘
```

---

## Async Validation Support

### Current State (Phase 2)
- Field validation is **synchronous**
- Widget `validate()` returns `{ valid, errors }` immediately

### Future State (Phase 3)
- Field validation will support **async**
- Widget `validate()` can return `Promise<{ valid, errors }>`
- FieldCustomizer will handle async pipeline

### Design for Async

```javascript
// Widget with async validation
const EmailWidget = {
  async validate(value, options = {}) {
    const errors = [];

    // Sync validation
    if (options.required && !value) {
      errors.push('Email is required');
    }

    // Async validation
    if (value) {
      const exists = await checkEmailExists(value);
      if (exists) {
        errors.push('Email already exists');
      }
    }

    return { valid: errors.length === 0, errors };
  }
};

// FieldCustomizer handles both sync and async
async validateField(modelName, fieldName, value) {
  const fieldConfig = this.getFieldConfig(modelName, fieldName);
  const widget = this.widgetRegistry.get(fieldConfig.widget);
  
  // Support both sync and async
  const result = await widget.validate(value, fieldConfig.options || {});
  return result;
}
```

### Migration Path
1. Phase 2: All validation is sync
2. Phase 3: Add async support
3. Backward compatible: Sync validators still work

---

## Field-Level Hooks (Future - Phase 3)

### Motivation
- Custom auditing per field
- Encryption before save
- Auto-slug generation
- Derived fields

### Design

```javascript
configManager.setConfig('User', {
  fields: {
    password: {
      widget: 'text',
      hooks: {
        beforeValidate: async (value) => {
          // Check password strength
          return value;
        },
        beforeNormalize: async (value) => {
          // Hash password
          return await bcrypt.hash(value, 10);
        }
      }
    },
    slug: {
      widget: 'text',
      hooks: {
        beforeNormalize: async (value, allData) => {
          // Auto-generate slug from title
          return slugify(allData.title);
        }
      }
    }
  }
});
```

### Execution Order
```
1. Field normalization
   ├─ beforeNormalize hook (per field)
   ├─ Widget normalize
   └─ afterNormalize hook (per field)

2. Field validation
   ├─ beforeValidate hook (per field)
   ├─ Widget validate
   └─ afterValidate hook (per field)
```

---

## Cross-Field Validation (Future - Phase 3)

### Motivation
- `startDate` must be before `endDate`
- `password` must match `confirmPassword`
- `minPrice` must be less than `maxPrice`

### Design

```javascript
configManager.setConfig('Event', {
  validators: [
    {
      name: 'dateRange',
      validate: async (data) => {
        if (data.startDate >= data.endDate) {
          return {
            valid: false,
            errors: {
              endDate: ['End date must be after start date']
            }
          };
        }
        return { valid: true, errors: {} };
      }
    }
  ]
});
```

### Execution Order
```
1. Normalize all fields
2. Validate individual fields
3. Run model-level validators  ← Cross-field validation
4. Run beforeCreate/Update hook
5. Persist to database
```

---

## Error Handling Strategy

### Validation Errors
- Stop pipeline immediately
- Return detailed error messages
- HTTP 400 Bad Request

### Authorization Errors
- Stop pipeline immediately
- Return generic error message (security)
- HTTP 403 Forbidden

### Hook Errors
- **Before hooks**: Stop pipeline, rollback
- **After hooks**: Log error, continue (already persisted)

### Database Errors
- Catch and wrap in framework error
- Return user-friendly message
- HTTP 500 Internal Server Error

---

## Performance Considerations

### Bulk Operations
- Limit: 1000 records per operation
- No transactions in Phase 2
- Transactions in Phase 3

### Async Validation
- Parallel validation where possible
- Timeout for external API calls
- Cache validation results

### Field Normalization
- Normalize once, apply to all bulk records
- Avoid redundant transformations

---

## Phase 2 Implementation Plan

### Week 6: Bulk Actions

**What to implement**:
1. BulkActionHandler
   - Handles bulk delete
   - Handles bulk update
   - Integrates with field normalization
   - Integrates with field validation
   - Integrates with hooks

2. BulkActionRegistry
   - Registers custom bulk actions
   - Validates bulk action structure

**What to defer to Phase 3**:
- Transactions
- Async field validation
- Field-level hooks
- Cross-field validation
- Bulk-specific hooks (beforeBulkDelete, etc.)

---

## Summary

### Lifecycle Order (Locked)

```
CREATE/UPDATE:
1. Validate Request
2. Normalize Fields      ← Field System
3. Validate Fields       ← Field System
4. Authorize
5. Model Validation      ← Future (Phase 3)
6. Before Hook
7. Build Query
8. Execute (Persist)
9. After Hook
10. Transform
11. Respond

DELETE:
1. Validate Request
2. Authorize
3. Before Hook
4. Build Query
5. Execute (Persist)
6. After Hook
7. Transform
8. Respond

BULK DELETE:
1. Validate Request
2. Authorize
3. Before Bulk Hook      ← Future (Phase 3)
4. Iterate (individual hooks + delete)
5. After Bulk Hook       ← Future (Phase 3)
6. Transform
7. Respond

BULK UPDATE:
1. Validate Request
2. Normalize Fields      ← Field System (once)
3. Validate Fields       ← Field System (once)
4. Authorize
5. Model Validation      ← Future (Phase 3)
6. Before Bulk Hook      ← Future (Phase 3)
7. Iterate (individual hooks + update)
8. After Bulk Hook       ← Future (Phase 3)
9. Transform
10. Respond
```

### Key Decisions

1. ✅ **Full CRUD orchestration framework** (not just rendering)
2. ✅ **Async-first design** (all stages support Promises)
3. ✅ **Fail fast** (validation before persistence)
4. ✅ **Predictable order** (same stages for all operations)
5. ✅ **Field system integration** (normalization + validation)
6. ⏳ **Async validation** (Phase 3)
7. ⏳ **Field-level hooks** (Phase 3)
8. ⏳ **Cross-field validation** (Phase 3)
9. ⏳ **Transactions** (Phase 3)

---

**Status**: 🔒 **LOCKED** - This specification is locked for Phase 2 implementation.

**Next Action**: Implement BulkActionHandler and BulkActionRegistry following this lifecycle.

