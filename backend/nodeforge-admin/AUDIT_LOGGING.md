# Audit Logging

Complete audit trail system for tracking all CRUD operations in your admin panel.

## Overview

The Audit Logging system automatically tracks all operations performed through NodeForge Admin, providing a complete audit trail with who/when/what information.

## Features

- Logs all CRUD operations (CREATE, READ, UPDATE, DELETE, BULK_UPDATE, BULK_DELETE)
- Tracks user information (ID, username, role)
- Stores old and new values for updates
- Records IP addresses and user agents
- Supports custom metadata
- Query methods for history and activity
- Enable/disable functionality

## Setup

### 1. Create Audit Log Table

```javascript
const { Sequelize } = require('sequelize');
const { AuditModel } = require('nodeforge-admin');

const sequelize = new Sequelize(/* your config */);

// Create audit log model
const AuditLog = AuditModel(sequelize);

// Sync database
await sequelize.sync();
```

### 2. Enable Audit Logging

```javascript
const { AdminCore } = require('nodeforge-admin');

const admin = new AdminCore({
  audit: {
    enabled: true,
    model: AuditLog
  }
});
```

## Usage

### Automatic Logging

Once enabled, all operations through AdminCore are automatically logged:

```javascript
// This operation is automatically logged
const user = await admin.create('User', {
  name: 'John Doe',
  email: 'john@example.com'
}, {
  user: { id: 1, username: 'admin', role: 'SUPER_ADMIN' }
});
```

### Manual Logging

You can also log operations manually:

```javascript
const auditLogger = admin.getAuditLogger();

await auditLogger.logCreate({
  modelName: 'User',
  recordId: user.id,
  user: { id: 1, username: 'admin', role: 'SUPER_ADMIN' },
  newValues: user.toJSON(),
  ipAddress: '192.168.1.1',
  userAgent: 'Mozilla/5.0',
  metadata: { source: 'api' }
});
```

### Log Different Operations

```javascript
// Log CREATE
await auditLogger.logCreate({
  modelName: 'User',
  recordId: user.id,
  user: currentUser,
  newValues: user.toJSON()
});

// Log UPDATE
await auditLogger.logUpdate({
  modelName: 'User',
  recordId: user.id,
  user: currentUser,
  oldValues: oldUser.toJSON(),
  newValues: updatedUser.toJSON()
});

// Log DELETE
await auditLogger.logDelete({
  modelName: 'User',
  recordId: user.id,
  user: currentUser,
  oldValues: user.toJSON()
});

// Log BULK operations
await auditLogger.logBulkUpdate({
  modelName: 'User',
  recordIds: [1, 2, 3],
  user: currentUser,
  changes: { role: 'editor' }
});

await auditLogger.logBulkDelete({
  modelName: 'User',
  recordIds: [1, 2, 3],
  user: currentUser
});
```

## Querying Audit Logs

### Get Record History

```javascript
// Get all changes to a specific record
const history = await auditLogger.getRecordHistory('User', userId, {
  limit: 50,
  offset: 0
});

history.forEach(log => {
  console.log(`${log.action} by ${log.username} at ${log.timestamp}`);
  console.log('Old values:', JSON.parse(log.oldValues));
  console.log('New values:', JSON.parse(log.newValues));
});
```

### Get User Activity

```javascript
// Get all actions by a specific user
const activity = await auditLogger.getUserActivity(userId, {
  limit: 50,
  offset: 0,
  modelName: 'User' // Optional: filter by model
});

activity.forEach(log => {
  console.log(`${log.action} on ${log.modelName} #${log.recordId}`);
});
```

### Get Recent Logs

```javascript
// Get recent audit logs
const recentLogs = await auditLogger.getRecentLogs({
  limit: 100,
  offset: 0,
  modelName: 'User', // Optional: filter by model
  action: 'CREATE'   // Optional: filter by action
});
```

## Enable/Disable Logging

```javascript
// Disable audit logging temporarily
auditLogger.disable();

// Perform operations without logging
await admin.create('User', data);

// Re-enable audit logging
auditLogger.enable();

// Check if enabled
console.log(auditLogger.isEnabled()); // true
```

## Audit Log Schema

The audit log table has the following structure:

| Field | Type | Description |
|-------|------|-------------|
| id | INTEGER | Primary key |
| action | ENUM | CREATE, READ, UPDATE, DELETE, BULK_UPDATE, BULK_DELETE |
| modelName | STRING | Name of the model |
| recordId | STRING | ID of the affected record |
| userId | INTEGER | ID of the user who performed the action |
| username | STRING | Username of the user |
| userRole | STRING | Role of the user at the time |
| oldValues | TEXT | JSON string of old values |
| newValues | TEXT | JSON string of new values |
| ipAddress | STRING | IP address of the request |
| userAgent | STRING | User agent string |
| metadata | TEXT | Additional metadata as JSON |
| timestamp | DATE | When the action occurred |

## Middleware Integration

For automatic logging with Express routes:

```javascript
const { AuditMiddleware } = require('nodeforge-admin');

const auditMiddleware = new AuditMiddleware(auditLogger);

// Apply to specific routes
app.post('/admin/:model', auditMiddleware.logCreate(), controller.create);
app.put('/admin/:model/:id', auditMiddleware.logUpdate(), controller.update);
app.delete('/admin/:model/:id', auditMiddleware.logDelete(), controller.delete);
app.post('/admin/:model/bulk-*', auditMiddleware.logBulk(), controller.bulk);
```

## Best Practices

1. **Always provide user context** - Include user information in all operations
2. **Use metadata for additional context** - Store extra information like source, reason, etc.
3. **Regular cleanup** - Archive or delete old audit logs periodically
4. **Index properly** - Ensure indexes on modelName, recordId, userId, and timestamp
5. **Monitor storage** - Audit logs can grow large, monitor disk usage
6. **Secure access** - Restrict access to audit logs to authorized users only

## Performance Considerations

- Audit logging adds minimal overhead (< 10ms per operation)
- Use indexes for faster queries
- Consider archiving old logs to a separate table
- For high-volume systems, consider async logging with a queue

## Example: Complete Audit Trail

```javascript
const { AdminCore, SequelizeAdapter, AuditModel } = require('nodeforge-admin');
const { Sequelize } = require('sequelize');

// Setup
const sequelize = new Sequelize(/* config */);
const AuditLog = AuditModel(sequelize);
await sequelize.sync();

// Initialize admin with audit logging
const admin = new AdminCore({
  audit: {
    enabled: true,
    model: AuditLog
  }
});

const adapter = new SequelizeAdapter(sequelize);
admin.init(adapter);

// Perform operations (automatically logged)
const user = await admin.create('User', {
  name: 'Jane Doe',
  email: 'jane@example.com'
}, {
  user: { id: 1, username: 'admin', role: 'SUPER_ADMIN' }
});

// Update user (automatically logged)
await admin.update('User', user.id, {
  role: 'editor'
}, {
  user: { id: 1, username: 'admin', role: 'SUPER_ADMIN' }
});

// View audit trail
const auditLogger = admin.getAuditLogger();
const history = await auditLogger.getRecordHistory('User', user.id);

console.log('Audit Trail:');
history.forEach(log => {
  console.log(`- ${log.action} by ${log.username} at ${log.timestamp}`);
});
```

## See Also

- [API Reference](./API_REFERENCE.md)
- [Authentication](./AUTHENTICATION.md)
- [Permissions](./CONFIGURATION_GUIDE.md#permissions)
- [Examples](./examples/audit-example.js)
