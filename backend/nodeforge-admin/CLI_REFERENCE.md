# NodeForge CLI - Complete Reference

## Overview

The NodeForge CLI provides commands for managing admin users in your NodeForge Admin application.

## Installation

The CLI is included with `nodeforge-admin`:

```bash
npm install nodeforge-admin
```

## Usage

Run commands from your project root directory:

```bash
npx nodeforge-admin <command> [options]
```

Or add npm scripts to your `package.json`:

```json
{
  "scripts": {
    "admin:create": "nodeforge-admin create-admin",
    "admin:list": "nodeforge-admin list-admins",
    "admin:password": "nodeforge-admin change-password"
  }
}
```

Then use:

```bash
npm run admin:create
npm run admin:list
npm run admin:password
```

## Commands

### `create-admin`

Create a new admin user interactively or with command-line flags.

**Usage:**
```bash
npx nodeforge-admin create-admin [options]
```

**Options:**
- `-u, --username <username>` - Admin username
- `-e, --email <email>` - Admin email
- `-p, --password <password>` - Admin password
- `-r, --role <role>` - Admin role (SUPER_ADMIN, ADMIN, EDITOR, VIEWER) (default: ADMIN)
- `--config <path>` - Path to database config file (default: ./src/database.js)

**Interactive Mode:**

If you don't provide all required options, the CLI will prompt you interactively:

```bash
npx nodeforge-admin create-admin

🔐 NodeForge Admin - Create Admin User

Loading database from: /path/to/project
✓ Database connected

? Username: john_admin
? Email: john@example.com
? Password: ********
? Confirm Password: ********
? Role: ADMIN - Full access to all models

✅ Admin user created successfully!

User Details:
  Username: john_admin
  Email:    john@example.com
  Role:     ADMIN
  Active:   Yes
```

**Non-Interactive Mode:**

Provide all options for automated scripts:

```bash
npx nodeforge-admin create-admin \
  --username john_admin \
  --email john@example.com \
  --password securepass123 \
  --role ADMIN
```

**Roles:**
- `SUPER_ADMIN` - Full system access (can manage other admins)
- `ADMIN` - Full access to all models
- `EDITOR` - Can view, create, and edit records
- `VIEWER` - Read-only access

---

### `list-admins`

List all admin users in a formatted table.

**Usage:**
```bash
npx nodeforge-admin list-admins [options]
```

**Options:**
- `--config <path>` - Path to database config file (default: ./src/database.js)

**Example Output:**

```bash
npx nodeforge-admin list-admins

📋 NodeForge Admin - Admin Users

Loading database from: /path/to/project
✓ Database connected

┌──────┬────────────┬──────────────────┬─────────────┬────────┬──────────────────┐
│ ID   │ Username   │ Email            │ Role        │ Active │ Last Login       │
├──────┼────────────┼──────────────────┼─────────────┼────────┼──────────────────┤
│ 1    │ admin      │ admin@ex.com     │ SUPER_ADMIN │ ✓      │ Mar 19, 2026...  │
├──────┼────────────┼──────────────────┼─────────────┼────────┼──────────────────┤
│ 2    │ editor1    │ editor@ex.com    │ EDITOR      │ ✓      │ Never            │
└──────┴────────────┴──────────────────┴─────────────┴────────┴──────────────────┘

Total: 2 admin user(s)
```

---

### `change-password`

Change password for an admin user.

**Usage:**
```bash
npx nodeforge-admin change-password [username] [options]
```

**Arguments:**
- `username` - Username of the admin (optional, will prompt if not provided)

**Options:**
- `--current <password>` - Current password
- `--new <password>` - New password
- `--config <path>` - Path to database config file (default: ./src/database.js)

**Interactive Mode:**

```bash
npx nodeforge-admin change-password john_admin

🔑 NodeForge Admin - Change Password

Loading database from: /path/to/project
✓ Database connected

Changing password for: john_admin (john@example.com)

? Current Password: ********
? New Password: ********
? Confirm New Password: ********

✅ Password changed successfully!
```

**Non-Interactive Mode:**

```bash
npx nodeforge-admin change-password john_admin \
  --current oldpass123 \
  --new newpass456
```

---

## Project Structure Requirements

The CLI expects your project to follow this structure:

```
project/
├── src/
│   ├── database.js          # Sequelize instance
│   └── models/
│       ├── index.js         # Exports { sequelize, AdminUser, ... }
│       └── AdminUser.js     # AdminUser model
```

**database.js** should export a Sequelize instance:

```javascript
const { Sequelize } = require('sequelize');
const sequelize = new Sequelize(/* config */);
module.exports = sequelize;
```

**models/index.js** should export models:

