# Quick Start: NodeForge Admin with sequelize-typescript

Get NodeForge Admin running with your sequelize-typescript project in under 15 minutes.

## Installation

```bash
npm install nodeforge-admin
```

## Setup (5 Steps)

### Step 1: Create Admin Config

```typescript
// src/admin/nodeforge/config.ts
import { AdminCore, SequelizeAdapter } from 'nodeforge-admin';
import { sequelize } from '../../models';

export const admin = new AdminCore({
  basePath: '/admin',
  auth: { enabled: false },
  permissions: { enabled: false }
});

admin.init(new SequelizeAdapter(sequelize));
```

### Step 2: Create Router

```typescript
// src/admin/nodeforge/router.ts
import express from 'express';
import { admin } from './config';

export function createNodeForgeRouter() {
  return admin.createExpressRouter(express);
}
```

### Step 3: Mount in Express App

```typescript
// src/index.ts
import { initDatabase } from './models';
import { createNodeForgeRouter } from './admin/nodeforge/router';

async function start() {
  // Initialize database FIRST
  await initDatabase();
  
  // Then create admin router
  const adminRouter = createNodeForgeRouter();
  app.use('/api/admin', adminRouter);
  
  app.listen(3000);
}
```

### Step 4: Verify Backend

```bash
# Start your server
npm start

# Test health check
curl http://localhost:3000/api/admin/health | jq

# Test schema
curl http://localhost:3000/api/admin/schema | jq 'keys'

# Test data
curl http://localhost:3000/api/admin/users | jq
```

### Step 5: Set Up Frontend

```bash
# In a new directory
npm create vite@latest admin-ui -- --template react-ts
cd admin-ui
npm install nodeforge-admin-ui
```

```typescript
// src/main.tsx
import { AdminUI } from 'nodeforge-admin-ui';

createRoot(document.getElementById('root')!).render(
  <AdminUI
    apiUrl="http://localhost:3000/api/admin"
    title="My Admin Panel"
  />
);
```

```bash
npm run dev
```

Visit `http://localhost:5173` - you should see your admin panel!

## Troubleshooting

### No Data Showing?

1. Check health: `curl http://localhost:3000/api/admin/health`
2. Verify data exists: `curl http://localhost:3000/api/admin/users`
3. Check browser console for errors

### 404 Errors?

Make sure you're using NodeForge Admin v1.1.0+:
```bash
npm update nodeforge-admin nodeforge-admin-ui
```

### Still Having Issues?

See the [Troubleshooting Guide](./TROUBLESHOOTING.md) for detailed solutions.

## Next Steps

- [Configure Models](./CONFIGURATION_GUIDE.md)
- [Add Hooks](./HOOK_API.md)
- [Enable Authentication](./AUTHENTICATION.md)
- [Set Up Permissions](./API_REFERENCE.md#permissions)
- [Add Audit Logging](./AUDIT_LOGGING.md)

## Complete Example

See [examples/complete-example.js](./examples/complete-example.js) for a full working example with all features.
