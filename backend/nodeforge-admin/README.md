# NodeForge Admin

Django-like automatic admin panel generator for Node.js applications.

## Why NodeForge?

Building admin panels manually is time-consuming. For a typical project with 10-15 models, you'd spend **13-14 weeks** building REST APIs, query features, validation, permissions, and UI components.

**NodeForge reduces this to 1-2 weeks** - an 85-90% time savings.

Instead of writing hundreds of endpoints and UI components, you define your Sequelize models and get:
- Complete REST API with filtering, search, sort, pagination
- Beautiful React admin UI
- Permission system with 4 built-in roles
- Audit logging for all operations
- Bulk operations with transaction support
- CLI code generators
- Lifecycle hooks for custom logic

**Real example**: The RatesLookup project (15 models) took 2-3 days with NodeForge instead of 6-8 weeks manually.

[See detailed time savings breakdown →](./docs/VALUE_PROPOSITION.md)

## Features

- 🚀 **Quick Setup**: Generate complete admin panels in minutes
- 🔨 **Code Generators**: Scaffold models, resources, and hooks with CLI
- 🎨 **React Admin UI**: Beautiful, responsive admin interface
- 🔐 **Built-in Authentication**: Automatic JWT authentication with zero boilerplate
- 🔐 **RBAC**: Role-based access control out of the box
- 📁 **File Uploads**: Automatic file upload with Local, Cloudinary, S3 support
- 🔍 **Advanced Queries**: Filtering, sorting, search, and pagination
- 🪝 **Hooks System**: Lifecycle hooks for custom business logic
- 📊 **Bulk Operations**: Bulk delete and update support
- 🔗 **Relations**: Automatic handling of model relationships
- ⚡ **Performance**: Built-in query optimization and limits

## Installation

```bash
npm install nodeforge-admin
```

## Quick Start

### 1. Basic Setup (No Authentication)

```javascript
const { AdminCore, SequelizeAdapter } = require('nodeforge-admin');
const express = require('express');
const { Sequelize } = require('sequelize');

// Initialize Sequelize
const sequelize = new Sequelize('sqlite::memory:');

// Define your models
const User = sequelize.define('User', {
  name: Sequelize.STRING,
  email: Sequelize.STRING
});

// Initialize admin
const admin = new AdminCore();
await admin.init(new SequelizeAdapter(sequelize));

// Create Express router
const app = express();
const adminRouter = admin.createExpressRouter(express);
app.use('/api/admin', adminRouter);

app.listen(3000);
```

### 2. With Authentication (Recommended)

```javascript
const { AdminCore, SequelizeAdapter } = require('nodeforge-admin');
const express = require('express');

// Initialize admin with automatic authentication
const admin = new AdminCore({
  auth: {
    enabled: true,
    jwtSecret: process.env.JWT_SECRET || 'your-secret-key',
    userModel: AdminUser,  // Your admin user model
    initialAdmin: {
      username: 'admin',
      password: 'admin123',  // Framework hashes automatically
      email: 'admin@example.com',
      role: 'SUPER_ADMIN'
    }
  }
});

await admin.init(new SequelizeAdapter(sequelize));

// Framework automatically:
// ✅ Creates auth routes (/auth/login, /logout, /me, /change-password)
// ✅ Protects all admin routes with JWT authentication
// ✅ Creates initial admin user if none exists
// ✅ Hashes passwords with bcrypt
// ✅ Validates JWT tokens

const app = express();
const adminRouter = admin.createExpressRouter(express);
app.use('/api/admin', adminRouter);

app.listen(3000);
// Login at: POST /api/admin/auth/login
// Default credentials: admin / admin123
```

**That's it!** No manual auth setup required. See [AUTHENTICATION.md](./AUTHENTICATION.md) for advanced configuration.

### 3. With File Uploads (Automatic)

