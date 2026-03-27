# Plugin System

Extend NodeForge Admin with custom plugins for additional functionality.

## Overview

The Plugin System allows you to extend NodeForge Admin with custom functionality through a safe, validated plugin architecture. Plugins can subscribe to events, add custom routes, modify data, and more.

## Features

- Safe plugin installation with validation
- API version compatibility checks
- Plugin lifecycle management (install, initialize, destroy)
- Security warnings for dangerous operations
- Event-based architecture
- Plugin metadata and discovery
- Graceful error handling

## Creating a Plugin

### Basic Plugin Structure

```javascript
const { BasePlugin } = require('nodeforge-admin');

class MyPlugin extends BasePlugin {
  constructor(options = {}) {
    super(options);
    this.name = 'my-plugin';
    this.version = '1.0.0';
    this.apiVersion = '1.0';
    this.description = 'My custom plugin';
    this.author = 'Your Name';
  }

  async install(admin) {
    // Called when plugin is registered
    console.log('Installing MyPlugin...');
    
    // Subscribe to events
    admin.on('User.create', async (data) => {
      console.log('User created:', data.record.email);
    });
  }

  async initialize(admin) {
    // Called when admin is initialized (optional)
    console.log('Initializing MyPlugin...');
  }

  async destroy() {
    // Called on shutdown (optional)
    console.log('Destroying MyPlugin...');
  }
}

module.exports = MyPlugin;
```

### Plugin Lifecycle

1. **install()** - Called when plugin is registered with `admin.use()`
2. **initialize()** - Called when `admin.initializePlugins()` is called
3. **destroy()** - Called on shutdown or when plugin is unregistered

## Registering Plugins

```javascript
const { AdminCore } = require('nodeforge-admin');
const MyPlugin = require('./plugins/MyPlugin');

const admin = new AdminCore();
admin.init(adapter);

// Register plugin
await admin.use(new MyPlugin());

// Initialize all plugins
await admin.initializePlugins();
```

## Plugin Examples

### Email Notification Plugin

```javascript
class EmailNotificationPlugin extends BasePlugin {
  constructor() {
    super();
    this.name = 'email-notification';
    this.version = '1.0.0';
    this.apiVersion = '1.0';
    this.description = 'Sends email notifications';
  }

  async install(admin) {
    // Send welcome email on user creation
    admin.on('User.create', async (data) => {
      await this.sendEmail(data.record.email, 'Welcome!');
    });

    // Send notification on password change
    admin.on('User.update', async (data) => {
      if (data.changes.password) {
        await this.sendEmail(data.record.email, 'Password Changed');
      }
    });
  }

  async sendEmail(to, subject) {
    // Email sending logic
    console.log(`Sending email to ${to}: ${subject}`);
  }
}
```

### Audit Trail Plugin

```javascript
class AuditTrailPlugin extends BasePlugin {
  constructor() {
    super();
    this.name = 'audit-trail';
    this.version = '1.0.0';
    this.apiVersion = '1.0';
    this.description = 'Logs all operations';
  }

  async install(admin) {
    // Log all CRUD operations
    admin.on('*.create', (data) => this.log('CREATE', data));
    admin.on('*.update', (data) => this.log('UPDATE', data));
    admin.on('*.delete', (data) => this.log('DELETE', data));
  }

  log(action, data) {
    console.log(`[AUDIT] ${action} on ${data.record?.constructor?.name}`);
  }
}
```

### Data Validation Plugin

```javascript
class DataValidationPlugin extends BasePlugin {
  constructor(options = {}) {
    super(options);
    this.name = 'data-validation';
    this.version = '1.0.0';
    this.apiVersion = '1.0';
    this.rules = options.rules || {};
  }

  async install(admin) {
    // Register validation hooks
    admin.registerHook('User', {
      beforeCreate: async (data) => {
        return this.validateEmail(data);
      },
      beforeUpdate: async (data) => {
        return this.validateEmail(data);
      }
    });
  }

  validateEmail(data) {
    if (data.email && !data.email.includes('@')) {
      throw new Error('Invalid email format');
    }
    return data;
  }
}
```

### Custom Route Plugin

