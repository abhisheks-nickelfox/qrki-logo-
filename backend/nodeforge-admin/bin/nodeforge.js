#!/usr/bin/env node

/**
 * NodeForge Admin CLI
 * Command-line tool for scaffolding NodeForge Admin projects
 */

const { program } = require('commander');
const chalk = require('chalk');
const inquirer = require('inquirer');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const packageJson = require('../package.json');
const { registerGenerateCommands } = require('./commands/generate');
const { registerScanCommand } = require('./commands/scan');

program
  .name('nodeforge')
  .description('CLI tool for NodeForge Admin')
  .version(packageJson.version);

// Register generate commands
registerGenerateCommands(program);

// Register scan command
registerScanCommand(program);

/**
 * Init command - Create a new NodeForge Admin project
 */
program
  .command('init [project-name]')
  .description('Create a new NodeForge Admin project')
  .option('-d, --database <type>', 'Database type (sqlite, postgres, mysql)', 'sqlite')
  .option('-p, --port <number>', 'Server port', '3000')
  .option('--skip-install', 'Skip npm install')
  .action(async (projectName, options) => {
    try {
      console.log(chalk.blue.bold('\n🔨 NodeForge Admin - Project Generator\n'));

      // Prompt for project name if not provided
      if (!projectName) {
        const answers = await inquirer.prompt([
          {
            type: 'input',
            name: 'projectName',
            message: 'Project name:',
            default: 'my-admin-panel',
            validate: (input) => {
              if (/^[a-z0-9-_]+$/.test(input)) return true;
              return 'Project name must contain only lowercase letters, numbers, hyphens, and underscores';
            }
          }
        ]);
        projectName = answers.projectName;
      }

      // Prompt for additional configuration
      const config = await inquirer.prompt([
        {
          type: 'list',
          name: 'orm',
          message: 'ORM/Database library:',
          choices: [
            { name: 'Sequelize (Recommended)', value: 'sequelize' },
            { name: 'Prisma (Coming Soon)', value: 'prisma', disabled: 'Not yet available' },
            { name: 'TypeORM (Coming Soon)', value: 'typeorm', disabled: 'Not yet available' }
          ],
          default: 'sequelize'
        },
        {
          type: 'list',
          name: 'database',
          message: 'Database:',
          choices: ['sqlite', 'postgres', 'mysql'],
          default: options.database
        },
        {
          type: 'input',
          name: 'port',
          message: 'Server port:',
          default: options.port,
          validate: (input) => {
            const port = parseInt(input);
            if (port > 0 && port < 65536) return true;
            return 'Port must be between 1 and 65535';
          }
        },
        {
          type: 'confirm',
          name: 'includeUI',
          message: 'Include React Admin UI?',
          default: true
        },
        {
          type: 'confirm',
          name: 'includeDemo',
          message: 'Include demo models (User, Product, Category)?',
          default: true
        },
        {
          type: 'confirm',
          name: 'includeAuth',
          message: 'Include authentication setup?',
          default: false
        }
      ]);

      // Create project directory
      const projectPath = path.join(process.cwd(), projectName);
      
      if (fs.existsSync(projectPath)) {
        console.log(chalk.red(`\n❌ Directory "${projectName}" already exists!`));
        process.exit(1);
      }

      console.log(chalk.green(`\n✓ Creating project directory: ${projectName}`));
      fs.mkdirSync(projectPath, { recursive: true });

      // Generate project files
      await generateProject(projectPath, projectName, config);

      // Install dependencies
      if (!options.skipInstall) {
        console.log(chalk.blue('\n📦 Installing dependencies...'));
        execSync('npm install', { 
          cwd: projectPath,
          stdio: 'inherit' 
        });
      }

      // Success message
      console.log(chalk.green.bold('\n✅ Project created successfully!\n'));
      
      // Show warning if using unsupported ORM
      if (config.orm !== 'sequelize') {
        console.log(chalk.yellow('⚠️  Note: ' + config.orm.toUpperCase() + ' adapter is not yet available.'));
        console.log(chalk.yellow('   The project has been created with placeholder files.'));
        console.log(chalk.yellow('   Please use Sequelize for now or wait for future updates.\n'));
      }
      
      console.log(chalk.cyan('Next steps:'));
      console.log(chalk.white(`  cd ${projectName}`));
      if (options.skipInstall) {
        console.log(chalk.white('  npm install'));
      }
      if (config.includeDemo && config.orm === 'sequelize') {
        console.log(chalk.white('  npm run seed'));
      }
      if (config.includeUI) {
        console.log(chalk.white('  npm run dev        # Start backend + UI'));
      } else {
        console.log(chalk.white('  npm start          # Start backend'));
      }
      console.log(chalk.white(`\n  Backend: http://localhost:${config.port}/api/admin`));
      if (config.includeUI) {
        console.log(chalk.white(`  Admin UI: http://localhost:5173\n`));
      } else {
        console.log();
      }

    } catch (error) {
      console.error(chalk.red('\n❌ Error creating project:'));
      console.error(error.stack || error.message);
      process.exit(1);
    }
  });

