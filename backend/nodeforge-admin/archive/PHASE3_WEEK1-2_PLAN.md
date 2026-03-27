# Phase 3 Week 1-2: Batch Operations & Transactions

**Status**: 📋 Ready to Start  
**Priority**: 🔴 CRITICAL  
**Duration**: 2 weeks (10 working days)  
**Goal**: Implement batch operations and transaction support for 10-20x performance improvement

---

## Context: What's Already Done

### Phase 3 Preparation (Complete ✅)

From `PERFORMANCE_STUBS_COMPLETE.md`, we already have:

1. **Batch Operation Stubs in BaseORMAdapter** ✅
   - `batchDelete(model, ids)` - Default N-query implementation
   - `batchUpdate(model, ids, data)` - Default N-query implementation
   - `batchFind(model, ids)` - Default N-query implementation

2. **Transaction API Stubs in BaseORMAdapter** ✅
   - `beginTransaction()` - Throws error with clear message
   - `commitTransaction(transaction)` - Throws error with clear message
   - `rollbackTransaction(transaction)` - Throws error with clear message
   - `inTransaction(callback)` - Transaction lifecycle wrapper

3. **Hook Strategy Option in BulkActionHandler** ✅
   - `hookStrategy` parameter validated
   - Only 'individual' implemented (Phase 2)
   - 'batch' and 'hybrid' throw clear errors
   - 6 tests for strategy validation

### Current Performance Problem

**Example: Bulk Delete 1000 Records**
```javascript
// Current Phase 2 behavior (N+1 queries)
for (const id of ids) {
  await hookManager.execute('beforeDelete', { id });  // Query 1
  await adapter.delete(model, id);                    // Query 2  
  await hookManager.execute('afterDelete', { id });   // Query 3
}
// Total: 3000+ queries for 1000 records = ~10 seconds
```

**Target Phase 3 behavior (Batch queries)**
```javascript
// Phase 3 with batch operations
await hookManager.execute('beforeBulkDelete', { ids });  // Query 1
await adapter.batchDelete(model, ids);                   // Query 2 (single DELETE WHERE id IN (...))
await hookManager.execute('afterBulkDelete', { ids });   // Query 3
// Total: 3 queries for 1000 records = ~1 second (10x faster)
```

---

## Week 1: Batch Operations Implementation

### Day 1-2: Implement Batch Operations in SequelizeAdapter

**File**: `src/adapters/orm/SequelizeAdapter.js`

**Tasks**:
- [ ] Override `batchDelete(model, ids)` with single-query implementation
- [ ] Override `batchUpdate(model, ids, data)` with single-query implementation
- [ ] Override `batchFind(model, ids)` with single-query implementation
- [ ] Add error handling for each method
- [ ] Add JSDoc comments

**Implementation**:

```javascript
/**
 * Batch delete multiple records (single query)
 * @param {Object} model - Sequelize model
 * @param {Array<number|string>} ids - Array of record IDs
 * @returns {Promise<number>} Number of deleted records
 */
async batchDelete(model, ids) {
  if (!ids || ids.length === 0) {
    return 0;
  }

  // Single query: DELETE FROM table WHERE id IN (1,2,3,...)
  const deleted = await model.destroy({
    where: {
      id: ids
    }
  });

  return deleted;
}

/**
 * Batch update multiple records (single query)
 * @param {Object} model - Sequelize model
 * @param {Array<number|string>} ids - Array of record IDs
 * @param {Object} data - Data to update
 * @returns {Promise<number>} Number of updated records
 */
async batchUpdate(model, ids, data) {
  if (!ids || ids.length === 0) {
    return 0;
  }

  // Single query: UPDATE table SET ... WHERE id IN (1,2,3,...)
  const [updated] = await model.update(data, {
    where: {
      id: ids
    }
  });

  return updated;
}

/**
 * Batch find multiple records by IDs (single query)
 * @param {Object} model - Sequelize model
 * @param {Array<number|string>} ids - Array of record IDs
 * @returns {Promise<Array>} Array of found records
 */
async batchFind(model, ids) {
  if (!ids || ids.length === 0) {
    return [];
  }

  // Single query: SELECT * FROM table WHERE id IN (1,2,3,...)
  const records = await model.findAll({
    where: {
      id: ids
    }
  });

  return records;
}
```

