# Hook API Reference

## Overview

The Hook System allows you to inject custom business logic at specific points in the operation lifecycle. Hooks are functions that execute before or after CRUD operations.

---

## Hook Types

### Create Hooks
- `beforeCreate` - Executes before creating a record
- `afterCreate` - Executes after creating a record

### Update Hooks
- `beforeUpdate` - Executes before updating a record
- `afterUpdate` - Executes after updating a record

### Delete Hooks
- `beforeDelete` - Executes before deleting a record
- `afterDelete` - Executes after deleting a record

### Query Hooks
- `beforeFindAll` - Executes before listing records
- `afterFindAll` - Executes after listing records
- `beforeFindOne` - Executes before fetching a single record
- `afterFindOne` - Executes after fetching a single record

---

## Registering Hooks

### Method 1: Via AdminCore.register()

```javascript
admin.register('User', User, {
  hooks: {
    beforeCreate: async (ctx) => {
      // Your logic here
    },
    afterCreate: async (ctx) => {
      // Your logic here
    }
  }
});
```

### Method 2: Via HookManager

```javascript
const hookManager = admin.get('hookManager');

hookManager.register('User', {
  beforeCreate: async (ctx) => {
    // Your logic here
  }
});
```

---

## Hook Context

Every hook receives a `HookContext` object with the following properties:

### Properties

#### Immutable System Properties (Read-Only) 🔒

These properties are **immutable** and cannot be modified by hooks to prevent security vulnerabilities:

```javascript
{
  operation: 'create',      // Operation type - IMMUTABLE
  model: 'User',            // Model name - IMMUTABLE
  user: { ... },            // Current user - IMMUTABLE
  container: ServiceContainer, // DI container - IMMUTABLE
  params: { id: 1 },        // Parameters - IMMUTABLE
  req: { ... }              // Express request object - IMMUTABLE
}
```

**Security Note**: Attempting to modify these properties will throw a `TypeError`:
- **Prevents privilege escalation**: Hooks cannot change `ctx.user` to gain admin access
- **Prevents operation hijacking**: Hooks cannot change `ctx.operation` from 'create' to 'delete'
- **Prevents model switching**: Hooks cannot change `ctx.model` to access different data

#### Mutable Properties ✏️

These properties can be modified by hooks:

```javascript
{
  data: { ... },            // Input data (for create/update) - MUTABLE
  result: { ... },          // Operation result (in after hooks) - MUTABLE
  metadata: { ... }         // Additional metadata - MUTABLE
}
```

### Security Example

```javascript
hookManager.register('Product', {
  beforeCreate: async (ctx) => {
    // ✅ ALLOWED: Modify data
    ctx.data.createdBy = ctx.user.id;
    ctx.data.createdAt = new Date();
    
    // ✅ ALLOWED: Add metadata
    ctx.metadata.source = 'api';
    
    // ❌ FORBIDDEN: Privilege escalation
    try {
      ctx.user = { id: 1, role: 'ADMIN' };
    } catch (error) {
      // TypeError: Cannot modify immutable system property 'user'
    }
    
    // ❌ FORBIDDEN: Operation hijacking
    try {
      ctx.operation = 'delete';
    } catch (error) {
      // TypeError: Cannot modify immutable system property 'operation'
    }
    
    // ❌ FORBIDDEN: Model switching
    try {
      ctx.model = 'User';
    } catch (error) {
      // TypeError: Cannot modify immutable system property 'model'
    }
  }
});
```

### Methods

#### `getService(serviceName)`
Get a service from the DI container.

```javascript
const eventBus = ctx.getService('eventBus');
const modelRegistry = ctx.getService('modelRegistry');
```

#### `getModelMetadata()`
Get metadata for the current model.

```javascript
const metadata = ctx.getModelMetadata();
console.log(metadata.fields); // Array of field definitions
```

#### `getModelConfig()`
Get configuration for the current model.

```javascript
const config = ctx.getModelConfig();
console.log(config.listDisplay); // Fields to display in list view
```

