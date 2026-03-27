# NodeForge Admin - Troubleshooting Guide

## Quick Diagnostic Checklist

### 1. Verify Installation
```bash
npm list nodeforge-admin
```
Expected output: `nodeforge-admin@1.x.x`

### 2. Check Health Endpoint
```bash
curl http://localhost:3000/api/admin/health | jq
```
Expected output:
```json
{
  "status": "ok",
  "version": "1.0.0",
  "adapter": "SequelizeAdapter",
  "models": 10,
  "database": {
    "connected": true,
    "type": "postgres"
  },
  "issues": []
}
```

### 3. Verify Models Registered
```bash
curl http://localhost:3000/api/admin/schema | jq 'keys'
```
Should list all your model names.

### 4. Test Data Endpoint
```bash
curl http://localhost:3000/api/admin/users | jq '.data | length'
```
Should return the number of records.

## Common Issues & Solutions

### Issue: "No records found" (Empty Data Array)

**Symptoms**:
- API returns `{ data: [], total: 0 }`
- Database has records (verified with SQL)
- Backend logs show SQL queries executing

**Possible Causes**:

#### Cause 1: Sequelize Instances Not Serialized
**Solution**: Ensure your adapter calls `.toJSON()` on instances.

Check if you're using `sequelize-typescript`:
```typescript
// Your model file
import { Table, Column, Model } from 'sequelize-typescript';

@Table
export class User extends Model {
  @Column
  name: string;
}
```

NodeForge Admin automatically handles this in SequelizeAdapter v1.1.0+. If you're on an older version:
```bash
npm update nodeforge-admin
```

#### Cause 2: Wrong Model Name
Model names are case-sensitive. Check:
```bash
curl http://localhost:3000/api/admin/schema | jq 'keys'
```

Use the exact name from the schema.

#### Cause 3: Permissions Blocking Access
Check if permissions are enabled:
```javascript
// config.ts
const admin = new AdminCore({
  permissions: { enabled: false } // Disable for testing
});
```

### Issue: "404 Not Found" on Model Routes

**Symptoms**:
- GET `/api/admin/User` returns 404
- GET `/api/admin/ApplicationProgress` returns 404

**Root Cause**: UI using model name instead of resource path.

**Solution**: Ensure UI loads schema and uses `resource` field:

```typescript
// api.ts
class ApiClient {
  private schema: Schema | null = null;

  private async ensureSchema() {
    if (!this.schema) {
      const response = await this.client.get('/schema');
      this.schema = response.data.data;
    }
  }

  private getResourcePath(modelName: string): string {
    if (this.schema && this.schema[modelName]) {
      return this.schema[modelName].resource || modelName.toLowerCase();
    }
    return modelName.toLowerCase();
  }

  async list(model: string, params?: QueryParams) {
    await this.ensureSchema();
    const resourcePath = this.getResourcePath(model);
    const response = await this.client.get(`/${resourcePath}`, { params });
    return response.data;
  }
}
```

### Issue: UI Shows Numbers Instead of Field Names

**Symptoms**:
- Detail page shows: `0: value1, 1: value2, 2: value3`
- Should show: `name: John, email: john@example.com`

**Root Cause**: Schema returning fields as array instead of object.

**Solution**: Update to NodeForge Admin v1.1.0+ which includes the fix:
```bash
npm update nodeforge-admin
```

Or manually verify schema structure:
```bash
curl http://localhost:3000/api/admin/schema | jq '.data.User.fields | keys'
```
Should return field names like `["id", "name", "email"]`, not `["0", "1", "2"]`.

### Issue: "Permission denied" on All Operations

**Symptoms**:
- All API calls return 403 Forbidden
- Even with `permissions: { enabled: false }`

**Solution**: Ensure you're using NodeForge Admin v1.1.0+ with the permission fix:
```javascript
// config.ts
const admin = new AdminCore({
  auth: { enabled: false },
  permissions: { enabled: false }
});
```

Verify permissions are disabled:
```bash
curl http://localhost:3000/api/admin/health | jq '.config.permissionsEnabled'
```
Should return `false`.

