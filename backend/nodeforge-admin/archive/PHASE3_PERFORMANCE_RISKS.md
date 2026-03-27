# Phase 3: Performance & Scalability Risks

**Status**: 📋 Planning Document  
**Date**: 2024-03-03  
**Context**: Identified risks before Phase 3

---

## Overview

Phase 2 focused on correctness and extensibility. Phase 3 must address performance and scalability. This document identifies critical risks and solutions.

---

## Risk 1: N+1 Database Operations ⚠️ HIGH PRIORITY

### Current State (Phase 2)

**Bulk Delete Flow**:
```javascript
for (const id of ids) {
  await hookManager.execute('beforeDelete', { id }); // Query 1
  await adapter.delete(model, id);                   // Query 2
  await hookManager.execute('afterDelete', { id });  // Query 3
}
```

**Problem**: 1000 records = 3000+ database queries

### Performance Impact

| Records | Queries | Time (est) |
|---------|---------|------------|
| 10      | 30      | ~100ms     |
| 100     | 300     | ~1s        |
| 1000    | 3000    | ~10s       |
| 10000   | 30000   | ~100s ❌   |

### Phase 3 Solutions

#### Solution A: Adapter-Level Batch Operations

**Add to BaseORMAdapter**:
```javascript
class BaseORMAdapter {
  /**
   * Batch delete (single query)
   * @param {Object} model - Model
   * @param {Array} ids - IDs to delete
   * @returns {Promise<number>} Deleted count
   */
  async batchDelete(model, ids) {
    // Sequelize: DELETE FROM products WHERE id IN (1,2,3,...)
    // Prisma: deleteMany({ where: { id: { in: ids } } })
    throw new Error('batchDelete must be implemented by adapter');
  }

  /**
   * Batch update (single query)
   * @param {Object} model - Model
   * @param {Array} ids - IDs to update
   * @param {Object} data - Data to update
   * @returns {Promise<number>} Updated count
   */
  async batchUpdate(model, ids, data) {
    // Sequelize: UPDATE products SET ... WHERE id IN (1,2,3,...)
    throw new Error('batchUpdate must be implemented by adapter');
  }

  /**
   * Batch find (single query with IN clause)
   * @param {Object} model - Model
   * @param {Array} ids - IDs to find
   * @returns {Promise<Array>} Records
   */
  async batchFind(model, ids) {
    // Sequelize: SELECT * FROM products WHERE id IN (1,2,3,...)
    throw new Error('batchFind must be implemented by adapter');
  }
}
```

#### Solution B: Hook Execution Strategies

**Add execution strategy option**:
```javascript
bulkHandler.bulkDelete('Product', ids, {
  user,
  hookStrategy: 'batch' // or 'individual' (default)
});
```

**Strategies**:

1. **Individual** (Phase 2 - Current)
   - Execute hooks per record
   - Maximum flexibility
   - Slow for large datasets

2. **Batch** (Phase 3)
   - Execute bulk-level hooks only
   - Skip individual hooks
   - Fast for large datasets

3. **Hybrid** (Phase 3)
   - Batch operation
   - Sample-based hook execution (e.g., first 10 records)
   - Balance between speed and validation

**Implementation**:
```javascript
async bulkDelete(modelName, ids, context = {}) {
  const strategy = context.hookStrategy || 'individual';

  if (strategy === 'batch') {
    // Execute bulk-level hooks only
    await hookManager.execute('beforeBulkDelete', { modelName, ids });
    const count = await adapter.batchDelete(model, ids);
    await hookManager.execute('afterBulkDelete', { modelName, ids, count });
    return { success: count, failed: 0, total: ids.length };
  }

  if (strategy === 'hybrid') {
    // Execute hooks on sample
    const sample = ids.slice(0, 10);
    for (const id of sample) {
      await hookManager.execute('beforeDelete', { id });
    }
    const count = await adapter.batchDelete(model, ids);
    return { success: count, failed: 0, total: ids.length };
  }

  // Individual (current behavior)
  // ... existing code
}
```

