# Integrating NodeForge Admin with sequelize-typescript

## Prerequisites
- Node.js 14+ or 16+
- sequelize-typescript installed
- PostgreSQL, MySQL, or SQLite database
- TypeScript project setup

## Step-by-Step Integration

### 1. Install NodeForge Admin

```bash
npm install nodeforge-admin
```

### 2. Verify Your Models Are Set Up

Ensure your models are properly defined with sequelize-typescript:

```typescript
// src/models/User.ts
import { Table, Column, Model, DataType } from 'sequelize-typescript';

@Table({ tableName: 'users' })
export class User extends Model {
  @Column({
    type: DataType.INTEGER,
    primaryKey: true,
    autoIncrement: true
  })
  id: number;

  @Column({
    type: DataType.STRING,
    allowNull: false
  })
  name: string;

  @Column({
    type: DataType.STRING,
    unique: true
  })
  email: string;
}
```

### 3. Initialize Sequelize

```typescript
// src/models/index.ts
import { Sequelize } from 'sequelize-typescript';
import { User } from './User';
import { Product } from './Product';
// ... import other models

export const sequelize = new Sequelize({
  database: process.env.DB_NAME,
  dialect: 'postgres',
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  models: [User, Product], // Register all models
  logging: console.log // Enable for debugging
});

// Sync database
export async function initDatabase() {
  await sequelize.authenticate();
  console.log('Database connected');
  await sequelize.sync();
  console.log('Models synchronized');
}
```

### 4. Create Admin Configuration

```typescript
// src/admin/nodeforge/config.ts
import { AdminCore, SequelizeAdapter } from 'nodeforge-admin';
import { sequelize } from '../../models';

export const admin = new AdminCore({
  basePath: '/admin',
  auth: { enabled: false }, // Disable auth for now
  permissions: { enabled: false } // Disable permissions for now
});

// Initialize with Sequelize adapter
admin.init(new SequelizeAdapter(sequelize));

console.log('NodeForge Admin initialized');
```

### 5. Create Express Router

```typescript
// src/admin/nodeforge/router.ts
import express from 'express';
import { admin } from './config';

export function createNodeForgeRouter() {
  return admin.createExpressRouter(express);
}
```

### 6. Mount Router in Your Express App

```typescript
// src/index.ts
import express from 'express';
import { initDatabase } from './models';
import { createNodeForgeRouter } from './admin/nodeforge/router';

const app = express();

app.use(express.json());

async function start() {
  // IMPORTANT: Initialize database BEFORE creating admin router
  await initDatabase();
  
  // Create and mount NodeForge router
  const adminRouter = createNodeForgeRouter();
  app.use('/api/nodeforge-admin', adminRouter);
  
  // Your other routes...
  
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`NodeForge Admin: http://localhost:${PORT}/api/nodeforge-admin/health`);
  });
}

