# Phase 3 Performance Optimization Stubs

**Status**: ✅ **STUBS IMPLEMENTED**  
**Date**: 2024-03-03  
**Context**: Quick wins to prepare for Phase 3 performance optimizations

---

## Overview

While Phase 3 will implement full performance optimizations, we've added stubs and options now to:
1. Define the API surface for future optimizations
2. Allow adapters to override with optimized implementations
3. Provide clear error messages for unimplemented features
4. Enable testing of strategy validation logic

---

## Changes Implemented

### 1. BaseORMAdapter - Batch Operation Stubs

**File**: `src/adapters/orm/BaseORMAdapter.js`

Added Phase 3 optimization stubs with default N-query implementations:

```javascript
/**
 * Batch delete multiple records (Phase 3 optimization)
 * 
 * Default implementation uses N queries. Adapters should override with
 * optimized single-query implementation (e.g., DELETE WHERE id IN (...))
 */
async batchDelete(model, ids) {
  // Default: N queries (Phase 2 behavior)
  // Override in adapter for single query optimization
  let deleted = 0;
  for (const id of ids) {
    const success = await this.delete(model, id);
    if (success) deleted++;
  }
  return deleted;
}

/**
 * Batch update multiple records (Phase 3 optimization)
 */
async batchUpdate(model, ids, data) {
  // Default: N queries (Phase 2 behavior)
  // Override in adapter for single query optimization
  let updated = 0;
  for (const id of ids) {
    await this.update(model, id, data);
    updated++;
  }
  return updated;
}

/**
 * Batch find multiple records by IDs (Phase 3 optimization)
 */
async batchFind(model, ids) {
  // Default: N queries (Phase 2 behavior)
  // Override in adapter for single query optimization
  const records = [];
  for (const id of ids) {
    const record = await this.findById(model, id);
    if (record) records.push(record);
  }
  return records;
}
```

**Benefits**:
- Adapters can override for optimized implementations
- Default behavior matches Phase 2 (no breaking changes)
- Clear JSDoc comments explain optimization opportunity
- API surface is defined for Phase 3

### 2. BaseORMAdapter - Transaction Support Stubs

**File**: `src/adapters/orm/BaseORMAdapter.js`

Added transaction API stubs that throw clear errors:

```javascript
/**
 * Begin a new transaction (Phase 3)
 * @throws {Error} If transactions are not supported by this adapter
 */
async beginTransaction() {
  throw new Error(
    `Transactions are not supported by ${this.constructor.name}. ` +
    'Override beginTransaction() to add support.'
  );
}

/**
 * Commit a transaction (Phase 3)
 */
async commitTransaction(transaction) {
  throw new Error(
    `Transactions are not supported by ${this.constructor.name}. ` +
    'Override commitTransaction() to add support.'
  );
}

/**
 * Rollback a transaction (Phase 3)
 */
async rollbackTransaction(transaction) {
  throw new Error(
    `Transactions are not supported by ${this.constructor.name}. ` +
    'Override rollbackTransaction() to add support.'
  );
}

/**
 * Execute callback within a transaction (Phase 3)
 * 
 * Convenience wrapper that handles transaction lifecycle:
 * - Begin transaction
 * - Execute callback
 * - Commit on success
 * - Rollback on error
 */
async inTransaction(callback) {
  const transaction = await this.beginTransaction();
  try {
    const result = await callback(transaction);
    await this.commitTransaction(transaction);
    return result;
  } catch (error) {
    await this.rollbackTransaction(transaction);
    throw error;
  }
}
```

**Benefits**:
- Clear error messages guide adapter implementers
- Transaction lifecycle wrapper is ready to use
- API surface is defined for Phase 3
- No breaking changes (throws error if called)

### 3. BulkActionHandler - Hook Strategy Option

**File**: `src/bulk/BulkActionHandler.js`

Added `hookStrategy` option with validation:

```javascript
/**
 * @param {Object} context - Request context (user, hookStrategy, etc.)
 * @param {string} [context.hookStrategy='individual'] - Hook execution strategy:
 *   - 'individual': Execute hooks per record (Phase 2 - current)
 *   - 'batch': Execute bulk-level hooks only (Phase 3 - not yet implemented)
 *   - 'hybrid': Batch operation with sample hooks (Phase 3 - not yet implemented)
 */
async bulkDelete(modelName, ids, context = {}) {
  // Validate hook strategy (Phase 3 preparation)
  const hookStrategy = context.hookStrategy || 'individual';
  if (!['individual', 'batch', 'hybrid'].includes(hookStrategy)) {
    throw new ValidationError(
      `Invalid hookStrategy: ${hookStrategy}. Must be 'individual', 'batch', or 'hybrid'`
    );
  }

  // Phase 2: Only 'individual' strategy is implemented
  if (hookStrategy !== 'individual') {
    throw new ValidationError(
      `Hook strategy '${hookStrategy}' is not yet implemented. ` +
      'Only "individual" is supported in Phase 2. ' +
      'Batch and hybrid strategies will be available in Phase 3.'
    );
  }
  
  // ... rest of implementation
}
```

