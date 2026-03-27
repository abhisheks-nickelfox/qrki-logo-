# Authentication

**Automatic JWT-based authentication system** for securing your admin panel with zero boilerplate code.

## Overview

NodeForge Admin includes a complete JWT-based authentication system that works automatically. Just enable it in your config and the framework handles everything:

- ✅ Auth routes (`/auth/login`, `/logout`, `/me`, `/change-password`)
- ✅ Route protection (all admin routes require JWT)
- ✅ Initial admin user creation
- ✅ Password hashing with bcrypt
- ✅ JWT token validation
- ✅ Role-based access control
- ✅ Session management

## Quick Setup (Automatic)

```javascript
const { AdminCore, SequelizeAdapter } = require('nodeforge-admin');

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

// That's it! Framework handles everything automatically:
// - Creates auth routes
// - Protects all admin routes
// - Creates initial admin user
// - Hashes passwords
// - Validates JWT tokens
```

## What's Automatic

When you enable authentication, the framework automatically:

1. **Creates Auth Routes**
   - `POST /api/admin/auth/login` - Login endpoint
   - `POST /api/admin/auth/logout` - Logout endpoint
   - `GET /api/admin/auth/me` - Get current user (protected)
   - `POST /api/admin/auth/change-password` - Change password (protected)

2. **Protects All Routes**
   - All `/api/admin/*` routes require valid JWT token
   - Auth routes are public (no token required)
   - Health check endpoint is public

3. **Creates Initial Admin**
   - Checks if admin user exists
   - Creates admin if none exists
   - Hashes password with bcrypt
   - Logs credentials to console

4. **Validates Tokens**
   - Verifies JWT signature
   - Checks token expiration
   - Validates user is active
   - Attaches user to request

## Features

- JWT token-based authentication
- User roles (SUPER_ADMIN, ADMIN, EDITOR, VIEWER)
- Password hashing with bcrypt
- Token expiration (24 hours default)
- Last login tracking
- Account activation/deactivation
- Password change functionality
- Role-based middleware

## Manual Setup (Old Way - Not Recommended)

If you need manual control, you can still set up authentication manually:

```javascript
const { AuthController, AuthMiddleware } = require('nodeforge-admin');

// Manual setup (60+ lines of boilerplate)
const authController = new AuthController(AdminUser, JWT_SECRET);
const authMiddleware = new AuthMiddleware(JWT_SECRET, AdminUser);

app.post('/api/admin/auth/login', (req, res) => authController.login(req, res));
// ... more manual setup
```

**But why?** The automatic setup is simpler and does the same thing!

## Admin User Model

The framework provides a built-in admin user model with four default roles:

```javascript
// Available roles
const roles = {
  SUPER_ADMIN: 'SUPER_ADMIN',  // Full system access including user management
  ADMIN: 'ADMIN',              // Full data access, cannot manage admin users
  EDITOR: 'EDITOR',            // Can view, create, and edit data
  VIEWER: 'VIEWER'             // Read-only access
};
```

### Default Role Permissions

| Role | View | Create | Update | Delete | Admin Users | Description |
|------|------|--------|--------|--------|-------------|-------------|
| **SUPER_ADMIN** | ✅ | ✅ | ✅ | ✅ | ✅ | Full system access including user management |
| **ADMIN** | ✅ | ✅ | ✅ | ✅ | ❌ | Full access to all models except AdminUser |
| **EDITOR** | ✅ | ✅ | ✅ | ❌ | ❌ | Can view, create, and edit records |
| **VIEWER** | ✅ | ❌ | ❌ | ❌ | ❌ | Read-only access to data |

**Important:** Only SUPER_ADMIN can manage admin users to prevent privilege escalation attacks.

## CLI Admin Management

NodeForge provides CLI commands for managing admin users:

### Create Admin User (Interactive)

```bash
npx nodeforge-admin create-admin

# Interactive prompts:
Username: john
Email: john@company.com
Password: ******
Role: [SUPER_ADMIN, ADMIN, EDITOR, VIEWER]: ADMIN

✅ Admin user created successfully!
```