/**
 * Generate project files
 */
async function generateProject(projectPath, projectName, config) {
  const { database, port, includeDemo, includeAuth, includeUI } = config;

  // Create directory structure
  const dirs = [
    'src',
    'src/models',
    'src/admin',
    'src/admin/configs',
    'src/middleware'
  ];

  if (includeDemo) {
    dirs.push('src/seed');
  }

  dirs.forEach(dir => {
    fs.mkdirSync(path.join(projectPath, dir), { recursive: true });
  });

  console.log(chalk.green('✓ Created directory structure'));

  // Generate package.json
  generatePackageJson(projectPath, projectName, database, config.orm, includeUI);
  console.log(chalk.green('✓ Generated package.json'));

  // Generate .env
  generateEnvFile(projectPath, database, port);
  console.log(chalk.green('✓ Generated .env'));

  // Generate .gitignore
  generateGitignore(projectPath);
  console.log(chalk.green('✓ Generated .gitignore'));

  // Generate database config
  generateDatabaseConfig(projectPath, database, config.orm);
  console.log(chalk.green('✓ Generated database.js'));

  // Generate server.js
  generateServerFile(projectPath, includeAuth);
  console.log(chalk.green('✓ Generated server.js'));

  // Generate admin config
  generateAdminConfig(projectPath, config.orm);
  console.log(chalk.green('✓ Generated admin configuration'));

  // Generate demo models if requested
  if (includeDemo) {
    generateDemoModels(projectPath);
    generateDemoConfigs(projectPath);
    generateSeedFile(projectPath);
    console.log(chalk.green('✓ Generated demo models and seed data'));
  }

  // Generate UI files if requested
  if (includeUI) {
    generateUIFiles(projectPath, port);
    console.log(chalk.green('✓ Generated React Admin UI'));
  }

  // Generate README
  generateReadme(projectPath, projectName, config);
  console.log(chalk.green('✓ Generated README.md'));
}

/**
 * Generate package.json
 */