#### `query(operation, model, params)` ⭐ NEW
Execute a controlled query through the framework (includes permission checks).

```javascript
// Count records with permission checks
const count = await ctx.query('count', 'Order', {
  params: { productId: ctx.params.id }
});

// Find records with permission checks
const orders = await ctx.query('findAll', 'Order', {
  params: { limit: 10, filter: { status: 'pending' } }
});
```

#### `count(model, filter)` ⭐ NEW
Count records with controlled access.

```javascript
const orderCount = await ctx.count('Order', { productId: ctx.params.id });
```

#### `find(model, options)` ⭐ NEW
Find records with controlled access.

```javascript
const orders = await ctx.find('Order', { 
  limit: 10, 
  filter: { status: 'pending' } 
});
```

#### `findOne(model, id)` ⭐ NEW
Find one record with controlled access.

```javascript
const order = await ctx.findOne('Order', orderId);
```

#### `can(permission)`
Check if the current user has a permission.

```javascript
const canEdit = await ctx.can('update');
if (!canEdit) {
  throw new Error('Permission denied');
}
```

#### `emit(eventName, data)`
Emit a custom event.

```javascript
await ctx.emit('user:created', {
  userId: ctx.result.id,
  userName: ctx.result.name
});
```

#### `clone(updates)`
Create a copy of the context with updated values.

```javascript
const newCtx = ctx.clone({ data: { ...ctx.data, role: 'VIEWER' } });
```

#### `toJSON()`
Convert context to plain object.

```javascript
const json = ctx.toJSON();
console.log(json);
```

---

## ⚠️ Security Best Practices

### 1. Use Controlled Queries (NOT Direct ORM Access)

❌ **BAD - Direct ORM Access**:
```javascript
{
  beforeDelete: async (ctx) => {
    // DANGEROUS: Bypasses permission checks
    const orderCount = await Order.count({ 
      where: { productId: ctx.params.id } 
    });
  }
}
```

✅ **GOOD - Controlled Framework Access**:
```javascript
{
  beforeDelete: async (ctx) => {
    // SAFE: Goes through permission checks
    const orderCount = await ctx.count('Order', { 
      productId: ctx.params.id 
    });
  }
}
```

### Why This Matters
- Direct ORM access bypasses permission system
- Direct ORM access bypasses validation
- Direct ORM access bypasses performance guards
- Controlled queries maintain security and consistency

### 2. After Hooks Should NOT Mutate Database

❌ **BAD - Database Mutation in After Hook**:
```javascript
{
  afterCreate: async (ctx) => {
    // DANGEROUS: Mutating DB after operation completes
    await Product.update({ featured: true }, { 
      where: { id: ctx.result.id } 
    });
  }
}
```

✅ **GOOD - Side Effects Only**:
```javascript
{
  afterCreate: async (ctx) => {
    // SAFE: Side effects (emails, logs, events)
    await emailService.sendNotification(ctx.result);
    await auditLog.record('product.created', ctx.result);
  }
}
```

### Why This Matters
- After hooks run after transaction commit
- Database mutations can cause inconsistency
- Use before hooks for data changes
- Use after hooks for side effects

---

## Hook Patterns

### 1. Data Transformation

Modify data before it's saved to the database.

```javascript
{
  beforeCreate: async (ctx) => {
    // Hash password
    const hashedPassword = await bcrypt.hash(ctx.data.password, 10);
    return { ...ctx.data, password: hashedPassword };
  }
}
```

### 2. Validation

Validate business rules before operations.

```javascript
{
  beforeUpdate: async (ctx) => {
    if (ctx.data.role === 'ADMIN' && ctx.user.role !== 'SUPER_ADMIN') {
      throw new Error('Only super admins can create admins');
    }
  }
}
```

### 3. Auto-generation

Generate values automatically.

```javascript
{
  beforeCreate: async (ctx) => {
    const sku = `SKU-${Date.now()}-${randomString()}`;
    return { ...ctx.data, sku };
  }
}
```

### 4. Side Effects