**Tests to Add** (`test/adapters.test.js` - new file):
- [ ] Test batchDelete with valid IDs
- [ ] Test batchDelete with empty array
- [ ] Test batchDelete with non-existent IDs
- [ ] Test batchUpdate with valid IDs
- [ ] Test batchUpdate with empty array
- [ ] Test batchFind with valid IDs
- [ ] Test batchFind with empty array
- [ ] Test batchFind returns correct records

**Expected**: 8 new tests

### Day 3-4: Add Bulk-Level Hooks to HookManager

**File**: `src/hooks/HookManager.js`

**Tasks**:
- [ ] Add support for bulk hook types (`beforeBulkDelete`, `afterBulkDelete`, etc.)
- [ ] Update `execute()` method to handle bulk hooks
- [ ] Create bulk hook context with aggregate data
- [ ] Add tests for bulk hooks

**New Hook Types**:
- `beforeBulkDelete` - Before bulk delete operation
- `afterBulkDelete` - After bulk delete operation
- `beforeBulkUpdate` - Before bulk update operation
- `afterBulkUpdate` - After bulk update operation

**Bulk Hook Context**:
```javascript
{
  operation: 'bulkDelete',
  model: 'Product',
  modelName: 'Product',
  ids: [1, 2, 3, ...],
  count: 100,
  user: { id: 1, role: 'ADMIN' },
  
  // Bulk-specific helper methods
  countRecords: async (filter) => {
    // Count records matching filter
    return await adapter.count(model, filter);
  },
  
  findRecords: async (filter) => {
    // Find records matching filter
    return await adapter.findAll(model, filter);
  }
}
```

**Implementation**:

```javascript
/**
 * Execute bulk-level hook
 * @param {string} hookType - Hook type (e.g., 'beforeBulkDelete')
 * @param {Object} context - Hook context
 */
async executeBulkHook(hookType, context) {
  const hooks = this.hooks.get(context.modelName);
  if (!hooks || !hooks[hookType]) {
    return; // No hook registered
  }

  const hook = hooks[hookType];
  
  // Create bulk hook context with helper methods
  const bulkContext = this.createBulkHookContext(context);
  
  // Execute hook
  await hook(bulkContext);
  
  // Allow hooks to modify context (but not system properties)
  if (bulkContext.data) {
    context.data = bulkContext.data;
  }
}

/**
 * Create bulk hook context with helper methods
 */
createBulkHookContext(context) {
  const adapter = this.container.resolve('ormAdapter');
  const modelRegistry = this.container.resolve('modelRegistry');
  const model = modelRegistry.getModel(context.modelName);
  
  return {
    operation: context.operation,
    model: context.modelName,
    modelName: context.modelName,
    ids: context.ids,
    count: context.ids.length,
    data: context.data,
    user: context.user,
    
    // Helper methods
    countRecords: async (filter) => {
      return await adapter.count(model, filter);
    },
    
    findRecords: async (filter) => {
      return await adapter.findAll(model, filter);
    }
  };
}
```

**Tests to Add** (`test/hooks.test.js`):
- [ ] Test beforeBulkDelete hook execution
- [ ] Test afterBulkDelete hook execution
- [ ] Test beforeBulkUpdate hook execution
- [ ] Test afterBulkUpdate hook execution
- [ ] Test bulk hook context has correct properties
- [ ] Test bulk hook helper methods work
- [ ] Test bulk hook can modify data
- [ ] Test bulk hook cannot modify system properties

**Expected**: 8 new tests

### Day 5: Implement 'batch' Hook Strategy in BulkActionHandler

**File**: `src/bulk/BulkActionHandler.js`

**Tasks**:
- [ ] Implement 'batch' strategy for `bulkDelete()`
- [ ] Implement 'batch' strategy for `bulkUpdate()`
- [ ] Use adapter batch operations
- [ ] Execute bulk-level hooks only
- [ ] Update tests

**Implementation**:

```javascript
async bulkDelete(modelName, ids, context = {}) {
  // ... existing validation ...

  const hookStrategy = context.hookStrategy || 'individual';
  
  if (hookStrategy === 'batch') {
    return await this._bulkDeleteBatch(modelName, ids, context);
  }
  
  // ... existing individual strategy ...
}

/**
 * Bulk delete with batch strategy (Phase 3)
 * Uses single-query batch operations and bulk-level hooks only
 */
async _bulkDeleteBatch(modelName, ids, context) {
  const modelRegistry = this.container.resolve('modelRegistry');
  const permissionEngine = this.container.resolve('permissionEngine');
  const hookManager = this.container.resolve('hookManager');
  const adapter = this.container.resolve('ormAdapter');
  const eventBus = this.container.resolve('eventBus');

  // Get model
  const model = modelRegistry.getModel(modelName);
  if (!model) {
    throw new ValidationError(`Model "${modelName}" not found`);
  }

  // Authorize
  const canDelete = await permissionEngine.can(context.user, 'delete', modelName);
  if (!canDelete) {
    throw new PermissionError(
      `User does not have permission to bulk delete ${modelName}`
    );
  }

  // Create bulk context
  const bulkContext = {
    operation: 'bulkDelete',
    model: modelName,
    modelName,
    ids,
    user: context.user,
    metadata: modelRegistry.getMetadata(modelName)
  };

  // Execute beforeBulkDelete hook
  await hookManager.executeBulkHook('beforeBulkDelete', bulkContext);

  // Emit event
  eventBus.emit('bulk.delete.start', { modelName, ids, context });

  // Execute batch delete (single query)
  const deleted = await adapter.batchDelete(model, ids);

  // Execute afterBulkDelete hook
  bulkContext.result = { deleted };
  await hookManager.executeBulkHook('afterBulkDelete', bulkContext);

  // Emit completion event
  const results = {
    success: deleted,
    failed: ids.length - deleted,
    total: ids.length,
    errors: []
  };
  
  eventBus.emit('bulk.delete.complete', { modelName, results });

  return results;
}
```

**Tests to Add** (`test/bulk.test.js`):
- [ ] Test batch strategy uses single query
- [ ] Test batch strategy executes bulk hooks
- [ ] Test batch strategy does not execute individual hooks
- [ ] Test batch strategy performance (mock timing)
- [ ] Test batch strategy with beforeBulkDelete hook
- [ ] Test batch strategy with afterBulkDelete hook

**Expected**: 6 new tests

---

## Week 2: Transaction Support Implementation

### Day 6-7: Implement Transaction Support in SequelizeAdapter

**File**: `src/adapters/orm/SequelizeAdapter.js`

**Tasks**:
- [ ] Override `beginTransaction()`
- [ ] Override `commitTransaction(transaction)`
- [ ] Override `rollbackTransaction(transaction)`
- [ ] Test transaction lifecycle
- [ ] Test rollback on error

**Implementation**:

```javascript
/**
 * Begin a new transaction
 * @returns {Promise<Object>} Sequelize transaction object
 */
async beginTransaction() {
  return await this.ormInstance.transaction();
}

/**
 * Commit a transaction
 * @param {Object} transaction - Sequelize transaction object
 * @returns {Promise<void>}
 */
async commitTransaction(transaction) {
  if (!transaction) {
    throw new Error('Transaction object is required');
  }
  await transaction.commit();
}

/**
 * Rollback a transaction
 * @param {Object} transaction - Sequelize transaction object
 * @returns {Promise<void>}
 */
async rollbackTransaction(transaction) {
  if (!transaction) {
    throw new Error('Transaction object is required');
  }
  await transaction.rollback();
}
```

**Tests to Add** (`test/transactions.test.js` - new file):
- [ ] Test beginTransaction returns transaction object
- [ ] Test commitTransaction commits changes
- [ ] Test rollbackTransaction reverts changes
- [ ] Test inTransaction helper commits on success
- [ ] Test inTransaction helper rollbacks on error
- [ ] Test nested transactions (if supported)

**Expected**: 6 new tests

### Day 8-9: Add Transaction Support to BulkActionHandler

**File**: `src/bulk/BulkActionHandler.js`