```javascript
const sequelize = require('../database');
const AdminUser = require('./AdminUser');

module.exports = {
  sequelize,
  AdminUser
};
```

---

## Error Handling

### Database Connection Failed

```
❌ Failed to load database: Unable to connect to database
```

**Solution:** 
- Check your database configuration in `.env`
- Ensure database server is running
- Verify connection credentials

### AdminUser Model Not Found

```
❌ Failed to load database: AdminUser model not found
```

**Solution:**
- Ensure `AdminUser` model exists in `src/models/AdminUser.js`
- Verify it's exported from `src/models/index.js`
- Check that the model is properly defined

### User Already Exists

```
❌ User 'john_admin' already exists!
```

**Solution:** Choose a different username or use `list-admins` to see existing users.

### Invalid Current Password

```
❌ Current password is incorrect!
```

**Solution:** Verify you're entering the correct current password.

---

## Tips and Best Practices

### 1. Use Strong Passwords

```bash
# Good
--password "MyS3cur3P@ssw0rd!"

# Avoid
--password "123456"
```

### 2. Assign Appropriate Roles

- Use `SUPER_ADMIN` sparingly (only for system administrators)
- Use `ADMIN` for trusted administrators
- Use `EDITOR` for content managers
- Use `VIEWER` for read-only access

### 3. Regular Password Changes

```bash
# Change passwords periodically
npm run admin:password
```

### 4. Audit Admin Users

```bash
# Regularly review admin users
npm run admin:list
```

### 5. Use Environment Variables in Production

Never hardcode passwords in scripts. Use environment variables:

```bash
npx nodeforge-admin create-admin \
  --username "$ADMIN_USERNAME" \
  --email "$ADMIN_EMAIL" \
  --password "$ADMIN_PASSWORD" \
  --role ADMIN
```

---

## Workflows

### Workflow 1: Initial Setup

```bash
# 1. Create initial super admin
npx nodeforge-admin create-admin \
  --username admin \
  --email admin@company.com \
  --password securepass123 \
  --role SUPER_ADMIN

# 2. Verify creation
npx nodeforge-admin list-admins

# 3. Start server
npm start
```

### Workflow 2: Add Team Members

```bash
# Add content editor
npx nodeforge-admin create-admin \
  --username editor_jane \
  --email jane@company.com \
  --password temp123 \
  --role EDITOR

# Add viewer for reports
npx nodeforge-admin create-admin \
  --username viewer_bob \
  --email bob@company.com \
  --password temp456 \
  --role VIEWER

# List all users
npx nodeforge-admin list-admins
```

### Workflow 3: Password Reset

```bash
# User forgot password - admin resets it
npx nodeforge-admin change-password editor_jane \
  --current temp123 \
  --new newSecurePass789
```

---

## Help Commands

```bash
# General help
npx nodeforge-admin --help

# Command-specific help
npx nodeforge-admin create-admin --help
npx nodeforge-admin list-admins --help
npx nodeforge-admin change-password --help
```

## Version

```bash
npx nodeforge-admin --version
```

---

## Examples

### Example 1: E-commerce Team Setup

```bash
# Super admin (owner)
npx nodeforge-admin create-admin \
  --username owner \
  --email owner@shop.com \
  --password ownerpass123 \
  --role SUPER_ADMIN

# Admin (manager)
npx nodeforge-admin create-admin \
  --username manager \
  --email manager@shop.com \
  --password managerpass123 \
  --role ADMIN

# Editor (product manager)
npx nodeforge-admin create-admin \
  --username product_manager \
  --email pm@shop.com \
  --password pmpass123 \
  --role EDITOR

# Viewer (analyst)
npx nodeforge-admin create-admin \
  --username analyst \
  --email analyst@shop.com \
  --password analystpass123 \
  --role VIEWER
```

### Example 2: Blog Platform

```bash
# Chief editor
npx nodeforge-admin create-admin \
  --username chief_editor \
  --email chief@blog.com \
  --password chiefpass123 \
  --role ADMIN

# Content editors
npx nodeforge-admin create-admin \
  --username editor1 \
  --email editor1@blog.com \
  --password editor1pass \
  --role EDITOR

npx nodeforge-admin create-admin \
  --username editor2 \
  --email editor2@blog.com \
  --password editor2pass \
  --role EDITOR
```

---

## See Also

- [Main README](README.md) - Framework overview
- [Authentication Guide](AUTHENTICATION.md) - Authentication setup
- [API Documentation](API_REFERENCE.md) - API reference

## Support

For issues, questions, or contributions:
- GitHub: https://github.com/yourusername/nodeforge-admin
- Issues: https://github.com/yourusername/nodeforge-admin/issues