### List Admin Users

```bash
npx nodeforge-admin list-admins

# Output:
Admin Users:
┌────┬──────────┬────────────────────┬─────────────┬────────┐
│ ID │ Username │ Email              │ Role        │ Active │
├────┼──────────┼────────────────────┼─────────────┼────────┤
│ 1  │ admin    │ admin@example.com  │ SUPER_ADMIN │ ✓      │
│ 2  │ john     │ john@company.com   │ ADMIN       │ ✓      │
└────┴──────────┴────────────────────┴─────────────┴────────┘
```

### Change Password

```bash
npx nodeforge-admin change-password john

# Interactive prompts:
Current Password: ******
New Password: ******
Confirm Password: ******

✅ Password changed successfully!
```

### Non-Interactive Mode

```bash
# Create admin non-interactively
npx nodeforge-admin create-admin \
  --username john \
  --email john@company.com \
  --password secure123 \
  --role ADMIN
```

## Environment Variables (Production)

For production deployments, use environment variables:

```bash
# .env file
JWT_SECRET=your-super-secret-key-here-change-in-production
INITIAL_ADMIN_USERNAME=admin
INITIAL_ADMIN_PASSWORD=secure-password-here
INITIAL_ADMIN_EMAIL=admin@company.com
INITIAL_ADMIN_ROLE=SUPER_ADMIN
```

```javascript
const admin = new AdminCore({
  auth: {
    enabled: true,
    jwtSecret: process.env.JWT_SECRET,
    userModel: AdminUser,
    initialAdmin: {
      username: process.env.INITIAL_ADMIN_USERNAME,
      password: process.env.INITIAL_ADMIN_PASSWORD,
      email: process.env.INITIAL_ADMIN_EMAIL,
      role: process.env.INITIAL_ADMIN_ROLE || 'SUPER_ADMIN'
    }
  }
});
```

**Security Best Practices:**
- Never commit `.env` files to version control
- Use strong, random JWT secrets (32+ characters)
- Change default passwords immediately
- Use different secrets for dev/staging/production
- Rotate secrets periodically

## Login

```javascript
// POST /admin/auth/login
{
  "username": "admin",
  "password": "password123"
}

// Response
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@example.com",
    "role": "SUPER_ADMIN"
  }
}
```

## Authentication Middleware

```javascript
const { AuthMiddleware } = require('nodeforge-admin');

const authMiddleware = new AuthMiddleware(
  'your-jwt-secret-key',
  AdminUser
);

// Protect routes
app.get('/admin/api/users', 
  authMiddleware.authenticate(), 
  controller.list
);

// Require specific role
app.delete('/admin/api/users/:id',
  authMiddleware.authenticate(),
  authMiddleware.requireRole('SUPER_ADMIN', 'ADMIN'),
  controller.delete
);
```

## Creating Users

```javascript
const bcrypt = require('bcrypt');

// Hash password
const hashedPassword = await bcrypt.hash('password123', 10);

// Create user
const user = await AdminUser.create({
  username: 'admin',
  email: 'admin@example.com',
  password: hashedPassword,
  role: 'SUPER_ADMIN',
  active: true
});
```

## Change Password

```javascript
// POST /admin/auth/change-password
{
  "currentPassword": "oldpassword",
  "newPassword": "newpassword"
}

// Response
{
  "success": true,
  "message": "Password changed successfully"
}
```

## Get Current User

```javascript
// GET /admin/auth/me
// Headers: Authorization: Bearer <token>

// Response
{
  "success": true,
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@example.com",
    "role": "SUPER_ADMIN"
  }
}
```

## Frontend Integration

### Store Token

```javascript
// After login
const response = await fetch('/admin/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username, password })
});

const data = await response.json();

// Store token
localStorage.setItem('admin_token', data.token);
localStorage.setItem('admin_user', JSON.stringify(data.user));
```

