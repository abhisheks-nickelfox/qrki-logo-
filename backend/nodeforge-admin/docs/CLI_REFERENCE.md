# NodeForge CLI - Complete Reference

## Overview

The NodeForge CLI provides powerful code generation tools to quickly scaffold admin panels, models, and business logic.

## Installation

The CLI is included with `nodeforge-admin`:

```bash
npm install -g nodeforge-admin
# or use with npx
npx nodeforge <command>
```

---

### `nodeforge scan`

Analyze project compatibility with NodeForge Admin.

**Usage:**
```bash
nodeforge scan-project [path] [options]
nodeforge scan [path] [options]
```

**Arguments:**
- `path` - Project path to scan (default: current directory)

**Options:**
- `-j, --json` - Output results in JSON format
- `-o, --output <file>` - Save results to file

**Example:**
```bash
nodeforge scan
nodeforge scan ./my-project --json
nodeforge scan --output compatibility-report.txt
```

**What It Checks:**
- ORM detection (Sequelize, Prisma, TypeORM)
- Model discovery in common directories
- Field analysis (primary keys, timestamps, foreign keys)
- Relationship analysis (associations and reverse associations)
- Compatibility score (0-100)

**Sample Output:**
```
📊 NodeForge Compatibility Report
========================================

🔧 ORM: Sequelize
📦 Version: ^6.35.2
📋 Models Found: 5
🔗 Relations Found: 8
⚠️  Warnings: 2
🎯 Compatibility Score: 85/100

📋 Models:
  • User (4 fields, 2 associations)
  • Product (7 fields, 2 associations)
  • Category (3 fields, 1 associations)
  • Order (5 fields, 2 associations)
  • OrderItem (4 fields, 2 associations)

🔗 Relations:
  • Product belongsTo Category
  • Category hasMany Product
  • Order belongsTo User
  • User hasMany Order

⚠️  Warnings:
  1. Model "OrderItem" may be missing timestamp fields
  2. Missing reverse association: Product.hasMany(OrderItem)

💡 Recommendations:
  1. Add timestamp fields to OrderItem model
  2. Add missing reverse associations for proper bidirectional relationships
  3. Great! Your project looks highly compatible with NodeForge Admin
```

**Compatibility Score:**
- 80-100: Excellent compatibility
- 60-79: Good compatibility with minor issues
- 40-59: Fair compatibility, some work needed
- 0-39: Poor compatibility, significant changes required

**Exit Codes:**
- 0: Score >= 50 (compatible)
- 1: Score < 50 (not compatible)

---

## Commands

### `nodeforge init`

Initialize a new NodeForge Admin project.

**Usage:**
```bash
nodeforge init <project-name> [options]
```

**Arguments:**
- `project-name` - Name of the project directory to create

**Options:**
- `-d, --database <type>` - Database type: sqlite, postgres, mysql (default: sqlite)
- `-p, --port <number>` - Server port (default: 3000)
- `--skip-install` - Skip npm install

**Interactive Prompts:**
- ORM/Database library (Sequelize recommended)
- Database type
- Server port
- Include React Admin UI?
- Include demo models?
- Include authentication setup?

**Example:**
```bash
nodeforge init my-shop --database postgres --port 4000
```

**Generated Structure:**
```
my-shop/
├── server.js
├── package.json
├── .env
├── .gitignore
├── index.html (if UI included)
├── vite.config.js (if UI included)
├── src/
│   ├── database.js
│   ├── main.jsx (if UI included)
│   ├── models/
│   │   ├── User.js
│   │   ├── Product.js
│   │   └── Category.js
│   ├── admin/
│   │   ├── admin.js
│   │   └── configs/
│   │       ├── user.config.js
│   │       ├── product.config.js
│   │       └── category.config.js
│   ├── middleware/
│   └── seed/
│       └── seedData.js
└── README.md
```

---

### `nodeforge generate model`

Generate a Sequelize model and admin configuration.

**Usage:**
```bash
nodeforge generate model <name> [options]
nodeforge g model <name> [options]
```

**Arguments:**
- `name` - Model name (PascalCase recommended, e.g., Order, ProductCategory)

**Options:**
- `-f, --force` - Overwrite existing files
- `-i, --interactive` - Interactive field definition (coming soon)

**Example:**
```bash
nodeforge generate model Order
nodeforge g model ProductCategory --force
```