**Tasks**:
- [ ] Add `transaction` option to `bulkDelete()`
- [ ] Add `transaction` option to `bulkUpdate()`
- [ ] Implement transaction modes (false, true, 'auto')
- [ ] Add tests for transaction support

**Transaction Modes**:
- `false` - No transaction (Phase 2 behavior, fast)
- `true` - All-or-nothing (slower, atomic)
- `'auto'` - Use transaction if supported by adapter

**Implementation**:

```javascript
async bulkDelete(modelName, ids, context = {}) {
  // ... existing validation ...

  const useTransaction = context.transaction || false;
  
  if (useTransaction === true) {
    return await this._bulkDeleteWithTransaction(modelName, ids, context);
  }
  
  // ... existing no-transaction code ...
}

/**
 * Bulk delete with transaction (all-or-nothing)
 */
async _bulkDeleteWithTransaction(modelName, ids, context) {
  const adapter = this.container.resolve('ormAdapter');
  
  // Check if adapter supports transactions
  try {
    return await adapter.inTransaction(async (transaction) => {
      // Execute bulk delete within transaction
      const results = await this._executeBulkDelete(
        modelName,
        ids,
        { ...context, _transaction: transaction }
      );
      
      // If any failed, throw error to rollback
      if (results.failed > 0) {
        throw new Error(
          `Bulk delete failed for ${results.failed} records. ` +
          'Transaction rolled back.'
        );
      }
      
      return results;
    });
  } catch (error) {
    if (error.message.includes('not supported')) {
      throw new Error(
        `Transactions are not supported by ${adapter.constructor.name}. ` +
        'Set transaction: false or implement transaction support in adapter.'
      );
    }
    throw error;
  }
}
```

**Tests to Add** (`test/bulk.test.js`):
- [ ] Test transaction: false uses no transaction
- [ ] Test transaction: true uses transaction
- [ ] Test transaction commits on success
- [ ] Test transaction rollbacks on error
- [ ] Test transaction: 'auto' detects support
- [ ] Test error when adapter doesn't support transactions

**Expected**: 6 new tests

### Day 10: Performance Benchmarks & Documentation

**Tasks**:
- [ ] Create performance benchmark suite
- [ ] Compare Phase 2 vs Phase 3 performance
- [ ] Document performance improvements
- [ ] Update PHASE3_IMPLEMENTATION_PLAN.md
- [ ] Create PHASE3_WEEK1-2_COMPLETE.md

**Benchmark Suite** (`test/performance/batch-operations.bench.js` - new file):

```javascript
/**
 * Performance benchmarks for batch operations
 * Run with: node test/performance/batch-operations.bench.js
 */

async function benchmarkBulkDelete() {
  console.log('Benchmarking Bulk Delete...\n');
  
  const sizes = [10, 100, 1000];
  
  for (const size of sizes) {
    // Setup: Create test records
    const ids = await createTestRecords(size);
    
    // Phase 2: Individual strategy
    const start1 = Date.now();
    await bulkHandler.bulkDelete('Product', ids, {
      user,
      hookStrategy: 'individual'
    });
    const time1 = Date.now() - start1;
    
    // Phase 3: Batch strategy
    const ids2 = await createTestRecords(size);
    const start2 = Date.now();
    await bulkHandler.bulkDelete('Product', ids2, {
      user,
      hookStrategy: 'batch'
    });
    const time2 = Date.now() - start2;
    
    const improvement = (time1 / time2).toFixed(1);
    
    console.log(`${size} records:`);
    console.log(`  Individual: ${time1}ms`);
    console.log(`  Batch: ${time2}ms`);
    console.log(`  Improvement: ${improvement}x faster\n`);
  }
}
```

**Expected Output**:
```
Benchmarking Bulk Delete...

10 records:
  Individual: 150ms
  Batch: 50ms
  Improvement: 3.0x faster

100 records:
  Individual: 1200ms
  Batch: 200ms
  Improvement: 6.0x faster

1000 records:
  Individual: 12000ms
  Batch: 1000ms
  Improvement: 12.0x faster
```

---

## Test Summary

### New Tests by File

| File | New Tests | Total Tests |
|------|-----------|-------------|
| test/adapters.test.js (new) | 8 | 8 |
| test/hooks.test.js | 8 | 49 |
| test/bulk.test.js | 12 | 51 |
| test/transactions.test.js (new) | 6 | 6 |