```javascript
const { AdminCore, SequelizeAdapter, CloudinaryStorageAdapter } = require('nodeforge-admin');

// Initialize admin
const admin = new AdminCore({
  auth: {
    enabled: true,
    jwtSecret: process.env.JWT_SECRET
  }
});

await admin.init(new SequelizeAdapter(sequelize));

// Register Cloudinary storage adapter
const cloudinaryAdapter = new CloudinaryStorageAdapter({
  cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  apiKey: process.env.CLOUDINARY_API_KEY,
  apiSecret: process.env.CLOUDINARY_API_SECRET,
  folder: 'my-app'
});
admin.configureStorage('cloudinary', cloudinaryAdapter);

// Configure model with file field
admin.configureModel('Product', {
  fields: {
    image: {
      widget: 'file',
      type: 'file',
      storage: 'cloudinary',
      maxSize: 5 * 1024 * 1024,  // 5MB
      accept: ['image/jpeg', 'image/png', 'image/webp'],
      label: 'Product Image'
    }
  }
});

// Framework automatically:
// ✅ Creates upload endpoint: POST /api/admin/Product/:id/upload/image
// ✅ Creates delete endpoint: DELETE /api/admin/Product/:id/upload/image
// ✅ Protects routes with JWT authentication
// ✅ Adds CORS headers
// ✅ Validates file size and type
// ✅ Stores file URL and key in database
// ✅ Shows file upload widget in React UI
```

**Storage Options:**
- **Local Storage** - Store files on your server
- **Cloudinary** - Cloud storage with automatic image optimization
- **Amazon S3** - Scalable cloud storage
- **Custom Adapter** - Create your own storage adapter

See [FILE_UPLOAD_COMPLETE_GUIDE.md](./FILE_UPLOAD_COMPLETE_GUIDE.md) for complete documentation.

### 4. Using CLI Generators

```bash
npx nodeforge init my-admin-panel
cd my-admin-panel
npm run seed
npm run dev
```

This creates a complete project with:
- Express server
- Sequelize models
- Admin configuration
- React Admin UI (optional)
- Demo data

### 5. Generate Models

```bash
# Generate a model with admin config
nodeforge generate model Product

# Generate a complete resource (model + config + seed)
nodeforge generate resource Order

# Generate a hook for custom logic
nodeforge generate hook auditLog
```

### 6. Customize and Run

Edit your models, add fields, customize configs, then:

```bash
npm run seed  # Seed database
npm run dev   # Start server + UI
```

## File Upload System

NodeForge includes **automatic file upload** with zero configuration:

### Features

- ✅ **Automatic Authentication** - All upload routes protected with JWT
- ✅ **Automatic CORS** - CORS headers added automatically
- ✅ **Automatic Routes** - Upload/delete endpoints created automatically
- ✅ **Multiple Storage** - Local, Cloudinary, S3, or custom adapters
- ✅ **File Validation** - Size limits and MIME type checking
- ✅ **Database Integration** - Automatic URL and key storage
- ✅ **UI Integration** - React UI shows file upload widgets automatically

### Storage Adapters

#### Local Storage
```javascript
const { LocalStorageAdapter } = require('nodeforge-admin');

admin.configureStorage('local', new LocalStorageAdapter({
  uploadDir: './uploads',
  baseUrl: '/uploads'
}));

// Serve static files
app.use('/uploads', express.static('uploads'));
```

#### Cloudinary
```javascript
const { CloudinaryStorageAdapter } = require('nodeforge-admin');

admin.configureStorage('cloudinary', new CloudinaryStorageAdapter({
  cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  apiKey: process.env.CLOUDINARY_API_KEY,
  apiSecret: process.env.CLOUDINARY_API_SECRET,
  folder: 'my-app'
}));
```

#### Amazon S3
```javascript
const { S3StorageAdapter } = require('nodeforge-admin');

admin.configureStorage('s3', new S3StorageAdapter({
  bucket: process.env.AWS_S3_BUCKET,
  region: process.env.AWS_REGION,
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
}));
```