#### Solution C: Bulk-Level Hooks

**Add new hook types**:
```javascript
hookManager.register('Product', {
  // Existing (per-record)
  beforeDelete: async (ctx) => { ... },
  afterDelete: async (ctx) => { ... },

  // New (bulk-level)
  beforeBulkDelete: async (ctx) => {
    // ctx.ids = [1, 2, 3, ...]
    // Validate bulk operation
    // No per-record logic
  },
  afterBulkDelete: async (ctx) => {
    // ctx.ids = [1, 2, 3, ...]
    // ctx.count = 100
    // Bulk cleanup
  }
});
```

### Recommendation

**Phase 3 Implementation Order**:
1. Add `batchDelete`, `batchUpdate`, `batchFind` to adapters
2. Add bulk-level hooks (`beforeBulkDelete`, `afterBulkDelete`)
3. Add hook execution strategies
4. Add performance benchmarks

---

## Risk 2: Memory Risk in Large ID Arrays ⚠️ MEDIUM PRIORITY

### Current State (Phase 2)

**ID Array Validation**:
```javascript
_validateBulkRequest(ids, operation) {
  if (!Array.isArray(ids)) {
    throw new ValidationError('IDs must be an array');
  }
  
  if (ids.length > this.maxBulkSize) {
    throw new ValidationError('Exceeds maximum size');
  }
  
  // Validates each ID
  for (const id of ids) {
    // ...
  }
}
```

**Problems**:
1. Large arrays consume memory
2. UUID arrays are larger than integer arrays
3. Complex ID objects (composite keys) are even larger
4. No streaming support

### Memory Impact

| ID Type | Records | Memory (est) |
|---------|---------|--------------|
| Integer | 1000    | ~8KB         |
| UUID    | 1000    | ~36KB        |
| Object  | 1000    | ~100KB+      |
| Integer | 100000  | ~800KB       |
| UUID    | 100000  | ~3.6MB ⚠️    |

### Phase 3 Solutions

#### Solution A: Filter-Based Bulk Operations

**Add filter-based methods**:
```javascript
// Instead of passing IDs
bulkHandler.bulkDeleteByIds('Product', [1, 2, 3, ...], { user });

// Pass filter criteria
bulkHandler.bulkDeleteByFilter('Product', {
  status: 'inactive',
  createdAt: { lt: '2023-01-01' }
}, { user });
```

**Benefits**:
- No ID array in memory
- Database handles filtering
- More efficient for large datasets

**Implementation**:
```javascript
async bulkDeleteByFilter(modelName, filter, context = {}) {
  // 1. Validate filter
  this._validateFilter(filter);

  // 2. Authorize
  const canDelete = await permissionEngine.can(context.user, 'delete', modelName);
  if (!canDelete) {
    throw new PermissionError('No permission');
  }

  // 3. Execute bulk-level hooks
  await hookManager.execute('beforeBulkDelete', { modelName, filter });

  // 4. Delete using filter (single query)
  const count = await adapter.deleteByFilter(model, filter);

  // 5. Execute after hooks
  await hookManager.execute('afterBulkDelete', { modelName, filter, count });

  return { success: count, failed: 0, total: count };
}
```

#### Solution B: Streaming/Pagination

**Add streaming support**:
```javascript
async bulkDeleteStream(modelName, idStream, context = {}) {
  const results = { success: 0, failed: 0, total: 0 };

  for await (const batch of idStream) {
    const batchResult = await this.bulkDelete(modelName, batch, context);
    results.success += batchResult.success;
    results.failed += batchResult.failed;
    results.total += batchResult.total;
  }

  return results;
}
```

**Usage**:
```javascript
// Stream IDs in batches of 100
const idStream = async function* () {
  for (let i = 0; i < 10000; i += 100) {
    yield ids.slice(i, i + 100);
  }
};

await bulkHandler.bulkDeleteStream('Product', idStream(), { user });
```

#### Solution C: Composite Key Support