### Send Token with Requests

```javascript
// Add token to all requests
const token = localStorage.getItem('admin_token');

fetch('/admin/api/users', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

### Handle 401 Errors

```javascript
// Redirect to login on 401
fetch('/admin/api/users', {
  headers: { 'Authorization': `Bearer ${token}` }
})
.then(response => {
  if (response.status === 401) {
    // Token expired or invalid
    localStorage.removeItem('admin_token');
    window.location.href = '/login';
  }
  return response.json();
});
```

## Role-Based Permissions System

NodeForge Admin includes a powerful role-based access control (RBAC) system that controls what operations users can perform on which models.

### Permission Levels

Each role has specific permissions that control CRUD operations:

| Permission | Description | Operations |
|------------|-------------|------------|
| **view** | Read access | `findAll`, `findOne`, `count` |
| **create** | Create new records | `create` |
| **update** | Modify existing records | `update` |
| **delete** | Remove records | `delete` |

### Default Role Permissions

| Role | View | Create | Update | Delete | Models |
|------|------|--------|--------|--------|--------|
| **SUPER_ADMIN** | ✅ | ✅ | ✅ | ✅ | All models |
| **ADMIN** | ✅ | ✅ | ✅ | ✅ | All models |
| **EDITOR** | ✅ | ✅ | ✅ | ❌ | All models |
| **VIEWER** | ✅ | ❌ | ❌ | ❌ | All models |

### Enabling Permissions

Permissions are configured when initializing AdminCore:

```javascript
const { AdminCore, PermissionEngine } = require('nodeforge-admin');

const admin = new AdminCore({
  auth: {
    enabled: true,
    jwtSecret: process.env.JWT_SECRET,
    userModel: AdminUser
  }
});

await admin.init(adapter);

// Enable permissions with default roles
const permissionEngine = new PermissionEngine({ 
  enabled: true 
});

admin.container.instance('permissionEngine', permissionEngine);
```

### Restricting Model Access

You can restrict specific models to certain roles using `excludeModels`:

```javascript
const permissionEngine = new PermissionEngine({ 
  enabled: true,
  roles: {
    SUPER_ADMIN: {
      permissions: ['view', 'create', 'update', 'delete'],
      models: '*' // All models including AdminUser
    },
    ADMIN: {
      permissions: ['view', 'create', 'update', 'delete'],
      models: '*',
      excludeModels: ['AdminUser'] // Cannot manage admin users
    },
    EDITOR: {
      permissions: ['view', 'create', 'update'],
      models: '*',
      excludeModels: ['AdminUser', 'SensitiveData']
    },
    VIEWER: {
      permissions: ['view'],
      models: '*',
      excludeModels: ['AdminUser']
    }
  }
});
```

**Security Best Practice:** Always exclude `AdminUser` from non-SUPER_ADMIN roles to prevent privilege escalation attacks where users could change their own role.

### Limiting Model Access

Instead of excluding models, you can explicitly allow only specific models:

```javascript
const permissionEngine = new PermissionEngine({ 
  enabled: true,
  roles: {
    SUPPORT_AGENT: {
      permissions: ['view', 'update'],
      models: ['Customer', 'Ticket', 'Order'] // Only these models
    },
    CONTENT_EDITOR: {
      permissions: ['view', 'create', 'update'],
      models: ['Post', 'Page', 'Media']
    }
  }
});
```

### Custom Roles

Create custom roles with specific permissions:

```javascript
const permissionEngine = new PermissionEngine({ 
  enabled: true,
  roles: {
    // Built-in roles
    SUPER_ADMIN: {
      permissions: ['view', 'create', 'update', 'delete'],
      models: '*'
    },
    
    // Custom roles
    CONTENT_MANAGER: {
      permissions: ['view', 'create', 'update', 'delete'],
      models: ['Post', 'Page', 'Category', 'Tag', 'Media']
    },
    SUPPORT_AGENT: {
      permissions: ['view', 'update'],
      models: ['Customer', 'Ticket', 'Order'],
      excludeModels: ['AdminUser']
    },
    ANALYST: {
      permissions: ['view'],
      models: ['Order', 'Customer', 'Analytics', 'Report']
    },
    MODERATOR: {
      permissions: ['view', 'update', 'delete'],
      models: ['Comment', 'Report', 'User'],
      excludeModels: ['AdminUser']
    }
  }
});
```

### Programmatic Permission Checks

Check permissions in your code:

```javascript
const permissionEngine = admin.get('permissionEngine');