**Total New Tests**: 34  
**Total Tests After Week 1-2**: 295 (261 + 34)

---

## Performance Targets

### Bulk Delete Performance

| Records | Phase 2 (Current) | Phase 3 (Target) | Actual | Status |
|---------|-------------------|------------------|--------|--------|
| 10      | ~150ms            | ~50ms            | TBD    | ⏳     |
| 100     | ~1200ms           | ~200ms           | TBD    | ⏳     |
| 1000    | ~12000ms          | ~1000ms          | TBD    | ⏳     |

### Query Count

| Operation | Phase 2 | Phase 3 | Improvement |
|-----------|---------|---------|-------------|
| Delete 10 | 30      | 3       | 10x         |
| Delete 100 | 300    | 3       | 100x        |
| Delete 1000 | 3000  | 3       | 1000x       |

---

## Success Criteria

### Must Have ✅
- [ ] Batch operations implemented in SequelizeAdapter
- [ ] Bulk-level hooks implemented in HookManager
- [ ] 'batch' hook strategy implemented in BulkActionHandler
- [ ] Transaction support implemented in SequelizeAdapter
- [ ] Transaction support added to BulkActionHandler
- [ ] All 34 new tests passing
- [ ] Performance benchmarks show 10x+ improvement
- [ ] Documentation updated

### Nice to Have 🎯
- [ ] 'hybrid' hook strategy implemented
- [ ] Performance regression tests
- [ ] Memory usage benchmarks

---

## Deliverables

### Code
- ✅ Batch operations in SequelizeAdapter
- ✅ Bulk-level hooks in HookManager
- ✅ 'batch' strategy in BulkActionHandler
- ✅ Transaction support in SequelizeAdapter
- ✅ Transaction support in BulkActionHandler

### Tests
- ✅ 34 new tests (all passing)
- ✅ Performance benchmarks

### Documentation
- ✅ PHASE3_WEEK1-2_COMPLETE.md
- ✅ Updated PHASE3_IMPLEMENTATION_PLAN.md
- ✅ Performance benchmark results
- ✅ Migration guide (Phase 2 → Phase 3)

---

## Migration Guide (Phase 2 → Phase 3)

### No Breaking Changes

Phase 3 is fully backward compatible. Existing code continues to work.

### Opt-In Performance

```javascript
// Phase 2 (still works)
await bulkHandler.bulkDelete('Product', ids, { user });

// Phase 3 (opt-in for performance)
await bulkHandler.bulkDelete('Product', ids, {
  user,
  hookStrategy: 'batch',  // 10x faster
  transaction: true        // All-or-nothing
});
```

### Register Bulk Hooks

```javascript
// Phase 2: Only individual hooks
admin.registerHook('Product', {
  beforeDelete: async (ctx) => { ... },
  afterDelete: async (ctx) => { ... }
});

// Phase 3: Add bulk hooks for optimization
admin.registerHook('Product', {
  // Individual hooks (still work)
  beforeDelete: async (ctx) => { ... },
  afterDelete: async (ctx) => { ... },
  
  // Bulk hooks (new, optional)
  beforeBulkDelete: async (ctx) => {
    // ctx.ids = [1, 2, 3, ...]
    // Validate bulk operation
  },
  afterBulkDelete: async (ctx) => {
    // ctx.result = { deleted: 100 }
    // Bulk cleanup
  }
});
```

---

## Next Steps After Week 1-2

### Week 3: Filter-Based Operations
- Add `bulkDeleteByFilter(modelName, filter, context)`
- Add `bulkUpdateByFilter(modelName, filter, data, context)`
- Reduce memory usage for large datasets

### Week 4-5: Additional Optimizations
- Implement 'hybrid' hook strategy
- Add streaming support
- Add performance regression tests

---

## Status

📋 **READY TO START**

All prerequisites are in place:
- ✅ Stubs implemented
- ✅ API surface defined
- ✅ Tests infrastructure ready
- ✅ Performance targets documented

**Next Action**: Begin Day 1 - Implement batch operations in SequelizeAdapter

