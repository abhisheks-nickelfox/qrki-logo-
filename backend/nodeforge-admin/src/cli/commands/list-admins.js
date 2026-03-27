/**
 * List Admins Command
 * Lists all admin users in a formatted table
 */

const chalk = require('chalk');
const Table = require('cli-table3');
const path = require('path');

async function listAdmins(options) {
  console.log(chalk.blue.bold('\n📋 NodeForge Admin - Admin Users\n'));

  // Load database and models
  const { sequelize, AdminUser } = await loadDatabase(options.config);

  // Fetch all admin users
  const users = await AdminUser.findAll({
    attributes: ['id', 'username', 'email', 'role', 'active', 'lastLogin', 'createdAt'],
    order: [['id', 'ASC']]
  });

  if (users.length === 0) {
    console.log(chalk.yellow('No admin users found.'));
    console.log(chalk.gray('\nCreate one with: nodeforge-admin create-admin\n'));
    await sequelize.close();
    process.exit(0);
  }

  // Create table
  const table = new Table({
    head: [
      chalk.cyan('ID'),
      chalk.cyan('Username'),
      chalk.cyan('Email'),
      chalk.cyan('Role'),
      chalk.cyan('Active'),
      chalk.cyan('Last Login')
    ],
    colWidths: [6, 20, 30, 15, 10, 20]
  });

  // Add rows
  users.forEach(user => {
    table.push([
      user.id,
      user.username,
      user.email,
      getRoleColor(user.role),
      user.active ? chalk.green('✓') : chalk.red('✗'),
      user.lastLogin ? formatDate(user.lastLogin) : chalk.gray('Never')
    ]);
  });

  console.log(table.toString());
  console.log(chalk.gray(`\nTotal: ${users.length} admin user(s)\n`));

  await sequelize.close();
  process.exit(0);
}

function getRoleColor(role) {
  switch (role) {
    case 'SUPER_ADMIN':
      return chalk.red.bold(role);
    case 'ADMIN':
      return chalk.yellow(role);
    case 'EDITOR':
      return chalk.blue(role);
    case 'VIEWER':
      return chalk.gray(role);
    default:
      return role;
  }
}

function formatDate(date) {
  const d = new Date(date);
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

async function loadDatabase(configPath) {
  try {
    // Try to load from current working directory
    const projectRoot = process.cwd();
    
    console.log(chalk.gray(`Loading database from: ${projectRoot}`));
    
    // Try to load models index first (preferred approach)
    let sequelize, AdminUser;
    
    try {
      const modelsPath = path.resolve(projectRoot, 'src/models/index.js');
      const models = require(modelsPath);
      sequelize = models.sequelize;
      AdminUser = models.AdminUser;
    } catch (err) {
      // Fallback: try to load database and models separately
      const dbPath = path.resolve(projectRoot, configPath);
      sequelize = require(dbPath);
      
      // Try to find AdminUser in sequelize.models
      AdminUser = sequelize.models.AdminUser;
      
      if (!AdminUser) {
        // Last resort: try to load AdminUser model directly
        const adminUserPath = path.resolve(projectRoot, 'src/models/AdminUser.js');
        AdminUser = require(adminUserPath);
      }
    }
    
    if (!AdminUser) {
      throw new Error('AdminUser model not found. Make sure your database is configured correctly.');
    }

    // Test connection
    await sequelize.authenticate();
    console.log(chalk.green('✓ Database connected\n'));

    return { sequelize, AdminUser };
  } catch (error) {
    console.error(chalk.red('\n❌ Failed to load database:'), error.message);
    console.log(chalk.yellow('\nMake sure you run this command from your project root directory.'));
    console.log(chalk.yellow('Expected structure:'));
    console.log(chalk.yellow('  - src/models/index.js (exports sequelize and AdminUser)'));
    console.log(chalk.yellow('  - src/models/AdminUser.js'));
    console.log(chalk.yellow('  - src/database.js'));
    process.exit(1);
  }
}

module.exports = listAdmins;
