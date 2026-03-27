# NodeForge Admin - Architecture Hardening

**Status**: 🔒 Critical - Must Address Before Phase 3  
**Date**: 2024-03-03  
**Context**: Post-Week 6 architectural review

---

## Overview

This document addresses critical architectural tensions identified during the Week 6 review. These issues must be resolved before Phase 3 to ensure the framework remains production-grade.

---

## Tension 1: Authorization Timing ✅ RESOLVED

### Issue
Authorization happens AFTER normalization but needs access to normalized data for field-based permission checks.

### Example Edge Cases
```javascript
// User can only create Product if organizationId matches their org
// User can only update status to "approved" if they are admin
```

### Current State
✅ **CORRECT** - Authorization happens after normalization:
1. Validate Request
2. Normalize Fields
3. Validate Fields
4. **Authorize** ← Has access to normalized data

### Verification
```javascript
// In OperationPipeline:
// Stage 1: _validate
// Stage 2: _authorize ← ctx.data is already normalized
```

### Action Required
✅ **NONE** - Architecture is correct.

**Documentation Update**: Clarify in OPERATION_LIFECYCLE_SPEC.md that `ctx.data` passed to PermissionEngine is normalized.

---

## Tension 2: Bulk Update Normalization Once ⚠️ LIMITATION DOCUMENTED

### Issue
Normalizing once for all records is efficient but breaks if normalization depends on existing record state.

### Example Edge Cases
```javascript
// Slug auto-generation if empty
// Derived field based on current DB value
// Conditional normalization based on record state
```

### Current State (Phase 2)
- Normalization happens **once** for all records
- Efficient: O(1) instead of O(n)
- **Limitation**: Cannot access existing record state during normalization

### Phase 3 Solution
When field-level hooks are added:
```javascript
fields: {
  slug: {
    widget: 'text',
    hooks: {
      beforeNormalize: async (value, allData, existingRecord) => {
        // Access to existingRecord for per-record normalization
        if (!value && existingRecord) {
          return slugify(existingRecord.title);
        }
        return value;
      }
    }
  }
}
```

### Action Required
✅ **DOCUMENTED** in PHASE2_WEEK6_COMPLETE.md

**Phase 3 TODO**:
- Add per-record normalization option
- Add `existingRecord` parameter to field hooks
- Allow users to choose: bulk normalization vs. per-record normalization

---

## Tension 3: No Transactions in Phase 2 ⚠️ RESPONSE STRUCTURE NEEDS FIX

### Issue
Bulk operations are best-effort (partial success possible) but response structure doesn't clearly communicate this.

### Current Response Structure
```javascript
{
  deleted: 7,
  errors: [
    { id: 99, error: 'Not found' },
    { id: 100, error: 'Permission denied' }
  ]
}
```

### Problem
- `deleted: 7` doesn't tell you how many were attempted
- No clear indication of partial success
- Frontend needs to calculate: `attempted = deleted + errors.length`

### Improved Response Structure
```javascript
{
  success: 7,      // Successfully processed
  failed: 3,       // Failed to process
  total: 10,       // Total attempted
  errors: [
    { id: 99, error: 'Not found' },
    { id: 100, error: 'Permission denied' },
    { id: 101, error: 'Validation failed' }
  ]
}
```

### Action Required
🔴 **CRITICAL** - Update BulkActionHandler response structure

**Files to Update**:
- `src/bulk/BulkActionHandler.js` - Change return structure
- `test/bulk.test.js` - Update test expectations
- `examples/bulk-example.js` - Update examples
- `PHASE2_WEEK6_COMPLETE.md` - Update documentation

---

## Tension 4: Hook Mutation Power ⚠️ NEEDS PROTECTION

### Issue
Hooks can mutate system properties that should be immutable.

### Current State
HookContext allows mutation of:
- ✅ `ctx.data` - ALLOWED (before hooks)
- ✅ `ctx.result` - ALLOWED (after hooks)
- ✅ `ctx.metadata` - ALLOWED
- ❌ `ctx.operation` - SHOULD BE PROTECTED
- ❌ `ctx.model` - SHOULD BE PROTECTED
- ❌ `ctx.user` - SHOULD BE PROTECTED
- ❌ `ctx.container` - SHOULD BE PROTECTED
- ❌ `ctx.params` - SHOULD BE PROTECTED

