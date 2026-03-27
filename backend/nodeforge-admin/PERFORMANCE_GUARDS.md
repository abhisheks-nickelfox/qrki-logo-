# Performance Guards

Protect your admin panel from performance issues with automatic guards and limits.

## Overview

Performance Guards enforce limits on queries and operations to prevent performance degradation and ensure your admin panel remains responsive even with large datasets.

## Features

- Pagination enforcement
- Query complexity analysis
- Relation depth limits
- Query timeouts
- Indexed field validation
- Performance warnings
- Configurable thresholds

## Configuration

```javascript
const { AdminCore } = require('nodeforge-admin');

const admin = new AdminCore({
  performance: {
    maxPageSize: 100,          // Maximum records per page
    defaultPageSize: 20,        // Default page size
    maxQueryTimeout: 30000,     // 30 seconds
    maxRelationDepth: 2,        // Maximum relation nesting
    warnThreshold: 1000         // Warn if query takes > 1s
  }
});
```

## Pagination Enforcement

```javascript
const performanceGuard = admin.get('performanceGuard');

// Enforce pagination limits
const query = { limit: 200, offset: 0 };
const enforced = performanceGuard.enforcePagination(query);
// Result: { limit: 100, offset: 0 } - capped at maxPageSize

// Missing limit gets default
const query2 = { offset: 10 };
const enforced2 = performanceGuard.enforcePagination(query2);
// Result: { limit: 20, offset: 10 } - uses defaultPageSize
```

## Query Complexity Analysis

```javascript
// Analyze query complexity
const query = {
  where: { role: 'admin', active: true },
  include: [
    { model: 'Post', include: [{ model: 'Comment' }] },
    { model: 'Profile' }
  ],
  order: [['name', 'ASC']],
  limit: 50
};

const score = performanceGuard.analyzeComplexity(query);
console.log(`Query complexity score: ${score}`);

// Enforce complexity limit
try {
  performanceGuard.enforceComplexityLimit(query, 100);
} catch (error) {
  console.error('Query too complex:', error.message);
}
```

## Relation Depth Limits

```javascript
// Check relation depth
const includes = [
  { 
    model: 'Post', 
    include: [
      { 
        model: 'Comment', 
        include: [{ model: 'User' }]  // 3 levels deep
      }
    ] 
  }
];

try {
  performanceGuard.checkRelationDepth(includes);
} catch (error) {
  console.error('Relation depth exceeded:', error.message);
}
```

## Query Timeouts

```javascript
// Wrap query with timeout
const slowQuery = Model.findAll({ /* complex query */ });

try {
  const result = await performanceGuard.withTimeout(slowQuery, 5000);
} catch (error) {
  console.error('Query timeout:', error.message);
}
```

## Performance Measurement

```javascript
// Measure operation performance
const result = await performanceGuard.measure('User query', async () => {
  return await User.findAll({ limit: 100 });
});

// Logs warning if operation takes > warnThreshold
```

## Indexed Field Validation

```javascript
// Validate that search fields are indexed
const modelMetadata = {
  indexes: [
    { fields: ['email'] },
    { fields: ['role'] }
  ]
};

// Warns if searching non-indexed fields
performanceGuard.validateIndexedFields('User', ['email', 'name'], modelMetadata);
// Warning: Searching non-indexed field "name" on User
```

## Query Validation

```javascript
// Prevent unbounded queries
const unboundedQuery = {}; // No limit, no where

try {
  performanceGuard.validateQueryComplexity(unboundedQuery);
} catch (error) {
  console.error('Unbounded query not allowed');
}
```

## Complexity Scoring

Query complexity is scored based on:

- **Includes**: 10 points per relation
- **Where conditions**: 5 points per condition
- **Order clauses**: 2 points per order
- **Large limits**: Penalty for limits > 50

```javascript
const score = performanceGuard.analyzeComplexity({
  where: { role: 'admin', active: true },  // 10 points
  include: [{ model: 'Post' }],            // 10 points
  order: [['name', 'ASC']],                // 2 points
  limit: 100                                // 5 points penalty
});
// Total: 27 points
```

## Best Practices

1. **Always paginate** - Never load all records at once
2. **Limit relation depth** - Keep includes shallow (max 2 levels)
3. **Use indexes** - Ensure search fields are indexed
4. **Monitor performance** - Watch for slow query warnings
5. **Set appropriate limits** - Balance between UX and performance
6. **Test with large datasets** - Verify performance with realistic data

## Example: Complete Setup

```javascript
const { AdminCore, SequelizeAdapter } = require('nodeforge-admin');

const admin = new AdminCore({
  performance: {
    maxPageSize: 50,
    defaultPageSize: 10,
    maxQueryTimeout: 5000,
    maxRelationDepth: 2,
    warnThreshold: 500
  }
});

admin.init(adapter);

// Performance guards are now active
const performanceGuard = admin.get('performanceGuard');

// All queries are automatically protected
const users = await admin.findAll('User', {
  limit: 200  // Automatically capped at 50
});
```

## See Also

- [Configuration Guide](./CONFIGURATION_GUIDE.md)
- [Architecture](./ARCHITECTURE_V2_REFINED.md)
- [Examples](./examples/performance-example.js)