### Quick Example

```javascript
// 1. Configure storage
admin.configureStorage('cloudinary', cloudinaryAdapter);

// 2. Configure model with file field
admin.configureModel('Product', {
  fields: {
    image: {
      widget: 'file',
      storage: 'cloudinary',
      maxSize: 5 * 1024 * 1024,
      accept: ['image/*']
    }
  }
});

// 3. That's it! Framework handles everything:
// - POST /api/admin/Product/:id/upload/image (automatic)
// - DELETE /api/admin/Product/:id/upload/image (automatic)
// - JWT authentication (automatic)
// - CORS headers (automatic)
// - File validation (automatic)
// - Database updates (automatic)
// - UI file widget (automatic)
```

**Complete Documentation:** [FILE_UPLOAD_COMPLETE_GUIDE.md](./FILE_UPLOAD_COMPLETE_GUIDE.md)

---

## Authentication & Security

NodeForge includes automatic JWT-based authentication:

### Built-in Roles

| Role | Permissions | Use Case |
|------|-------------|----------|
| **SUPER_ADMIN** | Full access (view, create, update, delete) | System administrator |
| **ADMIN** | Full access to all models | Department manager |
| **EDITOR** | View, create, update (no delete) | Content creator |
| **VIEWER** | Read-only access | Analyst, reporter |

### Quick Setup

```javascript
const admin = new AdminCore({
  auth: {
    enabled: true,
    jwtSecret: process.env.JWT_SECRET,
    userModel: AdminUser,
    initialAdmin: {
      username: 'admin',
      password: process.env.ADMIN_PASSWORD || 'admin123',
      email: 'admin@example.com'
    }
  }
});
```

### CLI Admin Management

```bash
# Create admin user interactively
npx nodeforge-admin create-admin

# List all admin users
npx nodeforge-admin list-admins

# Change password
npx nodeforge-admin change-password <username>
```

See [AUTHENTICATION.md](./AUTHENTICATION.md) for:
- Custom roles
- Per-model permissions
- Environment variable configuration
- Security best practices

## CLI Commands

### Admin Management

```bash
# Create admin user (interactive)
nodeforge-admin create-admin

# List admin users
nodeforge-admin list-admins

# Change password
nodeforge-admin change-password <username>
```

### Project Initialization

```bash
nodeforge init <project-name> [options]

Options:
  -d, --database <type>  Database type (sqlite, postgres, mysql)
  -p, --port <number>    Server port (default: 3000)
  --skip-install         Skip npm install
```

### Code Generation

```bash
# Generate model + admin config
nodeforge generate model <name>
nodeforge g model <name>

# Generate resource (model + config + seed)
nodeforge generate resource <name>
nodeforge g resource <name>

# Generate hook
nodeforge generate hook <name>
nodeforge g hook <name>

Options:
  -f, --force  Overwrite existing files
```

## Manual Setup

If you prefer manual setup:

```javascript
const express = require('express');
const { Sequelize } = require('sequelize');
const { AdminCore, SequelizeAdapter, createRoutes } = require('./src');

const app = express();
app.use(express.json());

// Initialize Sequelize
const sequelize = new Sequelize(/* your config */);

// Initialize Admin
const admin = new AdminCore({
  basePath: '/admin',
  performance: {
    maxPageSize: 100,
    defaultPageSize: 20
  }
});

// Connect ORM adapter
const adapter = new SequelizeAdapter(sequelize);
admin.init(adapter);

// Mount routes
app.use('/api/admin', createRoutes(admin));

// Error handling
app.use(admin.get('errorHandler').middleware());

app.listen(3000);
```

## Architecture

### ServiceContainer

Manages dependency injection for all framework components:

```javascript
// Register services
admin.container.singleton('myService', () => new MyService());

// Resolve services
const service = admin.container.resolve('myService');
```

### OperationPipeline

8-stage execution flow for all operations:

