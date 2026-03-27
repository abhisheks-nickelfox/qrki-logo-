/**
 * Performance Guard Example
 * Demonstrates how to use performance guards and limits
 */

const { AdminCore } = require('../src');
const { SequelizeAdapter } = require('../src/adapters/orm');
const { Sequelize } = require('sequelize');
const PerformanceGuard = require('../src/utils/PerformanceGuard');

// Initialize Sequelize
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: ':memory:',
  logging: false
});

// Define a sample model
const User = sequelize.define('User', {
  name: Sequelize.STRING,
  email: Sequelize.STRING,
  role: Sequelize.STRING
});

async function main() {
  await sequelize.sync();

  // Create performance guard with custom config
  const performanceGuard = new PerformanceGuard({
    maxPageSize: 50,
    defaultPageSize: 10,
    maxQueryTimeout: 5000, // 5 seconds
    maxRelationDepth: 2,
    warnThreshold: 500 // 500ms
  });

  // Example 1: Enforce pagination
  console.log('\n=== Example 1: Enforce Pagination ===');
  
  const query1 = { limit: 20, offset: 0 };
  const enforced1 = performanceGuard.enforcePagination(query1);
  console.log('Original query:', query1);
  console.log('Enforced query:', enforced1);

  // Example 2: Handle missing limit (uses default)
  console.log('\n=== Example 2: Handle Missing Limit ===');
  
  const query2 = { offset: 10 };
  const enforced2 = performanceGuard.enforcePagination(query2);
  console.log('Original query:', query2);
  console.log('Enforced query (with default limit):', enforced2);

  // Example 3: Prevent excessive page size
  console.log('\n=== Example 3: Prevent Excessive Page Size ===');
  
  try {
    const query3 = { limit: 200, offset: 0 };
    performanceGuard.enforcePagination(query3);
  } catch (error) {
    console.log('❌ Error:', error.message);
    console.log('✅ Successfully prevented excessive page size');
  }

  // Example 4: Check relation depth
  console.log('\n=== Example 4: Check Relation Depth ===');
  
  const includes1 = [
    { model: 'Post', include: [{ model: 'Comment' }] }
  ];
  
  try {
    performanceGuard.checkRelationDepth(includes1);
    console.log('✅ Relation depth is acceptable');
  } catch (error) {
    console.log('❌ Error:', error.message);
  }

  // Example 5: Prevent excessive relation depth
  console.log('\n=== Example 5: Prevent Excessive Relation Depth ===');
  
  const includes2 = [
    { 
      model: 'Post', 
      include: [
        { 
          model: 'Comment', 
          include: [
            { model: 'User' }
          ] 
        }
      ] 
    }
  ];
  
  try {
    performanceGuard.checkRelationDepth(includes2);
  } catch (error) {
    console.log('❌ Error:', error.message);
    console.log('✅ Successfully prevented excessive relation depth');
  }

  // Example 6: Query timeout
  console.log('\n=== Example 6: Query Timeout ===');
  
  const slowQuery = new Promise((resolve) => {
    setTimeout(() => resolve('Done'), 10000); // 10 seconds
  });
  
  try {
    await performanceGuard.withTimeout(slowQuery, 1000); // 1 second timeout
  } catch (error) {
    console.log('❌ Error:', error.message);
    console.log('✅ Successfully enforced query timeout');
  }

  // Example 7: Measure operation performance
  console.log('\n=== Example 7: Measure Operation Performance ===');
  
  await performanceGuard.measure('Fast operation', async () => {
    await new Promise(resolve => setTimeout(resolve, 100));
    return 'Done';
  });

  await performanceGuard.measure('Slow operation', async () => {
    await new Promise(resolve => setTimeout(resolve, 600));
    return 'Done';
  });

  // Example 8: Validate query complexity
  console.log('\n=== Example 8: Validate Query Complexity ===');
  
  const validQuery = {
    where: { role: 'admin' },
    limit: 20
  };
  
  try {
    performanceGuard.validateQueryComplexity(validQuery);
    console.log('✅ Query complexity is acceptable');
  } catch (error) {
    console.log('❌ Error:', error.message);
  }

  // Example 9: Prevent unbounded queries
  console.log('\n=== Example 9: Prevent Unbounded Queries ===');
  
  const unboundedQuery = {}; // No limit, no where
  
  try {
    performanceGuard.validateQueryComplexity(unboundedQuery);
  } catch (error) {
    console.log('❌ Error:', error.message);
    console.log('✅ Successfully prevented unbounded query');
  }

  // Example 10: Analyze query complexity
  console.log('\n=== Example 10: Analyze Query Complexity ===');
  
  const complexQuery = {
    where: { role: 'admin', active: true, verified: true },
    include: [
      { model: 'Post', include: [{ model: 'Comment' }] },
      { model: 'Profile' }
    ],
    order: [['name', 'ASC'], ['createdAt', 'DESC']],
    limit: 100
  };
  
  const score = performanceGuard.analyzeComplexity(complexQuery);
  console.log(`Query complexity score: ${score}`);

  // Example 11: Enforce complexity limit
  console.log('\n=== Example 11: Enforce Complexity Limit ===');
  
  try {
    performanceGuard.enforceComplexityLimit(complexQuery, 50);
  } catch (error) {
    console.log('❌ Error:', error.message);
    console.log('✅ Successfully enforced complexity limit');
  }

  // Example 12: Validate indexed fields
  console.log('\n=== Example 12: Validate Indexed Fields ===');
  
  const modelMetadata = {
    indexes: [
      { fields: ['email'] },
      { fields: ['role'] }
    ]
  };
  
  console.log('Checking indexed fields:');
  performanceGuard.validateIndexedFields('User', ['email', 'role'], modelMetadata);
  console.log('Checking non-indexed field:');
  performanceGuard.validateIndexedFields('User', ['name'], modelMetadata);

  console.log('\n✅ All performance guard examples completed!');
}

main().catch(console.error);