Trigger side effects after operations.

```javascript
{
  afterCreate: async (ctx) => {
    // Send welcome email
    await emailService.sendWelcome(ctx.result.email);
  }
}
```

### 5. Cleanup

Clean up related data after deletion.

```javascript
{
  afterDelete: async (ctx) => {
    // Delete related records
    await UserSession.destroy({ where: { userId: ctx.params.id } });
  }
}
```

### 6. Audit Logging

Log all changes for audit trail.

```javascript
{
  afterUpdate: async (ctx) => {
    await AuditLog.create({
      userId: ctx.user.id,
      action: 'update',
      model: ctx.model,
      recordId: ctx.result.id,
      changes: ctx.data
    });
  }
}
```

### 7. Conditional Logic

Execute logic based on conditions.

```javascript
{
  beforeUpdate: async (ctx) => {
    // Auto-update status based on stock
    if (ctx.data.stock !== undefined) {
      return {
        ...ctx.data,
        status: ctx.data.stock > 0 ? 'in_stock' : 'out_of_stock'
      };
    }
  }
}
```

### 8. Prevention

Prevent operations under certain conditions.

```javascript
{
  beforeDelete: async (ctx) => {
    // Prevent deletion of last admin
    const adminCount = await User.count({ where: { role: 'ADMIN' } });
    if (adminCount === 1) {
      throw new Error('Cannot delete last admin');
    }
  }
}
```

---

## Multiple Hooks

You can register multiple hooks for the same event. They execute in the order they were registered.

```javascript
hookManager.register('User', {
  beforeCreate: async (ctx) => {
    console.log('Hook 1');
  }
});

hookManager.register('User', {
  beforeCreate: async (ctx) => {
    console.log('Hook 2');
  }
});

// Output when creating a user:
// Hook 1
// Hook 2
```

---

## Hook Return Values

### Before Hooks

Return modified data to update the operation:

```javascript
{
  beforeCreate: async (ctx) => {
    return {
      ...ctx.data,
      role: 'VIEWER',  // Add default role
      status: 'active' // Add default status
    };
  }
}
```

### After Hooks

After hooks can return modified results (less common):

```javascript
{
  afterCreate: async (ctx) => {
    // Modify result before returning to client
    return {
      ...ctx.result,
      password: undefined // Remove password from response
    };
  }
}
```

### No Return

If a hook doesn't return anything, the operation continues unchanged:

```javascript
{
  afterCreate: async (ctx) => {
    // Just log, don't modify anything
    console.log('User created:', ctx.result.id);
  }
}
```

---

## Error Handling

Hooks can throw errors to prevent operations:

```javascript
{
  beforeCreate: async (ctx) => {
    if (!ctx.data.email) {
      throw new Error('Email is required');
    }
  }
}
```

Errors are automatically wrapped with context:

```javascript
try {
  await admin.execute('create', 'User', { data: {} });
} catch (error) {
  console.log(error.message);   // "Email is required"
  console.log(error.hookType);  // "beforeCreate"
  console.log(error.model);     // "User"
}
```

---

## Hook Management

### Get Hooks

```javascript
const hooks = hookManager.getHooks('User');
console.log(hooks); // { beforeCreate: [...], afterCreate: [...] }
```

### Get Hook Count

```javascript
const count = hookManager.getHookCount('User', 'beforeCreate');
console.log(count); // 2
```

### Clear Hooks

```javascript
// Clear hooks for a specific model
hookManager.clearHooks('User');

// Clear all hooks
hookManager.clearAllHooks();
```

---

## Best Practices

### 1. Keep Hooks Simple

Hooks should do one thing well. If a hook is getting complex, consider breaking it into multiple hooks.

❌ Bad:
```javascript
{
  beforeCreate: async (ctx) => {
    // Hash password
    ctx.data.password = await bcrypt.hash(ctx.data.password, 10);
    
    // Generate username
    ctx.data.username = generateUsername(ctx.data.email);
    
    // Set default role
    ctx.data.role = 'VIEWER';
    
    // Validate email
    if (!isValidEmail(ctx.data.email)) {
      throw new Error('Invalid email');
    }
    
    return ctx.data;
  }
}
```