**Add support for complex IDs**:
```javascript
// Current: Simple IDs only
bulkDelete('Product', [1, 2, 3], { user });

// Phase 3: Composite keys
bulkDelete('OrderItem', [
  { orderId: 1, productId: 5 },
  { orderId: 1, productId: 6 },
  { orderId: 2, productId: 3 }
], { user });
```

### Recommendation

**Phase 3 Implementation Order**:
1. Add `bulkDeleteByFilter` and `bulkUpdateByFilter`
2. Add streaming support for large datasets
3. Add composite key support
4. Add memory usage monitoring

---

## Risk 3: Missing Bulk-Level Hooks ⚠️ HIGH PRIORITY

### Current State (Phase 2)

**Only per-record hooks**:
```javascript
hookManager.register('Product', {
  beforeDelete: async (ctx) => { ... }, // Per record
  afterDelete: async (ctx) => { ... }   // Per record
});
```

**Problems**:
1. No way to validate bulk operation as a whole
2. No way to optimize bulk side effects
3. No way to prevent bulk operation based on aggregate conditions

### Phase 3 Solutions

#### Solution A: Add Bulk-Level Hook Types

**New hook types**:
```javascript
hookManager.register('Product', {
  // Per-record hooks (existing)
  beforeDelete: async (ctx) => {
    // ctx.params.id = 1
    // Runs for each record
  },
  afterDelete: async (ctx) => {
    // ctx.result.id = 1
    // Runs for each record
  },

  // Bulk-level hooks (new)
  beforeBulkDelete: async (ctx) => {
    // ctx.ids = [1, 2, 3, ...]
    // ctx.count = 100
    // Runs once before bulk operation
    
    // Example: Prevent deletion if too many records
    if (ctx.ids.length > 1000) {
      throw new Error('Cannot delete more than 1000 records at once');
    }
    
    // Example: Check aggregate conditions
    const activeCount = await ctx.count('Product', {
      id: { in: ctx.ids },
      status: 'active'
    });
    if (activeCount > 0) {
      throw new Error('Cannot delete active products');
    }
  },
  
  afterBulkDelete: async (ctx) => {
    // ctx.ids = [1, 2, 3, ...]
    // ctx.result = { success: 95, failed: 5, total: 100 }
    // Runs once after bulk operation
    
    // Example: Bulk cleanup
    await ctx.emit('products.bulk_deleted', {
      count: ctx.result.success,
      timestamp: Date.now()
    });
    
    // Example: Update aggregate statistics
    await updateProductStatistics();
  }
});
```

#### Solution B: Hook Execution Strategy

**Allow users to choose**:
```javascript
bulkHandler.bulkDelete('Product', ids, {
  user,
  hookExecution: 'bulk-only' // or 'individual' or 'both'
});
```

**Strategies**:

1. **individual** (Phase 2 - Current)
   - Only per-record hooks
   - Maximum flexibility
   - Slow for large datasets

2. **bulk-only** (Phase 3)
   - Only bulk-level hooks
   - Fast for large datasets
   - Less granular control

3. **both** (Phase 3 - Default)
   - Bulk hooks + per-record hooks
   - Maximum control
   - Moderate performance

**Execution Order (both)**:
```
1. beforeBulkDelete (once)
2. FOR EACH RECORD:
   - beforeDelete (per record)
   - Delete record
   - afterDelete (per record)
3. afterBulkDelete (once)
```

### Recommendation

**Phase 3 Implementation Order**:
1. Add bulk-level hook types
2. Add hook execution strategies
3. Update HookManager to support bulk hooks
4. Add tests for bulk hooks

---

## Risk 4: Transaction Support ⚠️ HIGH PRIORITY

### Current State (Phase 2)

**No transactions**:
```javascript
// If record 50 fails, records 1-49 are already deleted
for (const id of ids) {
  await adapter.delete(model, id); // No rollback
}
```

**Problems**:
1. Partial success leaves database in inconsistent state
2. No atomicity for bulk operations
3. No way to rollback on error

### Phase 3 Solutions

#### Solution A: Optional Transaction Support

