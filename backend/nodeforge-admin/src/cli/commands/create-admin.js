/**
 * Create Admin Command
 * Creates a new admin user interactively or with flags
 */

const inquirer = require('inquirer');
const chalk = require('chalk');
const bcrypt = require('bcrypt');
const path = require('path');

const ROLES = ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'VIEWER'];

async function createAdmin(options) {
  console.log(chalk.blue.bold('\n🔐 NodeForge Admin - Create Admin User\n'));

  // Load database and models
  const { sequelize, AdminUser } = await loadDatabase(options.config);

  // Get user input (interactive or from flags)
  const userData = await getUserData(options);

  // Validate input
  validateUserData(userData);

  // Check if user already exists
  const existingUser = await AdminUser.findOne({
    where: { username: userData.username }
  });

  if (existingUser) {
    console.log(chalk.red(`\n❌ User '${userData.username}' already exists!`));
    process.exit(1);
  }

  // Hash password
  console.log(chalk.gray('\nHashing password...'));
  const hashedPassword = await bcrypt.hash(userData.password, 10);

  // Create user
  const user = await AdminUser.create({
    username: userData.username,
    email: userData.email,
    password: hashedPassword,
    role: userData.role,
    active: true
  });

  console.log(chalk.green.bold('\n✅ Admin user created successfully!\n'));
  console.log(chalk.gray('User Details:'));
  console.log(chalk.white(`  Username: ${user.username}`));
  console.log(chalk.white(`  Email:    ${user.email}`));
  console.log(chalk.white(`  Role:     ${user.role}`));
  console.log(chalk.white(`  Active:   ${user.active ? 'Yes' : 'No'}`));
  console.log();

  await sequelize.close();
  process.exit(0);
}

async function getUserData(options) {
  // If all options provided, use them (non-interactive mode)
  if (options.username && options.email && options.password) {
    return {
      username: options.username,
      email: options.email,
      password: options.password,
      role: options.role || 'ADMIN'
    };
  }

  // Interactive mode
  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'username',
      message: 'Username:',
      default: options.username,
      validate: (input) => {
        if (!input || input.length < 3) {
          return 'Username must be at least 3 characters';
        }
        if (!/^[a-zA-Z0-9_]+$/.test(input)) {
          return 'Username can only contain letters, numbers, and underscores';
        }
        return true;
      }
    },
    {
      type: 'input',
      name: 'email',
      message: 'Email:',
      default: options.email,
      validate: (input) => {
        if (!input || !input.includes('@')) {
          return 'Please enter a valid email address';
        }
        return true;
      }
    },
    {
      type: 'password',
      name: 'password',
      message: 'Password:',
      mask: '*',
      validate: (input) => {
        if (!input || input.length < 6) {
          return 'Password must be at least 6 characters';
        }
        return true;
      }
    },
    {
      type: 'password',
      name: 'confirmPassword',
      message: 'Confirm Password:',
      mask: '*',
      validate: (input, answers) => {
        if (input !== answers.password) {
          return 'Passwords do not match';
        }
        return true;
      }
    },
    {
      type: 'list',
      name: 'role',
      message: 'Role:',
      choices: [
        { name: 'SUPER_ADMIN - Full system access', value: 'SUPER_ADMIN' },
        { name: 'ADMIN - Full access to all models', value: 'ADMIN' },
        { name: 'EDITOR - Can view, create, and edit', value: 'EDITOR' },
        { name: 'VIEWER - Read-only access', value: 'VIEWER' }
      ],
      default: options.role || 'ADMIN'
    }
  ]);

  return {
    username: answers.username,
    email: answers.email,
    password: answers.password,
    role: answers.role
  };
}

function validateUserData(userData) {
  if (!userData.username || userData.username.length < 3) {
    throw new Error('Username must be at least 3 characters');
  }

  if (!userData.email || !userData.email.includes('@')) {
    throw new Error('Invalid email address');
  }

  if (!userData.password || userData.password.length < 6) {
    throw new Error('Password must be at least 6 characters');
  }

  if (!ROLES.includes(userData.role)) {
    throw new Error(`Invalid role. Must be one of: ${ROLES.join(', ')}`);
  }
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

module.exports = createAdmin;