1. **Validate**: Input validation
2. **Authorize**: Permission checks
3. **PreHook**: Before-operation events
4. **Query**: Build ORM query
5. **Execute**: Run database operation
6. **PostHook**: After-operation events
7. **Transform**: Result transformation
8. **Respond**: Format response

### EventBus

Subscribe to framework events:

```javascript
admin.on('after:create', async (ctx) => {
  console.log('Created:', ctx.result);
});

admin.on('before:delete', async (ctx) => {
  // Validate before deletion
});
```

### Query System

Separated parsers for clean query building:

- **FilterParser**: Converts filters to WHERE clauses
- **SortParser**: Handles sorting/ordering
- **SearchParser**: Full-text search across fields
- **RelationResolver**: Manages relation loading with depth limits
- **QueryBuilder**: Assembles all parsers

### Performance Guards

Enforces performance limits:

- Max page size: 100 records
- Default page size: 20 records
- Max relation depth: 2 levels
- Query timeout: 30 seconds
- Mandatory pagination on all queries

## API Endpoints

All models automatically get these endpoints:

```
GET    /api/admin/:model          - List records
GET    /api/admin/:model/count    - Count records
GET    /api/admin/:model/:id      - Get single record
POST   /api/admin/:model          - Create record
PUT    /api/admin/:model/:id      - Update record
DELETE /api/admin/:model/:id      - Delete record
```

### Query Parameters

**Pagination:**
```
?limit=20&offset=0
```

**Filtering:**
```
?filter[name]=John
?filter[age][gt]=18
?filter[status][in]=active,pending
```

**Sorting:**
```
?sort=name,-createdAt
```

**Search:**
```
?search=keyword
```

**Relations:**
```
?include=author,comments
?include[author][include]=profile
```

**Field Selection:**
```
?fields=id,name,email
```

## Permission System

4 default roles with model-level permissions:

- **SUPER_ADMIN**: Full access to all models
- **ADMIN**: Full access to all models
- **EDITOR**: View, create, update (no delete)
- **VIEWER**: View only

```javascript
const { PermissionEngine } = require('./src');

const permissionEngine = new PermissionEngine();
admin.container.instance('permissionEngine', permissionEngine);

// Custom roles
permissionEngine.registerRole('MODERATOR', {
  permissions: ['view', 'update'],
  models: ['Post', 'Comment']
});
```

## Error Handling

Standardized error types:

- **ValidationError** (400): Invalid input
- **PermissionError** (403): Access denied
- **QueryError** (400): Invalid query
- **PerformanceError** (413): Performance limit exceeded
- **TransactionError** (500): Transaction failed
- **PluginError** (500): Plugin error
- **FrameworkError** (500): Generic framework error

All errors return consistent JSON:

```json
{
  "error": "ValidationError",
  "message": "Field 'email' is required",
  "statusCode": 400,
  "details": { "field": "email" },
  "timestamp": "2024-03-03T10:00:00.000Z"
}
```

## Example

See `example.js` for a complete working example.

```bash
node example.js
```

## Roadmap

- **Phase 1** (Current): Core Engine ✅
  - ServiceContainer
  - OperationPipeline
  - EventBus
  - Query System
  - Performance Guards
  - Basic RBAC

- **Phase 2**: Extensibility
  - Lifecycle hooks (beforeCreate, afterUpdate, etc.)
  - Model configuration system
  - Field customization engine
  - Advanced search

- **Phase 3**: Enterprise Features
  - Plugin system
  - Transaction support
  - Audit logging
  - Soft delete
  - Bulk actions
  - CLI tool

- **Phase 4**: Optimization
  - Caching layer
  - Query optimization
  - Index-aware search
  - Rate limiting

## Architecture Documents

- `ARCHITECTURE.md` - Original architecture design
- `ARCHITECTURE_V2_REFINED.md` - Enhanced architecture with Phase 1-4 details

## License

MIT