// Check if user can perform operation
const canDelete = await permissionEngine.can(
  req.user,      // User object
  'delete',      // Operation
  'Product'      // Model name
);

if (canDelete) {
  // Allow operation
} else {
  // Deny operation
}

// Require permission (throws error if not allowed)
try {
  await permissionEngine.require(req.user, 'delete', 'Product');
  // Operation allowed, proceed
} catch (error) {
  // Permission denied
  res.status(403).json({ error: error.message });
}
```

### Frontend Permission Handling

The UI automatically respects backend permissions, but you can also check permissions on the frontend:

```typescript
// In React components
const { user } = useAuth();

// Check role
const isSuperAdmin = user?.role === 'SUPER_ADMIN';
const canManageUsers = ['SUPER_ADMIN', 'ADMIN'].includes(user?.role);

// Conditionally render UI
{isSuperAdmin && (
  <Link to="/admin-users">Admin Users</Link>
)}

// Show access denied
if (!isSuperAdmin) {
  return <AccessDenied />;
}
```

### Disabling Permissions

For development or testing, you can disable permissions:

```javascript
const permissionEngine = new PermissionEngine({ 
  enabled: false  // All users have full access
});
```

**Warning:** Never disable permissions in production! This allows all authenticated users to perform any operation.

### Permission Error Handling

When permissions are denied, the framework returns appropriate HTTP status codes:

- **401 Unauthorized** - User is not authenticated
- **403 Forbidden** - User is authenticated but lacks permission

```javascript
// Backend automatically handles permission errors
app.get('/api/admin/users', async (req, res) => {
  try {
    // Permission check happens automatically
    const users = await admin.list('User', req.query);
    res.json(users);
  } catch (error) {
    if (error.name === 'PermissionError') {
      return res.status(403).json({ 
        error: 'You do not have permission to view users' 
      });
    }
    // Handle other errors
  }
});
```

### Complete Permission Example

```javascript
const { AdminCore, SequelizeAdapter, PermissionEngine } = require('nodeforge-admin');

const admin = new AdminCore({
  auth: {
    enabled: true,
    jwtSecret: process.env.JWT_SECRET,
    userModel: AdminUser,
    initialAdmin: {
      username: 'admin',
      password: 'admin123',
      email: 'admin@example.com',
      role: 'SUPER_ADMIN'
    }
  }
});

await admin.init(new SequelizeAdapter(sequelize));

// Configure comprehensive permissions
const permissionEngine = new PermissionEngine({ 
  enabled: true,
  roles: {
    // Full system access
    SUPER_ADMIN: {
      permissions: ['view', 'create', 'update', 'delete'],
      models: '*'
    },
    
    // Full data access, cannot manage admins
    ADMIN: {
      permissions: ['view', 'create', 'update', 'delete'],
      models: '*',
      excludeModels: ['AdminUser']
    },
    
    // Can edit data, cannot delete or manage admins
    EDITOR: {
      permissions: ['view', 'create', 'update'],
      models: '*',
      excludeModels: ['AdminUser']
    },
    
    // Read-only access
    VIEWER: {
      permissions: ['view'],
      models: '*',
      excludeModels: ['AdminUser']
    },
    
    // Custom role: Content team
    CONTENT_MANAGER: {
      permissions: ['view', 'create', 'update', 'delete'],
      models: ['Post', 'Page', 'Category', 'Tag', 'Media', 'Comment']
    },
    
    // Custom role: Support team
    SUPPORT_AGENT: {
      permissions: ['view', 'update'],
      models: ['Customer', 'Ticket', 'Order', 'Message']
    }
  }
});