✅ Good:
```javascript
{
  beforeCreate: async (ctx) => {
    // Hash password
    const hashedPassword = await bcrypt.hash(ctx.data.password, 10);
    return { ...ctx.data, password: hashedPassword };
  }
}

hookManager.register('User', {
  beforeCreate: async (ctx) => {
    // Generate username
    const username = generateUsername(ctx.data.email);
    return { ...ctx.data, username };
  }
});

hookManager.register('User', {
  beforeCreate: async (ctx) => {
    // Validate email
    if (!isValidEmail(ctx.data.email)) {
      throw new Error('Invalid email');
    }
  }
});
```

### 2. Use Descriptive Error Messages

```javascript
❌ throw new Error('Invalid');
✅ throw new Error('Email format is invalid. Expected: user@example.com');
```

### 3. Avoid Side Effects in Before Hooks

Before hooks should focus on data transformation and validation. Side effects (emails, notifications) should go in after hooks.

❌ Bad:
```javascript
{
  beforeCreate: async (ctx) => {
    await emailService.sendWelcome(ctx.data.email); // Side effect
    return ctx.data;
  }
}
```

✅ Good:
```javascript
{
  afterCreate: async (ctx) => {
    await emailService.sendWelcome(ctx.result.email); // Side effect
  }
}
```

### 4. Handle Async Operations Properly

Always use `async/await` for asynchronous operations:

```javascript
{
  beforeCreate: async (ctx) => {
    const hashedPassword = await bcrypt.hash(ctx.data.password, 10);
    return { ...ctx.data, password: hashedPassword };
  }
}
```

### 5. Use Context Methods

Leverage context methods instead of accessing services directly:

❌ Bad:
```javascript
{
  beforeCreate: async (ctx) => {
    const modelRegistry = ctx.container.resolve('modelRegistry');
    const metadata = modelRegistry.getMetadata(ctx.model);
  }
}
```

✅ Good:
```javascript
{
  beforeCreate: async (ctx) => {
    const metadata = ctx.getModelMetadata();
  }
}
```

---

## Common Use Cases

### Password Hashing

```javascript
const bcrypt = require('bcrypt');

admin.register('User', User, {
  hooks: {
    beforeCreate: async (ctx) => {
      const hashedPassword = await bcrypt.hash(ctx.data.password, 10);
      return { ...ctx.data, password: hashedPassword };
    },
    beforeUpdate: async (ctx) => {
      if (ctx.data.password) {
        const hashedPassword = await bcrypt.hash(ctx.data.password, 10);
        return { ...ctx.data, password: hashedPassword };
      }
    }
  }
});
```

### Slug Generation

```javascript
const slugify = require('slugify');

admin.register('Post', Post, {
  hooks: {
    beforeCreate: async (ctx) => {
      const slug = slugify(ctx.data.title, { lower: true });
      return { ...ctx.data, slug };
    }
  }
});
```

### Timestamp Management

```javascript
admin.register('Post', Post, {
  hooks: {
    beforeCreate: async (ctx) => {
      return {
        ...ctx.data,
        createdAt: new Date(),
        updatedAt: new Date()
      };
    },
    beforeUpdate: async (ctx) => {
      return {
        ...ctx.data,
        updatedAt: new Date()
      };
    }
  }
});
```

### Soft Delete

```javascript
admin.register('User', User, {
  hooks: {
    beforeDelete: async (ctx) => {
      // Instead of deleting, mark as deleted
      const adapter = ctx.getService('ormAdapter');
      const model = adapter.getModel(ctx.model);
      await adapter.update(model, ctx.params.id, {
        deletedAt: new Date(),
        status: 'deleted'
      });
      
      // Skip actual deletion
      ctx.skipRemaining = true;
    }
  }
});
```

### Email Notifications