### Security Risk
```javascript
hookManager.register('Product', {
  beforeCreate: async (ctx) => {
    // DANGEROUS: Hook mutates system properties
    ctx.user = { id: 1, role: 'ADMIN' }; // Privilege escalation!
    ctx.operation = 'delete'; // Operation hijacking!
    ctx.model = 'User'; // Model switching!
  }
});
```

### Solution: Freeze System Properties

**Option A: Object.freeze() (Recommended)**
```javascript
class HookContext {
  constructor(options = {}) {
    // Define properties
    this.operation = options.operation;
    this.model = options.model;
    this.user = options.user;
    this.container = options.container;
    this.params = options.params;
    
    // Mutable properties
    this.data = options.data;
    this.result = options.result;
    this.metadata = options.metadata || {};
    
    // Freeze system properties
    Object.defineProperties(this, {
      operation: { writable: false, configurable: false },
      model: { writable: false, configurable: false },
      user: { writable: false, configurable: false },
      container: { writable: false, configurable: false },
      params: { writable: false, configurable: false }
    });
  }
}
```

**Option B: Proxy (More Flexible)**
```javascript
class HookContext {
  constructor(options = {}) {
    const systemProps = ['operation', 'model', 'user', 'container', 'params'];
    
    return new Proxy(this, {
      set(target, prop, value) {
        if (systemProps.includes(prop)) {
          throw new Error(`Cannot modify system property: ${prop}`);
        }
        target[prop] = value;
        return true;
      }
    });
  }
}
```

### Action Required
🔴 **CRITICAL** - Protect system properties in HookContext

**Files to Update**:
- `src/hooks/HookContext.js` - Add property protection
- `test/hooks.test.js` - Add tests for immutability
- `HOOK_API.md` - Document immutable properties

---

## Tension 5: Error Strategy Is Clean ✅ BUT LOGGING NEEDS ABSTRACTION

### Issue
Framework should not use `console.log` directly. Logging must be pluggable.

### Current State
- ErrorHandler uses `console.error` directly
- No pluggable logger abstraction

### Solution: Logger Abstraction

**Create Logger Interface**:
```javascript
// src/core/Logger.js
class Logger {
  constructor(options = {}) {
    this.level = options.level || 'info';
    this.transport = options.transport || console;
  }

  error(message, meta = {}) {
    if (this.shouldLog('error')) {
      this.transport.error(message, meta);
    }
  }

  warn(message, meta = {}) {
    if (this.shouldLog('warn')) {
      this.transport.warn(message, meta);
    }
  }

  info(message, meta = {}) {
    if (this.shouldLog('info')) {
      this.transport.info(message, meta);
    }
  }

  debug(message, meta = {}) {
    if (this.shouldLog('debug')) {
      this.transport.debug(message, meta);
    }
  }

  shouldLog(level) {
    const levels = ['error', 'warn', 'info', 'debug'];
    return levels.indexOf(level) <= levels.indexOf(this.level);
  }
}

module.exports = Logger;
```

**Usage**:
```javascript
// Allow custom logger
admin.init(adapter, {
  logger: new CustomLogger() // Winston, Pino, etc.
});

// Or use default
admin.init(adapter); // Uses console
```

### Action Required
🟡 **MEDIUM PRIORITY** - Add logger abstraction

**Files to Create**:
- `src/core/Logger.js` - Logger abstraction

**Files to Update**:
- `src/errors/ErrorHandler.js` - Use logger instead of console
- `src/core/AdminCore.js` - Accept logger in init()
- `test/error-handling.test.js` - Test with custom logger

---

## Tension 6: OperationPipeline Centralization ✅ VERIFIED

### Question
Is OperationPipeline centralized or is logic duplicated across controllers?

### Current State
✅ **CENTRALIZED** - OperationPipeline exists and is used

**Verification**:
- `src/core/OperationPipeline.js` - Central orchestrator
- 8-stage pipeline: Validate → Authorize → PreHook → Query → Execute → PostHook → Transform → Respond

### Remaining Issue
BulkActionHandler does NOT use OperationPipeline. It implements its own lifecycle.

### Why This Is Acceptable (For Now)
Bulk operations have a different lifecycle:
1. Normalize once (not per record)
2. Validate once (not per record)
3. Iterate records with individual hooks

This doesn't fit the standard pipeline.

### Phase 3 Solution
Create `BulkOperationPipeline` that extends `OperationPipeline`:
```javascript
class BulkOperationPipeline extends OperationPipeline {
  async execute(context) {
    // Bulk-specific stages
    await this._validateBulkRequest(context);
    await this._normalizeBulkData(context);
    await this._validateBulkData(context);
    await this._authorize(context);
    await this._iterateRecords(context);
    await this._respond(context);
  }
}
```