admin.container.instance('permissionEngine', permissionEngine);

// Mount routes - permissions are enforced automatically
const expressAdapter = new ExpressAdapter(admin, { cors: true });
app.use('/api/admin', expressAdapter.createRouter(express));
```

### Security Best Practices

1. **Always exclude AdminUser from non-SUPER_ADMIN roles** to prevent privilege escalation
2. **Enable permissions in production** - never run with `enabled: false`
3. **Use least privilege principle** - give users only the permissions they need
4. **Audit permission changes** - log when users are granted new roles
5. **Review custom roles regularly** - ensure they still match business needs
6. **Test permission boundaries** - verify users cannot access restricted models
7. **Use role hierarchy** - SUPER_ADMIN → ADMIN → EDITOR → VIEWER
8. **Document custom roles** - explain what each role can do

### Troubleshooting Permissions

**Problem:** User gets 403 Forbidden errors

**Solutions:**
- Check if permissions are enabled: `enabled: true`
- Verify user has correct role in database
- Check if model is in `excludeModels` list
- Verify role has required permission (view/create/update/delete)
- Check if model is in allowed `models` list

**Problem:** All users have full access

**Solutions:**
- Ensure permissions are enabled: `enabled: true`
- Verify PermissionEngine is registered: `admin.container.instance('permissionEngine', ...)`
- Check that roles are properly configured

**Problem:** SUPER_ADMIN cannot access AdminUser model

**Solutions:**
- Ensure SUPER_ADMIN role has `models: '*'` (not a specific list)
- Verify SUPER_ADMIN is not in any `excludeModels` list
- Check database - user's role should be exactly 'SUPER_ADMIN'

## Account Management

### Deactivate User

```javascript
await user.update({ active: false });
```

### Activate User

```javascript
await user.update({ active: true });
```

### Track Last Login

```javascript
// Automatically updated on login
await user.update({ lastLogin: new Date() });
```

## Security Best Practices

1. **Use strong JWT secrets** - At least 32 characters
2. **Set appropriate token expiration** - 24 hours is reasonable
3. **Hash passwords properly** - Use bcrypt with salt rounds >= 10
4. **Validate input** - Check username and password format
5. **Rate limit login attempts** - Prevent brute force attacks
6. **Use HTTPS** - Always use HTTPS in production
7. **Rotate secrets** - Change JWT secret periodically
8. **Log authentication events** - Track login attempts

## Complete Example

```javascript
const express = require('express');
const { Sequelize } = require('sequelize');
const { 
  AuthModel, 
  AuthController, 
  AuthMiddleware 
} = require('nodeforge-admin');

const app = express();
app.use(express.json());

// Setup database
const sequelize = new Sequelize(/* config */);
const AdminUser = AuthModel(sequelize);
await sequelize.sync();

// Setup auth
const JWT_SECRET = 'your-secret-key-change-this';
const authController = new AuthController(AdminUser, JWT_SECRET);
const authMiddleware = new AuthMiddleware(JWT_SECRET, AdminUser);

// Auth routes
app.post('/admin/auth/login', (req, res) => authController.login(req, res));
app.post('/admin/auth/logout', (req, res) => authController.logout(req, res));
app.get('/admin/auth/me', 
  authMiddleware.authenticate(), 
  (req, res) => authController.me(req, res)
);

// Protected routes
app.get('/admin/api/users',
  authMiddleware.authenticate(),
  (req, res) => {
    res.json({ users: [] });
  }
);

app.listen(3000);
```

## See Also

- [Rate Limiting](./RATE_LIMITING.md)
- [Audit Logging](./AUDIT_LOGGING.md)
- [Configuration Guide](./CONFIGURATION_GUIDE.md)
- [API Reference](./API_REFERENCE.md)