```javascript
admin.register('Order', Order, {
  hooks: {
    afterCreate: async (ctx) => {
      await emailService.sendOrderConfirmation({
        to: ctx.result.customerEmail,
        orderId: ctx.result.id,
        total: ctx.result.total
      });
    },
    afterUpdate: async (ctx) => {
      if (ctx.data.status === 'shipped') {
        await emailService.sendShippingNotification({
          to: ctx.result.customerEmail,
          orderId: ctx.result.id,
          trackingNumber: ctx.result.trackingNumber
        });
      }
    }
  }
});
```

---

## Debugging Hooks

### Log Hook Execution

```javascript
admin.register('User', User, {
  hooks: {
    beforeCreate: async (ctx) => {
      console.log('beforeCreate hook executing');
      console.log('Data:', ctx.data);
      console.log('User:', ctx.user);
      
      // Your logic here
      
      console.log('beforeCreate hook complete');
    }
  }
});
```

### Measure Hook Performance

```javascript
admin.register('User', User, {
  hooks: {
    beforeCreate: async (ctx) => {
      const start = Date.now();
      
      // Your logic here
      
      const duration = Date.now() - start;
      console.log(`beforeCreate hook took ${duration}ms`);
    }
  }
});
```

### Error Tracking

```javascript
admin.register('User', User, {
  hooks: {
    beforeCreate: async (ctx) => {
      try {
        // Your logic here
      } catch (error) {
        console.error('Hook error:', error);
        console.error('Context:', ctx.toJSON());
        throw error;
      }
    }
  }
});
```

---

## API Reference

### HookManager

#### `register(modelName, hooks)`
Register hooks for a model.

**Parameters**:
- `modelName` (string) - Model name
- `hooks` (object) - Hook configuration

**Returns**: void

#### `execute(hookType, context)`
Execute hooks for a specific operation.

**Parameters**:
- `hookType` (string) - Hook type (e.g., 'beforeCreate')
- `context` (object) - Operation context

**Returns**: Promise<object> - Modified context

#### `getHooks(modelName)`
Get all hooks for a model.

**Parameters**:
- `modelName` (string) - Model name

**Returns**: object - Hook configuration

#### `clearHooks(modelName)`
Clear all hooks for a model.

**Parameters**:
- `modelName` (string) - Model name

**Returns**: void

#### `clearAllHooks()`
Clear all hooks for all models.

**Returns**: void

#### `getHookCount(modelName, hookType)`
Get the number of hooks registered for a specific type.

**Parameters**:
- `modelName` (string) - Model name
- `hookType` (string) - Hook type

**Returns**: number - Hook count

---

## Migration Guide

If you're upgrading from Phase 1, hooks are a new feature. No breaking changes to existing code.

### Before (Phase 1)

```javascript
admin.on('before:create', async (ctx) => {
  // Custom logic
});
```

### After (Phase 2)

```javascript
admin.register('User', User, {
  hooks: {
    beforeCreate: async (ctx) => {
      // Custom logic
    }
  }
});
```

Both approaches work! Hooks are more structured and model-specific, while events are more flexible and global.

---

## FAQ

### Q: Can I use both hooks and events?
A: Yes! Hooks and events work together. Hooks are model-specific, events are global.

### Q: What's the performance impact of hooks?
A: Each hook adds ~1-2ms overhead. For most use cases, this is negligible.

### Q: Can hooks be async?
A: Yes! All hooks should be async functions.

### Q: Can I modify the result in after hooks?
A: Yes, but it's less common. After hooks are typically used for side effects.

### Q: What happens if a hook throws an error?
A: The operation is aborted and the error is returned to the client.

### Q: Can I access the database in hooks?
A: Yes! Use `ctx.getService('ormAdapter')` to access the database.

### Q: Can I call other operations in hooks?
A: Yes! Use `admin.execute()` to call other operations.

### Q: Are hooks transactional?
A: Not yet. Transaction support is coming in Phase 3.

---

**Version**: 1.0  
**Last Updated**: 2024-03-03  
**Status**: ✅ Complete