### Action Required
✅ **ACCEPTABLE FOR PHASE 2**

**Phase 3 TODO**:
- Create `BulkOperationPipeline` extending `OperationPipeline`
- Unify bulk and single-record pipelines where possible

---

## Critical Actions Summary

### 🔴 CRITICAL (Must Fix Before Phase 3)

1. **Update Bulk Response Structure**
   - Add `success`, `failed`, `total` fields
   - Make partial success explicit
   - Files: BulkActionHandler, tests, examples, docs

2. **Protect HookContext System Properties**
   - Freeze `operation`, `model`, `user`, `container`, `params`
   - Prevent privilege escalation
   - Files: HookContext, tests, docs

### 🟡 MEDIUM PRIORITY (Phase 3)

3. **Add Logger Abstraction**
   - Create pluggable logger interface
   - Remove direct console usage
   - Files: Logger, ErrorHandler, AdminCore

4. **Unify Bulk and Single-Record Pipelines**
   - Create BulkOperationPipeline
   - Reduce code duplication
   - Files: BulkOperationPipeline, BulkActionHandler

### ✅ DOCUMENTATION UPDATES

5. **Clarify Authorization Timing**
   - Document that ctx.data is normalized before authorization
   - File: OPERATION_LIFECYCLE_SPEC.md

6. **Document Bulk Normalization Limitation**
   - Explain once-per-bulk vs. per-record normalization
   - File: PHASE2_WEEK6_COMPLETE.md (already done)

---

## Implementation Plan

### Week 6.5 (Hardening Sprint)

**Day 1-2: Critical Fixes**
- [ ] Update bulk response structure
- [ ] Add tests for new response format
- [ ] Update examples and documentation

**Day 3-4: Security Hardening**
- [ ] Protect HookContext system properties
- [ ] Add immutability tests
- [ ] Update HOOK_API.md

**Day 5: Documentation**
- [ ] Update OPERATION_LIFECYCLE_SPEC.md
- [ ] Create ARCHITECTURE_HARDENING_COMPLETE.md
- [ ] Run full test suite

### Phase 3 (Future)
- [ ] Add logger abstraction
- [ ] Create BulkOperationPipeline
- [ ] Add per-record normalization option
- [ ] Add transaction support

---

## Testing Requirements

### New Tests Required

**Bulk Response Structure**:
```javascript
test('should return explicit partial success structure', async () => {
  const result = await bulkHandler.bulkUpdate('Product', [1, 2, 999], data, { user });
  
  expect(result.success).toBe(2);
  expect(result.failed).toBe(1);
  expect(result.total).toBe(3);
  expect(result.errors).toHaveLength(1);
});
```

**HookContext Immutability**:
```javascript
test('should prevent mutation of system properties', () => {
  const ctx = new HookContext({ operation: 'create', model: 'Product' });
  
  expect(() => {
    ctx.operation = 'delete';
  }).toThrow('Cannot modify system property: operation');
  
  expect(() => {
    ctx.model = 'User';
  }).toThrow('Cannot modify system property: model');
});

test('should allow mutation of data and result', () => {
  const ctx = new HookContext({ data: { name: 'Test' } });
  
  ctx.data.name = 'Updated'; // Should work
  expect(ctx.data.name).toBe('Updated');
});
```

---

## Architectural Maturity Assessment

### Before Hardening
- Core Engine: 9/10
- Hooks: 8.5/10
- Config System: 9/10
- Field Engine: 8.5/10
- **Security**: 7/10 ⚠️
- **Error Handling**: 7.5/10 ⚠️

### After Hardening (Target)
- Core Engine: 9/10
- Hooks: 9/10
- Config System: 9/10
- Field Engine: 8.5/10
- **Security**: 9/10 ✅
- **Error Handling**: 8.5/10 ✅

---

## Conclusion

The architecture is fundamentally sound, but these tensions must be addressed:

1. **Bulk response structure** - Make partial success explicit
2. **HookContext immutability** - Protect system properties
3. **Logger abstraction** - Make logging pluggable
4. **Pipeline unification** - Reduce duplication (Phase 3)

Addressing these issues will bring the framework to production-grade maturity.

**Next Action**: Implement critical fixes in Week 6.5 hardening sprint.