**Generated Files:**
- `src/models/<ModelName>.js` - Sequelize model
- `src/admin/configs/<model-name>.config.js` - Admin configuration

**Model Template:**
```javascript
const { DataTypes } = require('sequelize');
const sequelize = require('../database');

const Order = sequelize.define('Order', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  // Add your fields here
}, {
  timestamps: true
});

module.exports = Order;
```

**Config Template:**
```javascript
module.exports = {
  listDisplay: ["id","createdAt"],
  searchFields: ["id"],
  sortableFields: ["id","createdAt"],
  filterFields: []
};
```

---

### `nodeforge generate resource`

Generate a complete resource with model, config, and seed file.

**Usage:**
```bash
nodeforge generate resource <name> [options]
nodeforge g resource <name> [options]
```

**Arguments:**
- `name` - Resource name (PascalCase recommended)

**Options:**
- `-f, --force` - Overwrite existing files

**Example:**
```bash
nodeforge generate resource Customer
nodeforge g resource OrderItem --force
```

**Generated Files:**
- `src/models/<ModelName>.js` - Sequelize model
- `src/admin/configs/<model-name>.config.js` - Admin configuration
- `src/seed/<model-name>.seed.js` - Seed data file

**Seed Template:**
```javascript
const Customer = require('../models/Customer');

async function seedCustomer() {
  const records = await Customer.bulkCreate([
    // Add your seed data here
  ]);
  
  console.log(`✓ Created ${records.length} customers`);
  return records;
}

module.exports = { seedCustomer };
```

---

### `nodeforge generate hook`

Generate a hook file for custom business logic.

**Usage:**
```bash
nodeforge generate hook <name> [options]
nodeforge g hook <name> [options]
```

**Arguments:**
- `name` - Hook name (camelCase recommended, e.g., auditLog, sendEmail)

**Options:**
- `-f, --force` - Overwrite existing files

**Example:**
```bash
nodeforge generate hook auditLog
nodeforge g hook sendNotification --force
```

**Generated File:**
- `src/hooks/<hookName>.js` - Hook file with before/after methods

**Hook Template:**
```javascript
module.exports = {
  before: {
    create: async (ctx) => {
      // Logic before create
    },
    update: async (ctx) => {
      // Logic before update
    },
    delete: async (ctx) => {
      // Logic before delete
    }
  },
  after: {
    create: async (ctx) => {
      // Logic after create
    },
    update: async (ctx) => {
      // Logic after update
    },
    delete: async (ctx) => {
      // Logic after delete
    }
  }
};
```

---

## Naming Conventions

### Model Names
- Use **PascalCase**: `Order`, `ProductCategory`, `UserProfile`
- Generated model file: `Order.js`, `ProductCategory.js`
- Generated config file: `order.config.js`, `product-category.config.js`

### Hook Names
- Use **camelCase**: `auditLog`, `sendEmail`, `validateOrder`
- Generated hook file: `auditLog.js`, `sendEmail.js`

## Workflows

### Workflow 1: Quick Model Creation

```bash
# Generate model
nodeforge g model Product

# Edit model to add fields
# Edit src/models/Product.js

# Run application
npm run dev
```

### Workflow 2: Complete Resource with Seed Data

```bash
# Generate resource
nodeforge g resource Category

# Edit model and add fields
# Edit src/models/Category.js

# Add seed data
# Edit src/seed/category.seed.js

# Seed database
npm run seed

# Run application
npm run dev
```

### Workflow 3: Add Business Logic

```bash
# Generate hook
nodeforge g hook orderNotification

# Implement hook logic
# Edit src/hooks/orderNotification.js

# Register hook in admin config
# Edit src/admin/admin.js

# Run application
npm run dev
```

### Workflow 4: E-commerce Setup

```bash
# Initialize project
npx nodeforge init shop-admin
cd shop-admin

# Generate resources
nodeforge g resource Product
nodeforge g resource Category
nodeforge g resource Order
nodeforge g resource Customer

# Generate hooks
nodeforge g hook orderNotification
nodeforge g hook inventoryUpdate

# Customize models and seed data
# Edit models and seed files

# Seed and run
npm run seed
npm run dev
```

## Error Handling

### Not a NodeForge Project

```
❌ Not a NodeForge project
Run this command in a project created with "nodeforge init"
```

**Solution:** Run the command inside a NodeForge project directory.

### Invalid Project Structure