function generatePackageJson(projectPath, projectName, database, orm = 'sequelize', includeUI = false) {
  const dependencies = {
    'nodeforge-admin': '^0.3.1',
    'express': '^4.18.2'
  };

  const devDependencies = {
    'nodemon': '^3.0.2'
  };

  const scripts = {
    start: 'node server.js',
    'start:backend': 'node server.js',
    seed: 'node src/seed/seedData.js',
    test: 'echo "Error: no test specified" && exit 1'
  };

  // Add UI dependencies and scripts if requested
  if (includeUI) {
    dependencies['nodeforge-admin-ui'] = '^0.1.0';
    dependencies['react'] = '^18.2.0';
    dependencies['react-dom'] = '^18.2.0';
    
    devDependencies['@vitejs/plugin-react'] = '^4.2.1';
    devDependencies['vite'] = '^5.0.8';
    devDependencies['concurrently'] = '^8.2.2';
    
    scripts.dev = 'concurrently "npm run start:backend" "npm run dev:ui"';
    scripts['dev:ui'] = 'vite';
    scripts['build:ui'] = 'vite build';
  } else {
    scripts.dev = 'nodemon server.js';
  }

  // Add ORM-specific dependencies
  if (orm === 'sequelize') {
    dependencies['sequelize'] = '^6.35.2';
    
    // Add database-specific dependencies
    if (database === 'sqlite') {
      dependencies['sqlite3'] = '^5.1.6';
    } else if (database === 'postgres') {
      dependencies['pg'] = '^8.11.3';
      dependencies['pg-hstore'] = '^2.3.4';
    } else if (database === 'mysql') {
      dependencies['mysql2'] = '^3.6.5';
    }
  } else if (orm === 'prisma') {
    dependencies['prisma'] = '^5.7.0';
    dependencies['@prisma/client'] = '^5.7.0';
  } else if (orm === 'typeorm') {
    dependencies['typeorm'] = '^0.3.17';
    dependencies['reflect-metadata'] = '^0.1.13';
    
    // Add database-specific dependencies
    if (database === 'sqlite') {
      dependencies['sqlite3'] = '^5.1.6';
    } else if (database === 'postgres') {
      dependencies['pg'] = '^8.11.3';
    } else if (database === 'mysql') {
      dependencies['mysql2'] = '^3.6.5';
    }
  }

  const packageJson = {
    name: projectName,
    version: '1.0.0',
    description: 'Admin panel built with NodeForge Admin',
    main: 'server.js',
    scripts,
    keywords: ['admin', 'nodeforge', 'crud'],
    author: '',
    license: 'MIT',
    dependencies,
    devDependencies
  };

  fs.writeFileSync(
    path.join(projectPath, 'package.json'),
    JSON.stringify(packageJson, null, 2)
  );
}

/**
 * Generate .env file
 */
function generateEnvFile(projectPath, database, port) {
  let envContent = `# Server Configuration
PORT=${port}
NODE_ENV=development

# Database Configuration
`;

  if (database === 'sqlite') {
    envContent += `DB_DIALECT=sqlite
DB_STORAGE=./database.db
`;
  } else if (database === 'postgres') {
    envContent += `DB_DIALECT=postgres
DB_HOST=localhost
DB_PORT=5432
DB_NAME=admin_db
DB_USER=postgres
DB_PASSWORD=password
`;
  } else if (database === 'mysql') {
    envContent += `DB_DIALECT=mysql
DB_HOST=localhost
DB_PORT=3306
DB_NAME=admin_db
DB_USER=root
DB_PASSWORD=password
`;
  }

  fs.writeFileSync(path.join(projectPath, '.env'), envContent);
}

/**
 * Generate .gitignore
 */
function generateGitignore(projectPath) {
  const gitignore = `# Dependencies
node_modules/

# Environment
.env
.env.local

# Database
*.db
*.sqlite

# Logs
logs/
*.log

# OS
.DS_Store
Thumbs.db

# IDE
.vscode/
.idea/
*.swp
*.swo
`;

  fs.writeFileSync(path.join(projectPath, '.gitignore'), gitignore);
}

/**
 * Generate database.js
 */