```javascript
class CustomRoutePlugin extends BasePlugin {
  constructor() {
    super();
    this.name = 'custom-routes';
    this.version = '1.0.0';
    this.apiVersion = '1.0';
  }

  async install(admin) {
    // Add custom routes
    const router = admin.get('router');
    
    router.get('/admin/api/stats', async (req, res) => {
      const stats = await this.getStats(admin);
      res.json(stats);
    });
  }

  async getStats(admin) {
    // Calculate statistics
    return {
      totalUsers: 100,
      totalPosts: 500
    };
  }
}
```

## Plugin Validation

Plugins are automatically validated before installation:

```javascript
// Validation checks:
// - Extends BasePlugin
// - Has install() method
// - Has unique name
// - API version is compatible
// - Version is in semver format

const validation = pluginValidator.validate(plugin);
if (!validation.valid) {
  console.error('Validation errors:', validation.errors);
}
```

## Security Checks

Plugins are scanned for potentially dangerous operations:

```javascript
// Security warnings for:
// - File system access (require('fs'))
// - Network access (require('http'), require('https'))
// - Dangerous methods (eval, exec, spawn)

const securityCheck = pluginValidator.checkSecurity(plugin);
if (!securityCheck.safe) {
  console.warn('Security warnings:', securityCheck.warnings);
}
```

## Plugin Manager API

### Register Plugin

```javascript
await admin.use(new MyPlugin());
```

### Get Plugin

```javascript
const plugin = admin.getPluginManager().get('my-plugin');
```

### List Plugins

```javascript
const plugins = admin.getPluginManager().list();
plugins.forEach(plugin => {
  console.log(`${plugin.name} v${plugin.version}`);
});
```

### Unregister Plugin

```javascript
await admin.getPluginManager().unregister('my-plugin');
```

### Check if Plugin Exists

```javascript
const exists = admin.getPluginManager().has('my-plugin');
```

## Event System

Plugins can subscribe to events:

```javascript
// Model-specific events
admin.on('User.create', handler);
admin.on('User.update', handler);
admin.on('User.delete', handler);

// Wildcard events
admin.on('*.create', handler);  // All create events
admin.on('User.*', handler);    // All User events

// System events
admin.on('plugin.installed', handler);
admin.on('plugin.unregistered', handler);
admin.on('operation.error', handler);
```

## Best Practices

1. **Use unique plugin names** - Avoid conflicts with other plugins
2. **Validate options** - Check plugin options in constructor
3. **Handle errors gracefully** - Don't crash the admin panel
4. **Clean up resources** - Implement destroy() method
5. **Document your plugin** - Provide clear documentation
6. **Test thoroughly** - Test with different configurations
7. **Version properly** - Use semantic versioning
8. **Specify API version** - Ensure compatibility

## Plugin Configuration

Pass options to plugins:

```javascript
const plugin = new MyPlugin({
  apiKey: 'your-api-key',
  enabled: true,
  timeout: 5000
});

await admin.use(plugin);
```

## Error Handling

Plugins should handle errors gracefully:

```javascript
async install(admin) {
  try {
    // Plugin logic
  } catch (error) {
    console.error(`Plugin ${this.name} error:`, error);
    // Don't throw - allow other plugins to work
  }
}
```

## Complete Example

```javascript
const { AdminCore, SequelizeAdapter, BasePlugin } = require('nodeforge-admin');

// Create custom plugin
class WelcomeEmailPlugin extends BasePlugin {
  constructor() {
    super();
    this.name = 'welcome-email';
    this.version = '1.0.0';
    this.apiVersion = '1.0';
    this.description = 'Sends welcome emails to new users';
  }

  async install(admin) {
    admin.on('User.create', async (data) => {
      await this.sendWelcomeEmail(data.record);
    });
  }

  async sendWelcomeEmail(user) {
    console.log(`Sending welcome email to ${user.email}`);
    // Email sending logic here
  }
}

// Setup admin
const admin = new AdminCore();
admin.init(adapter);

// Register plugin
await admin.use(new WelcomeEmailPlugin());
await admin.initializePlugins();

// Plugin is now active and will send emails on user creation
```

## See Also

- [Hooks & Lifecycle](./HOOK_API.md)
- [Event System](./ARCHITECTURE_V2_REFINED.md#eventbus)
- [API Reference](./API_REFERENCE.md)
- [Examples](./examples/plugin-example.js)