```
❌ Invalid project structure
Missing required directories.
Expected either:
  - src/models, src/admin, src/admin/configs (standard)
  - models, admin, admin/configs (flat)
```

**Solution:** Ensure your project has the required directory structure.

### File Already Exists

```
❌ Error generating model:
File(s) already exist:
  models/Order.js
  admin/configs/order.config.js

Use --force to overwrite existing files
```

**Solution:** Use the `--force` flag to overwrite existing files.

### Invalid Model Name

```
❌ Invalid model name. Must start with a letter and contain only 
letters, numbers, hyphens, and underscores
```

**Solution:** Use a valid model name (e.g., `Order`, `ProductCategory`).

## Tips and Best Practices

### 1. Use Descriptive Names

```bash
# Good
nodeforge g model ProductCategory
nodeforge g hook sendOrderConfirmation

# Avoid
nodeforge g model pc
nodeforge g hook hook1
```

### 2. Generate Resources for Complete Features

```bash
# Instead of:
nodeforge g model Product
# Then manually creating seed file

# Do:
nodeforge g resource Product
# Gets model + config + seed in one command
```

### 3. Use Force Flag Carefully

```bash
# Be careful - this overwrites files!
nodeforge g model Order --force
```

### 4. Organize Hooks by Purpose

```bash
nodeforge g hook auditLog        # Logging
nodeforge g hook sendEmail       # Notifications
nodeforge g hook validateData    # Validation
nodeforge g hook updateCache     # Cache management
```

### 5. Follow Naming Conventions

- **Models**: PascalCase (`Order`, `ProductCategory`)
- **Hooks**: camelCase (`auditLog`, `sendEmail`)
- **Files**: Generated automatically with correct casing

## Project Structure Support

NodeForge CLI supports two project structures:

### Standard Structure (from `nodeforge init`)

```
project/
├── src/
│   ├── models/
│   ├── admin/
│   │   └── configs/
│   ├── hooks/
│   └── seed/
```

### Flat Structure (legacy/demo)

```
project/
├── models/
├── admin/
│   └── configs/
├── hooks/
└── seed/
```

Both structures are automatically detected and supported.

## Help Commands

```bash
# General help
nodeforge --help
nodeforge -h

# Command-specific help
nodeforge init --help
nodeforge generate --help
nodeforge generate model --help
nodeforge generate resource --help
nodeforge generate hook --help
```

## Version

```bash
nodeforge --version
nodeforge -v
```

## Troubleshooting

### Command Not Found

```bash
# If nodeforge command is not found:
npx nodeforge <command>

# Or install globally:
npm install -g nodeforge-admin
```

### Permission Errors

```bash
# On Linux/Mac, you may need sudo for global install:
sudo npm install -g nodeforge-admin
```

### Module Not Found Errors

```bash
# Ensure dependencies are installed:
npm install

# Or reinstall:
rm -rf node_modules package-lock.json
npm install
```

## Examples

### Example 1: Blog Platform

```bash
npx nodeforge init blog-admin
cd blog-admin

nodeforge g resource Post
nodeforge g resource Comment
nodeforge g resource Author
nodeforge g resource Tag

nodeforge g hook publishNotification
nodeforge g hook commentModeration

npm run seed
npm run dev
```

### Example 2: E-commerce

```bash
npx nodeforge init shop-admin
cd shop-admin

nodeforge g resource Product
nodeforge g resource Category
nodeforge g resource Order
nodeforge g resource Customer
nodeforge g resource Review

nodeforge g hook orderConfirmation
nodeforge g hook inventoryUpdate
nodeforge g hook paymentProcessing

npm run seed
npm run dev
```

### Example 3: CRM

```bash
npx nodeforge init crm-admin
cd crm-admin

nodeforge g resource Contact
nodeforge g resource Company
nodeforge g resource Deal
nodeforge g resource Task

nodeforge g hook activityLog
nodeforge g hook emailSync
nodeforge g hook dealNotification

npm run seed
npm run dev
```

## See Also

- [Main README](README.md) - Framework overview
- [Architecture Documentation](ARCHITECTURE.md) - Technical details
- [API Documentation](API_LAYER_COMPLETE.md) - API reference
- [Hook System](HOOK_API.md) - Hook documentation

## Support

For issues, questions, or contributions:
- GitHub: https://github.com/yourusername/nodeforge-admin
- Documentation: https://nodeforge-admin.dev
- Issues: https://github.com/yourusername/nodeforge-admin/issues