### Issue: "Model 'X' not found"

**Symptoms**:
- Error: `Model 'User' not found`
- Model exists in your codebase

**Possible Causes**:

#### Cause 1: Model Not Registered with ORM
Verify model is registered:
```javascript
// For Sequelize
console.log(Object.keys(sequelize.models));

// For sequelize-typescript
console.log(sequelize.modelManager.all.map(m => m.name));
```

#### Cause 2: Case Sensitivity
Model names are case-sensitive. Use exact name:
```bash
# Wrong
curl http://localhost:3000/api/admin/user

# Correct
curl http://localhost:3000/api/admin/users
```

#### Cause 3: Initialization Order
Ensure models are loaded before initializing NodeForge:
```typescript
// WRONG - Models not loaded yet
const admin = new AdminCore(config);
admin.init(new SequelizeAdapter(sequelize));
await sequelize.sync(); // Too late!

// CORRECT - Load models first
await sequelize.sync();
const admin = new AdminCore(config);
admin.init(new SequelizeAdapter(sequelize));
```

### Issue: "Cannot read property 'toJSON' of undefined"

**Symptoms**:
- Error when fetching records
- Stack trace points to adapter

**Root Cause**: Adapter not handling null results.

**Solution**: Update to NodeForge Admin v1.1.0+ which includes null checks:
```javascript
// SequelizeAdapter now handles this
async findById(model, id) {
  const instance = await model.findByPk(id);
  return DataNormalizer.normalizeRecord(instance); // Handles null
}
```

### Issue: Slow Performance / Timeouts

**Symptoms**:
- API calls take >5 seconds
- Timeout errors

**Possible Causes**:

#### Cause 1: N+1 Query Problem
Check if relations are being loaded inefficiently:
```javascript
// Enable SQL logging
const sequelize = new Sequelize({
  logging: console.log
});
```

Look for multiple queries for the same relation.

**Solution**: Configure eager loading:
```javascript
admin.configureModel('Order', {
  list: {
    include: ['customer', 'items'] // Eager load relations
  }
});
```

#### Cause 2: Large Result Sets
Check if you're loading too many records:
```bash
curl http://localhost:3000/api/admin/orders | jq '.data | length'
```

**Solution**: Use pagination:
```bash
curl "http://localhost:3000/api/admin/orders?limit=20&offset=0"
```

### Issue: "Invalid API endpoint"

**Symptoms**:
- 404 error with message "Invalid API endpoint"
- Route should exist

**Debugging Steps**:

1. Check registered routes:
```bash
# In your server startup logs, look for:
# "Registered route: GET /api/admin/users"
```

2. Verify base path:
```javascript
// config.ts
const admin = new AdminCore({
  basePath: '/admin' // Should match your mount point
});

// index.ts
app.use('/api/admin', adminRouter); // Mount point
```

3. Check route pluralization:
```bash
curl http://localhost:3000/api/admin/schema | jq '.data.User.resource'
```
Should return the correct resource path (e.g., `"users"`).

### Issue: TypeScript Errors in UI

**Symptoms**:
- `Property 'resource' does not exist on type 'ModelSchema'`
- TypeScript compilation errors

**Solution**: Update type definitions:
```typescript
// types/index.ts
export interface ModelSchema {
  name: string;
  resource: string; // Add this
  fields: Record<string, FieldSchema>;
  relations: Record<string, RelationSchema>;
  primaryKey: string;
  displayField: string;
  labels: {
    singular: string;
    plural: string;
  };
  listDisplay: string[];
  searchFields: string[];
  filterFields: string[];
  sortFields: string[];
}
```

### Issue: CORS Errors in Browser

**Symptoms**:
- Browser console: "CORS policy: No 'Access-Control-Allow-Origin' header"
- API works in curl but not in browser

**Solution**: Enable CORS in NodeForge config:
```javascript
// config.ts
const adminRouter = admin.createExpressRouter(express, {
  cors: true // Enable CORS
});
```

Or configure CORS manually:
```javascript
// index.ts
import cors from 'cors';
app.use('/api/admin', cors(), adminRouter);
```