start().catch(console.error);
```

### 7. Verify Setup

Test the health endpoint:
```bash
curl http://localhost:3000/api/nodeforge-admin/health | jq
```

Expected output:
```json
{
  "status": "ok",
  "version": "1.0.0",
  "adapter": "SequelizeAdapter",
  "models": 5,
  "database": {
    "connected": true,
    "type": "postgres"
  },
  "issues": []
}
```

Test the schema endpoint:
```bash
curl http://localhost:3000/api/nodeforge-admin/schema | jq 'keys'
```

Should list all your model names.

Test a data endpoint:
```bash
curl http://localhost:3000/api/nodeforge-admin/users | jq
```

Should return your users data.

## Common Issues with sequelize-typescript

### Issue 1: Class Field Shadowing Warning

**Warning Message**:
```
These class fields are shadowing Sequelize's attribute getters & setters.
See https://sequelize.org/main/manual/model-basics.html#caveat-with-public-class-fields
```

**Solution**: This is just a warning and doesn't affect functionality. To suppress:

```typescript
// tsconfig.json
{
  "compilerOptions": {
    "useDefineForClassFields": false
  }
}
```

### Issue 2: Models Not Auto-Discovered

**Symptom**: Health check shows `models: 0`

**Solution**: Ensure models are registered with Sequelize:

```typescript
// src/models/index.ts
export const sequelize = new Sequelize({
  // ... config
  models: [User, Product, Order], // Explicitly list all models
  modelPaths: [__dirname + '/**/*.model.ts'] // Or use glob pattern
});
```

### Issue 3: Relations Not Working

**Symptom**: Related data not loading

**Solution**: Define relations properly:

```typescript
// src/models/Order.ts
import { Table, Column, Model, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { User } from './User';

@Table
export class Order extends Model {
  @ForeignKey(() => User)
  @Column
  userId: number;

  @BelongsTo(() => User)
  user: User;
}
```

Then configure in NodeForge:
```typescript
admin.configureModel('Order', {
  list: {
    include: ['user'] // Load user relation
  }
});
```

## Advanced Configuration

### Custom Field Display

```typescript
admin.configureModel('User', {
  fields: {
    email: {
      widget: 'email',
      required: true
    },
    role: {
      widget: 'select',
      options: ['admin', 'user', 'guest']
    },
    createdAt: {
      widget: 'date',
      readonly: true
    }
  }
});
```

### Custom List Display

```typescript
admin.configureModel('Product', {
  listDisplay: ['name', 'price', 'stock', 'category'],
  searchFields: ['name', 'description'],
  filterFields: ['category', 'inStock'],
  sortFields: ['name', 'price', 'createdAt']
});
```

### Hooks

```typescript
admin.configureModel('Order', {
  hooks: {
    beforeCreate: async (data, context) => {
      // Calculate total
      data.total = data.items.reduce((sum, item) => sum + item.price, 0);
      return data;
    },
    afterCreate: async (record, context) => {
      // Send notification
      await sendOrderNotification(record);
    }
  }
});
```

## Testing Your Integration

### 1. Test Health Check
```bash
curl http://localhost:3000/api/nodeforge-admin/health
```

### 2. Test Schema
```bash
curl http://localhost:3000/api/nodeforge-admin/schema | jq '.data | keys'
```

### 3. Test CRUD Operations

```bash
# List
curl http://localhost:3000/api/nodeforge-admin/users

# Show
curl http://localhost:3000/api/nodeforge-admin/users/1

# Create
curl -X POST http://localhost:3000/api/nodeforge-admin/users \
  -H "Content-Type: application/json" \
  -d '{"name":"John","email":"john@example.com"}'

# Update
curl -X PUT http://localhost:3000/api/nodeforge-admin/users/1 \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe"}'

# Delete
curl -X DELETE http://localhost:3000/api/nodeforge-admin/users/1
```

## Frontend Integration

### Install UI Package

```bash
npm install nodeforge-admin-ui
```

### Set Up React App

```typescript
// src/admin-ui/main.tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AdminUI } from 'nodeforge-admin-ui';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AdminUI
      apiUrl="http://localhost:3000/api/nodeforge-admin"
      title="My Admin Panel"
    />
  </StrictMode>
);
```

### Run UI

```bash
cd src/admin-ui
npm run dev
```

Visit `http://localhost:5173` to see your admin panel.

## Production Deployment

### 1. Enable Authentication

```typescript
// config.ts
const admin = new AdminCore({
  basePath: '/admin',
  auth: {
    enabled: true,
    secret: process.env.JWT_SECRET,
    expiresIn: '24h'
  }
});
```

### 2. Enable Permissions

```typescript
admin.configureModel('User', {
  permissions: {
    create: ['admin'],
    update: ['admin', 'editor'],
    delete: ['admin'],
    read: ['admin', 'editor', 'viewer']
  }
});
```

### 3. Disable Debug Logging

```typescript
const sequelize = new Sequelize({
  // ... config
  logging: false // Disable in production
});
```

### 4. Add Rate Limiting

```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/api/nodeforge-admin', limiter, adminRouter);
```

## Next Steps

- Read the [Configuration Guide](./CONFIGURATION_GUIDE.md)
- Explore [API Reference](./API_REFERENCE.md)
- Check out [Examples](./examples/)
- Learn about [Hooks](./HOOK_API.md)
- Set up [Audit Logging](./AUDIT_LOGGING.md)

## Support

- Documentation: [Complete Documentation](./COMPLETE_DOCUMENTATION.md)
- Troubleshooting: [Troubleshooting Guide](./TROUBLESHOOTING.md)
- Examples: [examples/](./examples/)
- Issues: [GitHub Issues](https://github.com/nodeforge-admin/issues)