**Benefits**:
- API surface is defined for Phase 3
- Clear error messages for unimplemented strategies
- Defaults to 'individual' (Phase 2 behavior)
- No breaking changes (backward compatible)

---

## Test Coverage

### New Tests Added

**File**: `test/bulk.test.js`

Added 6 new tests for hook strategy validation:

```javascript
describe('Hook Strategy Validation (Phase 3 Preparation)', () => {
  test('should accept valid hookStrategy: individual')
  test('should reject invalid hookStrategy')
  test('should reject batch strategy (not yet implemented)')
  test('should reject hybrid strategy (not yet implemented)')
  test('should default to individual strategy when not specified')
  test('should validate hookStrategy for bulkUpdate')
});
```

**Test Results**: ✅ All 261 tests passing (up from 255)

---

## API Documentation

### Hook Strategy Option

**Usage**:
```javascript
// Phase 2 (current) - Individual hooks per record
await bulkHandler.bulkDelete('Product', ids, {
  user,
  hookStrategy: 'individual' // Default
});

// Phase 3 (future) - Bulk-level hooks only
await bulkHandler.bulkDelete('Product', ids, {
  user,
  hookStrategy: 'batch' // Not yet implemented
});

// Phase 3 (future) - Hybrid approach
await bulkHandler.bulkDelete('Product', ids, {
  user,
  hookStrategy: 'hybrid' // Not yet implemented
});
```

### Batch Operations

**Usage** (Phase 3):
```javascript
// Adapter can override for optimization
class SequelizeAdapter extends BaseORMAdapter {
  async batchDelete(model, ids) {
    // Single query: DELETE FROM products WHERE id IN (1,2,3,...)
    const result = await model.destroy({
      where: { id: ids }
    });
    return result;
  }
}
```

### Transactions

**Usage** (Phase 3):
```javascript
// Adapter can implement transaction support
class SequelizeAdapter extends BaseORMAdapter {
  async beginTransaction() {
    return await this.ormInstance.transaction();
  }

  async commitTransaction(transaction) {
    return await transaction.commit();
  }

  async rollbackTransaction(transaction) {
    return await transaction.rollback();
  }
}

// Then use in bulk operations
await bulkHandler.bulkDelete('Product', ids, {
  user,
  transaction: true // Phase 3 feature
});
```

---

## Performance Impact

### Current State (Phase 2)

| Operation | Records | Queries | Time (est) |
|-----------|---------|---------|------------|
| Bulk Delete | 100 | 300 | ~1s |
| Bulk Delete | 1000 | 3000 | ~10s |

### Phase 3 Target (With Optimizations)

| Operation | Records | Queries | Time (est) | Improvement |
|-----------|---------|---------|------------|-------------|
| Bulk Delete (batch) | 100 | 1 | ~200ms | 5x |
| Bulk Delete (batch) | 1000 | 1 | ~1s | 10x |

---

## Migration Path

### For Framework Users

**No changes required**. All stubs are backward compatible:
- Default behavior matches Phase 2
- New options are optional
- Clear error messages if Phase 3 features are used

### For Adapter Implementers

**Optional optimizations available**:
1. Override `batchDelete`, `batchUpdate`, `batchFind` for performance
2. Implement transaction methods for atomicity
3. No breaking changes - default implementations work

### For Phase 3 Implementation

**Clear path forward**:
1. Implement bulk-level hooks in HookManager
2. Implement hook strategy logic in BulkActionHandler
3. Implement optimized batch operations in SequelizeAdapter
4. Implement transaction support in SequelizeAdapter
5. Update tests to verify optimizations

---

## Limitations Documented

### Phase 2 Limitations

1. **Hook Strategy**: Only 'individual' strategy works
   - 'batch' and 'hybrid' throw clear errors
   - Will be implemented in Phase 3

2. **Transactions**: Not supported
   - Transaction methods throw clear errors
   - Will be implemented in Phase 3

3. **Batch Operations**: Use N queries
   - Default implementations are not optimized
   - Adapters can override for optimization

### Phase 3 Roadmap

See `PHASE3_PERFORMANCE_RISKS.md` for detailed implementation plan.

---

## Files Modified

1. `src/adapters/orm/BaseORMAdapter.js`
   - Added batch operation stubs (3 methods)
   - Added transaction support stubs (4 methods)

2. `src/bulk/BulkActionHandler.js`
   - Added hookStrategy parameter to bulkDelete
   - Added hookStrategy parameter to bulkUpdate
   - Added validation for hookStrategy

3. `test/bulk.test.js`
   - Added 6 new tests for hook strategy validation

---

## Conclusion

✅ **Quick wins implemented**:
- API surface defined for Phase 3
- Clear error messages for unimplemented features
- Backward compatible (no breaking changes)
- Test coverage increased (255 → 261 tests)

✅ **Ready for Phase 3**:
- Batch operation API defined
- Transaction API defined
- Hook strategy API defined
- Clear migration path documented

**Next Steps**: Complete Phase 2 Week 7-8 (API Layer), then begin Phase 3 implementation.

**Status**: ✅ **STUBS COMPLETE** - Ready for Phase 3 optimization

