# Transactions

Safe, atomic bulk operations with automatic transaction management.

## Overview

The Transaction system ensures that bulk operations are atomic - either all operations succeed or all are rolled back. This prevents partial failures and maintains data consistency.

## Features

- Automatic transaction management
- Rollback on error
- Batch processing
- Savepoint support
- Isolation level control
- Transaction-safe bulk operations

## Basic Usage

```javascript
const { TransactionManager } = require('nodeforge-admin');

const transactionManager = new TransactionManager(sequelize);

// Execute in transaction
const result = await transactionManager.executeInTransaction(async (transaction) => {
  // All operations use the same transaction
  await User.create({ name: 'John' }, { transaction });
  await Post.create({ title: 'Hello' }, { transaction });
  
  // If any operation fails, all are rolled back
  return { success: true };
});
```

## Bulk Operations with Transactions

```javascript
// Bulk delete with transaction
const result = await admin.bulkDelete('User', [1, 2, 3], {
  user: currentUser,
  useTransaction: true  // Enable transaction
});

console.log(`Successful: ${result.successful.length}`);
console.log(`Failed: ${result.failed.length}`);
```

## Transaction Options

```javascript
const result = await bulkActionHandler.execute(
  action,
  ids,
  context,
  {
    useTransaction: true,    // Use transaction
    stopOnError: false,      // Continue on error
    batchSize: 100          // Process in batches
  }
);
```

## Batch Processing

```javascript
// Process large datasets in batches
const operations = [
  async (transaction) => await User.update({ active: true }, { where: { id: 1 }, transaction }),
  async (transaction) => await User.update({ active: true }, { where: { id: 2 }, transaction }),
  // ... many more operations
];

const result = await transactionManager.bulkOperationWithTransaction(operations);
```

## Batched Transactions

For very large datasets, use separate transactions per batch:

```javascript
const result = await transactionManager.batchedTransaction(
  operations,
  100  // Batch size
);

// Each batch of 100 operations gets its own transaction
// If one batch fails, only that batch is rolled back
```

## Savepoints

Use savepoints for partial rollback:

```javascript
await transactionManager.withSavepoint(async (transaction) => {
  // Create savepoint
  await transaction.createSavepoint('sp1');
  
  try {
    await User.create({ name: 'John' }, { transaction });
    await transaction.createSavepoint('sp2');
    
    await Post.create({ title: 'Hello' }, { transaction });
  } catch (error) {
    // Rollback to savepoint
    await transaction.rollbackToSavepoint('sp2');
  }
});
```

## Isolation Levels

```javascript
// Set isolation level
await transactionManager.setIsolationLevel(
  'READ_COMMITTED'  // or READ_UNCOMMITTED, REPEATABLE_READ, SERIALIZABLE
);

// Execute with specific isolation level
const result = await sequelize.transaction(
  { isolationLevel: Sequelize.Transaction.ISOLATION_LEVELS.SERIALIZABLE },
  async (transaction) => {
    // Operations here
  }
);
```

## Bulk Action Handler

The BulkActionHandler automatically uses transactions:

```javascript
const { BulkActionHandler } = require('nodeforge-admin');

const bulkHandler = new BulkActionHandler(container);

// Bulk update with transaction
const result = await bulkHandler.bulkUpdate(
  'User',
  [1, 2, 3],
  { role: 'editor' },
  { user: currentUser }
);

// Result includes success/failure details
console.log(result);
// {
//   total: 3,
//   successful: [1, 2, 3],
//   failed: [],
//   errors: []
// }
```

## Error Handling

```javascript
try {
  await transactionManager.executeInTransaction(async (transaction) => {
    await User.create({ name: 'John' }, { transaction });
    
    // This will cause rollback
    throw new Error('Something went wrong');
    
    await Post.create({ title: 'Hello' }, { transaction });
  });
} catch (error) {
  console.error('Transaction rolled back:', error.message);
  // User was NOT created - transaction was rolled back
}
```

## Partial Failure Handling

```javascript
// Continue on error, collect failures
const result = await bulkActionHandler.execute(
  action,
  [1, 2, 3, 4, 5],
  context,
  {
    useTransaction: false,  // Don't use transaction
    stopOnError: false      // Continue on error
  }
);

// Check results
if (result.failed.length > 0) {
  console.log('Some operations failed:');
  result.errors.forEach(err => {
    console.log(`ID ${err.id}: ${err.error}`);
  });
}
```

## Stop on Error

```javascript
// Stop immediately on first error
const result = await bulkActionHandler.execute(
  action,
  [1, 2, 3, 4, 5],
  context,
  {
    useTransaction: true,   // Use transaction
    stopOnError: true       // Stop on first error
  }
);

// If any operation fails, entire batch is rolled back
```

## Custom Bulk Actions

```javascript
// Define custom bulk action
const customAction = {
  name: 'activate',
  modelName: 'User',
  handler: async (id, context, transaction) => {
    await User.update(
      { active: true, activatedAt: new Date() },
      { where: { id }, transaction }
    );
  }
};

// Execute with transaction
const result = await bulkActionHandler.execute(
  customAction,
  [1, 2, 3],
  { user: currentUser },
  { useTransaction: true }
);
```

## Best Practices

1. **Use transactions for bulk operations** - Ensure data consistency
2. **Set appropriate batch sizes** - Balance between performance and memory
3. **Handle errors gracefully** - Decide between stopOnError true/false
4. **Log transaction failures** - Track what went wrong
5. **Use savepoints for complex operations** - Allow partial rollback
6. **Set isolation levels appropriately** - Balance between consistency and performance
7. **Test with large datasets** - Verify transaction behavior at scale

## Performance Considerations

- Transactions add overhead (typically 10-20ms)
- Large transactions can lock tables
- Use batching for very large datasets
- Consider using `stopOnError: false` for better performance
- Monitor transaction duration

## Complete Example

```javascript
const { AdminCore, SequelizeAdapter, TransactionManager } = require('nodeforge-admin');
const { Sequelize } = require('sequelize');

// Setup
const sequelize = new Sequelize(/* config */);
const admin = new AdminCore();
admin.init(new SequelizeAdapter(sequelize));

// Bulk update with transaction
const result = await admin.bulkUpdate(
  'User',
  [1, 2, 3, 4, 5],
  { role: 'editor' },
  {
    user: { id: 1, username: 'admin', role: 'SUPER_ADMIN' }
  }
);

console.log(`Updated ${result.successful.length} users`);
if (result.failed.length > 0) {
  console.log(`Failed to update ${result.failed.length} users`);
  result.errors.forEach(err => {
    console.log(`  User ${err.id}: ${err.error}`);
  });
}
```

## See Also

- [Bulk Operations](./examples/bulk-example.js)
- [API Reference](./API_REFERENCE.md)
- [Configuration Guide](./CONFIGURATION_GUIDE.md)
- [Architecture](./ARCHITECTURE_V2_REFINED.md)
