/**
 * Audit Logging Example
 * Demonstrates how to use the audit logging system
 */

const { AdminCore } = require('../src');
const { SequelizeAdapter } = require('../src/adapters/orm');
const { Sequelize } = require('sequelize');
const { AuditLogger, AuditModel } = require('../src/audit');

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
  // Create audit log table
  const AuditLog = AuditModel(sequelize);
  await sequelize.sync();

  // Initialize AdminCore
  const admin = new AdminCore();
  const adapter = new SequelizeAdapter(sequelize);
  admin.init(adapter);

  // Create audit logger
  const auditLogger = new AuditLogger(AuditLog);

  // Example 1: Log a CREATE operation
  console.log('\n=== Example 1: Log CREATE ===');
  const newUser = await User.create({
    name: 'John Doe',
    email: 'john@example.com',
    role: 'admin'
  });

  await auditLogger.logCreate({
    modelName: 'User',
    recordId: newUser.id,
    user: { id: 1, username: 'admin', role: 'SUPER_ADMIN' },
    newValues: newUser.toJSON(),
    ipAddress: '192.168.1.1',
    userAgent: 'Mozilla/5.0'
  });

  console.log('✅ CREATE operation logged');

  // Example 2: Log an UPDATE operation
  console.log('\n=== Example 2: Log UPDATE ===');
  const oldValues = newUser.toJSON();
  newUser.role = 'editor';
  await newUser.save();

  await auditLogger.logUpdate({
    modelName: 'User',
    recordId: newUser.id,
    user: { id: 1, username: 'admin', role: 'SUPER_ADMIN' },
    oldValues,
    newValues: newUser.toJSON(),
    ipAddress: '192.168.1.1',
    userAgent: 'Mozilla/5.0'
  });

  console.log('✅ UPDATE operation logged');

  // Example 3: Log a DELETE operation
  console.log('\n=== Example 3: Log DELETE ===');
  await auditLogger.logDelete({
    modelName: 'User',
    recordId: newUser.id,
    user: { id: 1, username: 'admin', role: 'SUPER_ADMIN' },
    oldValues: newUser.toJSON(),
    ipAddress: '192.168.1.1',
    userAgent: 'Mozilla/5.0'
  });

  await newUser.destroy();
  console.log('✅ DELETE operation logged');

  // Example 4: Log a BULK operation
  console.log('\n=== Example 4: Log BULK UPDATE ===');
  await auditLogger.logBulkUpdate({
    modelName: 'User',
    recordIds: [1, 2, 3],
    user: { id: 1, username: 'admin', role: 'SUPER_ADMIN' },
    changes: { role: 'viewer' },
    ipAddress: '192.168.1.1',
    userAgent: 'Mozilla/5.0'
  });

  console.log('✅ BULK UPDATE operation logged');

  // Example 5: Query audit logs
  console.log('\n=== Example 5: Query Audit Logs ===');
  const recentLogs = await auditLogger.getRecentLogs({ limit: 10 });
  console.log(`Found ${recentLogs.length} recent audit logs`);

  recentLogs.forEach(log => {
    console.log(`  - ${log.action} on ${log.modelName} by ${log.username} at ${log.timestamp}`);
  });

  // Example 6: Get record history
  console.log('\n=== Example 6: Get Record History ===');
  const history = await auditLogger.getRecordHistory('User', newUser.id);
  console.log(`Found ${history.length} history entries for User #${newUser.id}`);

  // Example 7: Get user activity
  console.log('\n=== Example 7: Get User Activity ===');
  const activity = await auditLogger.getUserActivity(1, { limit: 10 });
  console.log(`Found ${activity.length} activities for user #1`);

  // Example 8: Disable/Enable audit logging
  console.log('\n=== Example 8: Disable/Enable Audit Logging ===');
  console.log(`Audit logging enabled: ${auditLogger.isEnabled()}`);
  
  auditLogger.disable();
  console.log(`Audit logging enabled: ${auditLogger.isEnabled()}`);
  
  auditLogger.enable();
  console.log(`Audit logging enabled: ${auditLogger.isEnabled()}`);

  console.log('\n✅ All audit logging examples completed!');
}

main().catch(console.error);
