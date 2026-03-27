# NodeForge Admin CLI - Interactive Demo

This document shows exactly what the user sees when running the CLI.

---

## Command: `nodeforge init`

When you run `nodeforge init`, you get an interactive prompt with the following questions:

### 1. Project Name
```
? Project name: my-admin-panel
```
- Default: `my-admin-panel`
- Validation: Only lowercase letters, numbers, hyphens, and underscores

### 2. ORM Selection ✅
```
? ORM/Database library: (Use arrow keys)
❯ Sequelize (Recommended)
  - Prisma (Coming Soon) (Not yet available)
  - TypeORM (Coming Soon) (Not yet available)
```
- **Sequelize**: ✅ Available now (recommended)
- **Prisma**: ⏳ Coming soon (disabled, shows warning)
- **TypeORM**: ⏳ Coming soon (disabled, shows warning)

### 3. Database Selection
```
? Database: (Use arrow keys)
❯ sqlite
  postgres
  mysql
```
- **SQLite**: Default, no setup required
- **PostgreSQL**: Requires PostgreSQL server
- **MySQL**: Requires MySQL server

### 4. Server Port
```
? Server port: 3000
```
- Default: `3000`
- Validation: Must be between 1 and 65535

### 5. Demo Models
```
? Include demo models (User, Product, Category)? (Y/n)
```
- **Yes** (default): Generates User, Product, Category models with seed data
- **No**: Empty project, you add your own models

### 6. Authentication Setup
```
? Include authentication setup? (y/N)
```
- **Yes**: Includes authentication boilerplate (placeholder for now)
- **No** (default): No authentication

---

## Complete Example Session

```bash
$ nodeforge init

🔨 NodeForge Admin - Project Generator

? Project name: my-ecommerce-admin
? ORM/Database library: Sequelize (Recommended)
? Database: sqlite
? Server port: 3000
? Include demo models (User, Product, Category)? Yes
? Include authentication setup? No

✓ Creating project directory: my-ecommerce-admin
✓ Created directory structure
✓ Generated package.json
✓ Generated .env
✓ Generated .gitignore
✓ Generated database.js
✓ Generated server.js
✓ Generated admin configuration
✓ Generated demo models and seed data
✓ Generated README.md

📦 Installing dependencies...
[npm install output...]

✅ Project created successfully!

Next steps:
  cd my-ecommerce-admin
  npm run seed
  npm start

  Open http://localhost:3000/api/admin
```

---

## ORM Selection Details

### When User Selects Sequelize ✅
```
✓ Generated admin configuration
```
- Creates working Sequelize adapter configuration
- Includes all necessary dependencies
- Ready to use immediately

### When User Selects Prisma ⚠️
```
⚠️  Note: PRISMA adapter is not yet available.
   The project has been created with placeholder files.
   Please use Sequelize for now or wait for future updates.
```
- Creates placeholder files
- Shows warning message
- Includes Prisma dependencies in package.json
- Admin config throws error with helpful message

### When User Selects TypeORM ⚠️
```
⚠️  Note: TYPEORM adapter is not yet available.
   The project has been created with placeholder files.
   Please use Sequelize for now or wait for future updates.
```
- Creates placeholder files
- Shows warning message
- Includes TypeORM dependencies in package.json
- Admin config throws error with helpful message

---

## Generated Files by ORM

### Sequelize (Working) ✅

**src/database.js**
```javascript
const { Sequelize } = require('sequelize');

const config = {
  dialect: process.env.DB_DIALECT || 'sqlite',
  logging: process.env.NODE_ENV === 'development' ? console.log : false
};

config.storage = process.env.DB_STORAGE || './database.db';

const sequelize = new Sequelize(config);

module.exports = sequelize;
```

**src/admin/admin.js**
```javascript
const { AdminCore, SequelizeAdapter, PermissionEngine } = require('nodeforge-admin');
const sequelize = require('../database');

function initializeAdmin() {
  const admin = new AdminCore({
    basePath: '/admin',
    performance: {
      maxPageSize: 100,
      defaultPageSize: 20
    }
  });

  const adapter = new SequelizeAdapter(sequelize);
  admin.init(adapter);

  const permissionEngine = new PermissionEngine();
  admin.container.instance('permissionEngine', permissionEngine);

  admin.on('after:create', async (ctx) => {
    console.log(`[ADMIN] Created ${ctx.model}:`, ctx.result.id);
  });

  return admin;
}

module.exports = { initializeAdmin };
```

### Prisma (Placeholder) ⏳

**src/database.js**
```javascript
/**
 * Database Configuration - Prisma
 * Note: Prisma adapter is coming soon!
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error']
});

module.exports = prisma;
```

**src/admin/admin.js**
```javascript
/**
 * Admin Configuration - Prisma
 * Note: Prisma adapter is coming soon!
 * This is a placeholder for future Prisma support.
 */

const { AdminCore, PermissionEngine } = require('nodeforge-admin');
// const { PrismaAdapter } = require('nodeforge-admin'); // Coming soon!
const prisma = require('../database');

function initializeAdmin() {
  console.warn('⚠️  Prisma adapter is not yet available. Please use Sequelize for now.');
  console.warn('   Follow updates at: https://github.com/yourusername/nodeforge-admin');
  
  throw new Error('Prisma adapter not yet implemented. Please use Sequelize.');
}

module.exports = { initializeAdmin };
```