function generateDatabaseConfig(projectPath, database, orm = 'sequelize') {
  let content = '';
  
  if (orm === 'sequelize') {
    content = `/**
 * Database Configuration - Sequelize
 */

require('dotenv').config();
const { Sequelize } = require('sequelize');

const config = {
  dialect: process.env.DB_DIALECT || '${database}',
  logging: process.env.NODE_ENV === 'development' ? console.log : false
};

${database === 'sqlite' ? `
// SQLite configuration
config.storage = process.env.DB_STORAGE || './database.db';
` : `
// Database connection
config.host = process.env.DB_HOST || 'localhost';
config.port = process.env.DB_PORT || ${database === 'postgres' ? '5432' : '3306'};
config.database = process.env.DB_NAME || 'admin_db';
config.username = process.env.DB_USER || '${database === 'postgres' ? 'postgres' : 'root'}';
config.password = process.env.DB_PASSWORD || 'password';
`}

const sequelize = new Sequelize(config);

module.exports = sequelize;
`;
  } else if (orm === 'prisma') {
    content = `/**
 * Database Configuration - Prisma
 * Note: Prisma adapter is coming soon!
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error']
});

module.exports = prisma;
`;
  } else if (orm === 'typeorm') {
    content = `/**
 * Database Configuration - TypeORM
 * Note: TypeORM adapter is coming soon!
 */

require('dotenv').config();
const { DataSource } = require('typeorm');

const AppDataSource = new DataSource({
  type: '${database === 'sqlite' ? 'sqlite' : database === 'postgres' ? 'postgres' : 'mysql'}',
  ${database === 'sqlite' ? `database: process.env.DB_STORAGE || './database.db',` : `
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || ${database === 'postgres' ? '5432' : '3306'},
  username: process.env.DB_USER || '${database === 'postgres' ? 'postgres' : 'root'}',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_NAME || 'admin_db',`}
  synchronize: process.env.NODE_ENV === 'development',
  logging: process.env.NODE_ENV === 'development',
  entities: ['src/models/**/*.js'],
  migrations: ['src/migrations/**/*.js']
});

module.exports = AppDataSource;
`;
  }

  fs.writeFileSync(path.join(projectPath, 'src', 'database.js'), content);
}

/**
 * Generate server.js
 */
function generateServerFile(projectPath, includeAuth) {
  const content = `/**
 * Server Entry Point
 */

require('dotenv').config();
const express = require('express');
const { createRoutes } = require('nodeforge-admin');
const { initializeAdmin } = require('./src/admin/admin');
const sequelize = require('./src/database');

// Initialize Express
const app = express();
app.use(express.json());

// Initialize admin
const admin = initializeAdmin();

// Create admin routes
const adminRoutes = createRoutes(admin);

// Mount admin routes
app.use('/api/admin', adminRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'NodeForge Admin API',
    endpoints: {
      admin: '/api/admin',
      docs: '/api/admin/schema'
    }
  });
});

// Error handler
const errorHandler = admin.get('errorHandler');
app.use(errorHandler.middleware());

// Start server
async function start() {
  try {
    // Sync database
    await sequelize.sync();
    console.log('✓ Database connected');
    
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
      console.log(\`\\n🚀 Server running on http://localhost:\${PORT}\`);
      console.log(\`📚 API: http://localhost:\${PORT}/api/admin\`);
      console.log(\`📊 Schema: http://localhost:\${PORT}/api/admin/schema\\n\`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();
`;

  fs.writeFileSync(path.join(projectPath, 'server.js'), content);
}

/**
 * Generate admin config
 */
function generateAdminConfig(projectPath, orm = 'sequelize') {
  let content = '';
  
  if (orm === 'sequelize') {
    content = `/**
 * Admin Configuration - Sequelize
 */

const { AdminCore, SequelizeAdapter, PermissionEngine } = require('nodeforge-admin');
const sequelize = require('../database');

// Import model configurations
const models = require('../models');

function initializeAdmin() {
  // Create admin instance
  const admin = new AdminCore({
    basePath: '/admin',
    performance: {
      maxPageSize: 100,
      defaultPageSize: 20
    }
  });

  // Initialize with Sequelize adapter
  const adapter = new SequelizeAdapter(sequelize);
  admin.init(adapter);

  // Register permission engine
  const permissionEngine = new PermissionEngine();
  admin.container.instance('permissionEngine', permissionEngine);

  // Register global event listeners
  admin.on('after:create', async (ctx) => {
    console.log(\`[ADMIN] Created \${ctx.model}:\`, ctx.result.id);
  });

  return admin;
}

module.exports = { initializeAdmin };
`;
  } else if (orm === 'prisma') {
    content = `/**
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
`;
  } else if (orm === 'typeorm') {
    content = `/**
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
`;
  }

  fs.writeFileSync(path.join(projectPath, 'src', 'admin', 'admin.js'), content);
}