## Debugging Tools

### Enable Debug Logging
```bash
# Enable all NodeForge debug logs
DEBUG=nodeforge:* npm start

# Enable specific modules
DEBUG=nodeforge:adapter,nodeforge:query npm start
```

### SQL Query Logging
```javascript
// Enable Sequelize SQL logging
const sequelize = new Sequelize({
  logging: (sql) => console.log('[SQL]', sql)
});
```

### Inspect Request/Response
```javascript
// Add middleware to log all requests
app.use('/api/admin', (req, res, next) => {
  console.log(`${req.method} ${req.path}`, req.query);
  next();
});
```

## Getting Help

### Before Opening an Issue

1. Run health check: `curl http://localhost:3000/api/admin/health`
2. Check schema: `curl http://localhost:3000/api/admin/schema | jq`
3. Enable debug logging: `DEBUG=nodeforge:* npm start`
4. Test with curl to isolate UI vs backend issues

### Include in Issue Report

- NodeForge Admin version: `npm list nodeforge-admin`
- Node.js version: `node --version`
- ORM and version: `npm list sequelize sequelize-typescript`
- Database type: PostgreSQL, MySQL, SQLite, etc.
- Health check output
- Relevant error messages and stack traces
- Minimal reproduction code

## Quick Fixes

### Reset Everything
```bash
# Stop all servers
# Clear node_modules
rm -rf node_modules package-lock.json
npm install

# Restart database
# Restart backend server
npm start
```

### Verify Database Has Data
```sql
-- PostgreSQL
SELECT table_name, 
       (SELECT COUNT(*) FROM information_schema.tables t2 
        WHERE t2.table_name = t.table_name) as row_count
FROM information_schema.tables t
WHERE table_schema = 'public';
```

### Test Direct Sequelize Query
```javascript
// test-query.js
const { sequelize } = require('./src/models');

async function test() {
  const users = await sequelize.models.User.findAll();
  console.log('Users:', users.length);
  console.log('First user:', users[0]?.toJSON());
}

test();
```

## Integration-Specific Issues

### sequelize-typescript

**Issue**: Class field shadowing warnings
```
These class fields are shadowing Sequelize's attribute getters & setters.
```

**Solution**: This is a warning, not an error. It doesn't affect functionality. To suppress:
```typescript
// tsconfig.json
{
  "compilerOptions": {
    "useDefineForClassFields": false
  }
}
```

### CommonJS/ESM Compatibility

**Issue**: `require() of ES Module not supported`

**Solution**: Use dynamic import or createRequire:
```typescript
// For CommonJS projects importing NodeForge
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { AdminCore, SequelizeAdapter } = require('nodeforge-admin');

// Or use dynamic import
const { AdminCore, SequelizeAdapter } = await import('nodeforge-admin');
```

## Performance Optimization

### Enable Query Caching
```javascript
admin.configureModel('User', {
  cache: {
    enabled: true,
    ttl: 300 // 5 minutes
  }
});
```

### Limit Eager Loading
```javascript
admin.configureModel('Order', {
  list: {
    include: ['customer'], // Only load what you need
    excludeFields: ['internalNotes'] // Exclude large fields
  }
});
```

### Add Database Indexes
```sql
-- Add indexes for frequently queried fields
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_orders_status ON orders(status);
```

## Still Having Issues?

1. Check the [GitHub Issues](https://github.com/nodeforge-admin/issues)
2. Join our [Discord Community](https://discord.gg/nodeforge)
3. Read the [Complete Documentation](./COMPLETE_DOCUMENTATION.md)
4. Review [Integration Examples](./examples/)

## Version-Specific Fixes

### v1.0.x → v1.1.x
- Fixed: Schema returning arrays instead of objects
- Fixed: sequelize-typescript serialization
- Fixed: Permission checks when disabled
- Added: Health check endpoint
- Added: Configuration validation

**Migration**: Just update the package:
```bash
npm update nodeforge-admin
```

No code changes required - all fixes are backward compatible.