### TypeORM (Placeholder) ⏳

**src/database.js**
```javascript
/**
 * Database Configuration - TypeORM
 * Note: TypeORM adapter is coming soon!
 */

require('dotenv').config();
const { DataSource } = require('typeorm');

const AppDataSource = new DataSource({
  type: 'sqlite',
  database: process.env.DB_STORAGE || './database.db',
  synchronize: process.env.NODE_ENV === 'development',
  logging: process.env.NODE_ENV === 'development',
  entities: ['src/models/**/*.js'],
  migrations: ['src/migrations/**/*.js']
});

module.exports = AppDataSource;
```

**src/admin/admin.js**
```javascript
/**
 * Admin Configuration - TypeORM
 * Note: TypeORM adapter is coming soon!
 * This is a placeholder for future TypeORM support.
 */

const { AdminCore, PermissionEngine } = require('nodeforge-admin');
// const { TypeORMAdapter } = require('nodeforge-admin'); // Coming soon!
const AppDataSource = require('../database');

function initializeAdmin() {
  console.warn('⚠️  TypeORM adapter is not yet available. Please use Sequelize for now.');
  console.warn('   Follow updates at: https://github.com/yourusername/nodeforge-admin');
  
  throw new Error('TypeORM adapter not yet implemented. Please use Sequelize.');
}

module.exports = { initializeAdmin };
```

---

## Command Line Options

You can skip the interactive prompts using command line options:

```bash
# Create project with all defaults
nodeforge init my-project

# Specify database
nodeforge init my-project --database postgres

# Specify port
nodeforge init my-project --port 4000

# Skip npm install
nodeforge init my-project --skip-install

# Combine options
nodeforge init my-project --database mysql --port 8080 --skip-install
```

**Note**: ORM selection is only available through interactive prompts, not as a command line option.

---

## Testing the CLI

### Test Version
```bash
$ nodeforge --version
0.3.1
```

### Test Help
```bash
$ nodeforge --help
Usage: nodeforge [options] [command]

CLI tool for NodeForge Admin

Options:
  -V, --version                  output the version number
  -h, --help                     display help for command

Commands:
  init [options] [project-name]  Create a new NodeForge Admin project
  help [command]                 display help for command
```

### Test Init Help
```bash
$ nodeforge init --help
Usage: nodeforge init [options] [project-name]

Create a new NodeForge Admin project

Options:
  -d, --database <type>  Database type (sqlite, postgres, mysql) (default: "sqlite")
  -p, --port <number>    Server port (default: "3000")
  --skip-install         Skip npm install
  -h, --help             display help for command
```

---

## User Experience Flow

### Scenario 1: User Wants Sequelize (Recommended) ✅

1. User runs `nodeforge init`
2. Selects "Sequelize (Recommended)"
3. Chooses database (SQLite, PostgreSQL, MySQL)
4. Project is created with working Sequelize setup
5. User can immediately run `npm start` and it works

**Result**: ✅ Working project, ready to use

### Scenario 2: User Wants Prisma ⚠️

1. User runs `nodeforge init`
2. Tries to select "Prisma (Coming Soon)" but it's disabled
3. Sees message: "Not yet available"
4. Must select Sequelize instead

**Result**: ⚠️ User is informed Prisma is not ready yet

### Scenario 3: User Wants TypeORM ⚠️

1. User runs `nodeforge init`
2. Tries to select "TypeORM (Coming Soon)" but it's disabled
3. Sees message: "Not yet available"
4. Must select Sequelize instead

**Result**: ⚠️ User is informed TypeORM is not ready yet

---

## Future: When Prisma/TypeORM Are Ready

When Prisma and TypeORM adapters are implemented:

1. Remove `disabled: 'Not yet available'` from choices
2. Update admin config to use actual adapters
3. Update warning messages
4. Test thoroughly
5. Update documentation

**Example (Future)**:
```javascript
{
  type: 'list',
  name: 'orm',
  message: 'ORM/Database library:',
  choices: [
    { name: 'Sequelize (Recommended)', value: 'sequelize' },
    { name: 'Prisma', value: 'prisma' },  // ✅ Now available
    { name: 'TypeORM', value: 'typeorm' }  // ✅ Now available
  ],
  default: 'sequelize'
}
```

---

## Summary

✅ **ORM Selection IS Implemented**
- User sees ORM selection prompt
- Sequelize is available and working
- Prisma and TypeORM are shown but disabled
- Clear warning messages when unsupported ORM is selected

✅ **User Experience**
- Interactive prompts guide the user
- Clear feedback on what's available
- Helpful error messages
- Future-proof design (easy to enable Prisma/TypeORM later)

✅ **Ready for Publication**
- CLI works correctly
- ORM selection is functional
- Documentation is complete
- Package is ready for NPM