/**
 * Generate demo models
 */
function generateDemoModels(projectPath) {
  // User model
  const userModel = `/**
 * User Model
 */

const { DataTypes } = require('sequelize');
const sequelize = require('../database');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true
    }
  },
  role: {
    type: DataTypes.ENUM('ADMIN', 'EDITOR', 'VIEWER'),
    defaultValue: 'VIEWER'
  },
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  timestamps: true
});

module.exports = User;
`;

  // Product model
  const productModel = `/**
 * Product Model
 */

const { DataTypes } = require('sequelize');
const sequelize = require('../database');

const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  sku: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  description: {
    type: DataTypes.TEXT
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  stock: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  published: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
}, {
  timestamps: true
});

module.exports = Product;
`;

  // Category model
  const categoryModel = `/**
 * Category Model
 */

const { DataTypes } = require('sequelize');
const sequelize = require('../database');

const Category = sequelize.define('Category', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  slug: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  description: {
    type: DataTypes.TEXT
  }
}, {
  timestamps: true
});

module.exports = Category;
`;

  // Index file
  const indexFile = `/**
 * Models Index
 */

const User = require('./User');
const Product = require('./Product');
const Category = require('./Category');

// Define relationships
Category.hasMany(Product, { foreignKey: 'categoryId' });
Product.belongsTo(Category, { foreignKey: 'categoryId' });

module.exports = {
  User,
  Product,
  Category
};
`;

  fs.writeFileSync(path.join(projectPath, 'src', 'models', 'User.js'), userModel);
  fs.writeFileSync(path.join(projectPath, 'src', 'models', 'Product.js'), productModel);
  fs.writeFileSync(path.join(projectPath, 'src', 'models', 'Category.js'), categoryModel);
  fs.writeFileSync(path.join(projectPath, 'src', 'models', 'index.js'), indexFile);
}

/**
 * Generate demo configs
 */
function generateDemoConfigs(projectPath) {
  const userConfig = `module.exports = {
  listDisplay: ['id', 'name', 'email', 'role', 'active'],
  searchFields: ['name', 'email'],
  sortableFields: ['id', 'name', 'email', 'createdAt'],
  filterFields: ['role', 'active']
};
`;

  const productConfig = `module.exports = {
  listDisplay: ['id', 'name', 'sku', 'price', 'stock', 'published'],
  searchFields: ['name', 'sku', 'description'],
  sortableFields: ['id', 'name', 'price', 'stock', 'createdAt'],
  filterFields: ['published', 'categoryId']
};
`;

  const categoryConfig = `module.exports = {
  listDisplay: ['id', 'name', 'slug'],
  searchFields: ['name', 'slug', 'description'],
  sortableFields: ['id', 'name', 'createdAt']
};
`;

  fs.writeFileSync(path.join(projectPath, 'src', 'admin', 'configs', 'user.config.js'), userConfig);
  fs.writeFileSync(path.join(projectPath, 'src', 'admin', 'configs', 'product.config.js'), productConfig);
  fs.writeFileSync(path.join(projectPath, 'src', 'admin', 'configs', 'category.config.js'), categoryConfig);
}

/**
 * Generate seed file
 */