**Add transaction option**:
```javascript
bulkHandler.bulkDelete('Product', ids, {
  user,
  transaction: true // or 'auto' or false
});
```

**Transaction Modes**:

1. **false** (Phase 2 - Current)
   - No transaction
   - Partial success possible
   - Fast

2. **true** (Phase 3)
   - All-or-nothing
   - Rollback on any error
   - Slower

3. **'auto'** (Phase 3)
   - Transaction if supported by adapter
   - Fallback to no transaction
   - Adaptive

**Implementation**:
```javascript
async bulkDelete(modelName, ids, context = {}) {
  const useTransaction = context.transaction || false;

  if (useTransaction) {
    return await this._bulkDeleteWithTransaction(modelName, ids, context);
  } else {
    return await this._bulkDeleteWithoutTransaction(modelName, ids, context);
  }
}

async _bulkDeleteWithTransaction(modelName, ids, context) {
  const adapter = this.container.resolve('ormAdapter');
  const transaction = await adapter.beginTransaction();

  try {
    const results = { success: 0, failed: 0, total: ids.length, errors: [] };

    for (const id of ids) {
      await adapter.delete(model, id, { transaction });
      results.success++;
    }

    await adapter.commitTransaction(transaction);
    return results;

  } catch (error) {
    await adapter.rollbackTransaction(transaction);
    throw error;
  }
}
```

#### Solution B: Adapter Transaction API

**Add to BaseORMAdapter**:
```javascript
class BaseORMAdapter {
  async beginTransaction() {
    throw new Error('beginTransaction must be implemented');
  }

  async commitTransaction(transaction) {
    throw new Error('commitTransaction must be implemented');
  }

  async rollbackTransaction(transaction) {
    throw new Error('rollbackTransaction must be implemented');
  }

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
}
```

### Recommendation

**Phase 3 Implementation Order**:
1. Add transaction API to BaseORMAdapter
2. Implement in SequelizeAdapter
3. Add transaction support to BulkActionHandler
4. Add tests for transaction rollback

---

## Performance Benchmarks (Target for Phase 3)

### Bulk Delete Performance

| Records | Phase 2 (Current) | Phase 3 (Target) | Improvement |
|---------|-------------------|------------------|-------------|
| 10      | ~100ms            | ~50ms            | 2x          |
| 100     | ~1s               | ~200ms           | 5x          |
| 1000    | ~10s              | ~1s              | 10x         |
| 10000   | ~100s ❌          | ~5s              | 20x         |

### Memory Usage

| Records | Phase 2 (Current) | Phase 3 (Target) | Improvement |
|---------|-------------------|------------------|-------------|
| 1000    | ~36KB (UUID)      | ~36KB            | Same        |
| 10000   | ~360KB            | ~360KB           | Same        |
| 100000  | ~3.6MB ⚠️         | ~100KB (stream)  | 36x         |

---

## Implementation Priority

### 🔴 Critical (Phase 3 Start)
1. Adapter batch operations (`batchDelete`, `batchUpdate`)
2. Bulk-level hooks (`beforeBulkDelete`, `afterBulkDelete`)
3. Transaction support

### 🟡 High Priority (Phase 3 Mid)
4. Filter-based bulk operations (`bulkDeleteByFilter`)
5. Hook execution strategies
6. Performance benchmarks

### 🟢 Medium Priority (Phase 3 End)
7. Streaming support
8. Composite key support
9. Memory usage monitoring

---

## Conclusion

Phase 2 focused on correctness. Phase 3 must focus on performance:

✅ **Batch Operations** - Reduce N+1 queries  
✅ **Bulk-Level Hooks** - Optimize side effects  
✅ **Transactions** - Ensure atomicity  
✅ **Filter-Based Operations** - Reduce memory usage  
✅ **Streaming** - Handle massive datasets  

**Next Action**: Complete Phase 2 Week 7-8 (API Layer), then begin Phase 3 planning.

**Status**: 📋 **RISKS IDENTIFIED** - Ready for Phase 3 implementation