function generateSeedFile(projectPath) {
  const content = `/**
 * Seed Data Script
 */

const sequelize = require('../database');
const { User, Product, Category } = require('../models');

async function seedData() {
  console.log('Starting database seed...');
  
  try {
    await sequelize.sync({ force: true });
    console.log('✓ Database synced');

    // Create users
    const users = await User.bulkCreate([
      { name: 'Admin User', email: 'admin@example.com', role: 'ADMIN', active: true },
      { name: 'Editor User', email: 'editor@example.com', role: 'EDITOR', active: true },
      { name: 'Viewer User', email: 'viewer@example.com', role: 'VIEWER', active: true }
    ]);
    console.log(\`✓ Created \${users.length} users\`);

    // Create categories
    const categories = await Category.bulkCreate([
      { name: 'Electronics', slug: 'electronics', description: 'Electronic devices and accessories' },
      { name: 'Clothing', slug: 'clothing', description: 'Apparel and fashion items' },
      { name: 'Books', slug: 'books', description: 'Books and publications' }
    ]);
    console.log(\`✓ Created \${categories.length} categories\`);

    // Create products
    const products = await Product.bulkCreate([
      { name: 'Laptop', sku: 'ELEC-001', description: 'High-performance laptop', price: 999.99, stock: 10, published: true, categoryId: categories[0].id },
      { name: 'T-Shirt', sku: 'CLTH-001', description: 'Cotton t-shirt', price: 19.99, stock: 50, published: true, categoryId: categories[1].id },
      { name: 'Novel', sku: 'BOOK-001', description: 'Bestselling novel', price: 14.99, stock: 30, published: true, categoryId: categories[2].id }
    ]);
    console.log(\`✓ Created \${products.length} products\`);

    console.log('\\n✅ Seed completed successfully');
  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
}

if (require.main === module) {
  seedData()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { seedData };
`;

  fs.writeFileSync(path.join(projectPath, 'src', 'seed', 'seedData.js'), content);
}

/**
 * Generate UI files
 */
function generateUIFiles(projectPath, port) {
  // Generate index.html
  const indexHtml = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Admin Panel</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
`;

  // Generate vite.config.js
  const viteConfig = `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:${port}',
        changeOrigin: true
      }
    }
  }
});
`;

  // Generate src/main.jsx
  const mainJsx = `import React from 'react';
import ReactDOM from 'react-dom/client';
import { AdminUI } from 'nodeforge-admin-ui';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AdminUI
      apiUrl="http://localhost:${port}/api/admin"
      title="Admin Panel"
    />
  </React.StrictMode>
);
`;

  fs.writeFileSync(path.join(projectPath, 'index.html'), indexHtml);
  fs.writeFileSync(path.join(projectPath, 'vite.config.js'), viteConfig);
  fs.mkdirSync(path.join(projectPath, 'src'), { recursive: true });
  fs.writeFileSync(path.join(projectPath, 'src', 'main.jsx'), mainJsx);
}

/**
 * Generate README
 */
function generateReadme(projectPath, projectName, config) {
  const content = `# ${projectName}

Admin panel built with [NodeForge Admin](https://github.com/yourusername/nodeforge-admin).

## Setup

### Install Dependencies
\`\`\`bash
npm install
\`\`\`

${config.includeDemo ? `### Seed Database
\`\`\`bash
npm run seed
\`\`\`
` : ''}
### Start Server
\`\`\`bash
${config.includeUI ? 'npm run dev        # Start backend + UI' : 'npm start          # Start backend'}
\`\`\`

${config.includeUI ? `
## URLs

- Backend API: http://localhost:${config.port}/api/admin
- Admin UI: http://localhost:5173
` : `
Server runs on http://localhost:${config.port}
`}

## API Endpoints

- \`GET /api/admin/:model\` - List records
- \`GET /api/admin/:model/:id\` - Get record
- \`POST /api/admin/:model\` - Create record
- \`PUT /api/admin/:model/:id\` - Update record
- \`DELETE /api/admin/:model/:id\` - Delete record
- \`POST /api/admin/:model/bulk-delete\` - Bulk delete
- \`POST /api/admin/:model/bulk-update\` - Bulk update
- \`GET /api/admin/schema\` - Get schema metadata

## Configuration

- Database: ${config.database}
- Port: ${config.port}
${config.includeDemo ? '- Demo models: User, Product, Category' : ''}
${config.includeUI ? '- Admin UI: React-based admin panel' : ''}

## Documentation

See [NodeForge Admin Documentation](https://github.com/yourusername/nodeforge-admin) for more information.
`;

  fs.writeFileSync(path.join(projectPath, 'README.md'), content);
}

// Parse command line arguments
program.parse();
