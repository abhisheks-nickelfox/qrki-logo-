/**
 * Change Password Command
 * Changes password for an admin user
 */

const inquirer = require('inquirer');
const chalk = require('chalk');
const bcrypt = require('bcrypt');
const path = require('path');

async function changePassword(username, options) {
  console.log(chalk.blue.bold('\n🔑 NodeForge Admin - Change Password\n'));

  // Load database and models
  const { sequelize, AdminUser } = await loadDatabase(options.config);

  // Get username if not provided
  if (!username) {
    const answer = await inquirer.prompt([
      {
        type: 'input',
        name: 'username',
        message: 'Username:',
        validate: (input) => {
          if (!input) {
            return 'Username is required';
          }
          return true;
        }
      }
    ]);
    username = answer.username;
  }

  // Find user
  const user = await AdminUser.findOne({
    where: { username }
  });

  if (!user) {
    console.log(chalk.red(`\n❌ User '${username}' not found!`));
    await sequelize.close();
    process.exit(1);
  }

  console.log(chalk.gray(`\nChanging password for: ${chalk.white(user.username)} (${user.email})\n`));

  // Get passwords
  const passwords = await getPasswords(options, user);

  // Verify current password
  const isValid = await bcrypt.compare(passwords.current, user.password);
  if (!isValid) {
    console.log(chalk.red('\n❌ Current password is incorrect!'));
    await sequelize.close();
    process.exit(1);
  }

  // Hash new password
  console.log(chalk.gray('\nHashing new password...'));
  const hashedPassword = await bcrypt.hash(passwords.new, 10);

  // Update password
  await user.update({ password: hashedPassword });

  console.log(chalk.green.bold('\n✅ Password changed successfully!\n'));

  await sequelize.close();
  process.exit(0);
}

async function getPasswords(options, user) {
  // If all options provided, use them (non-interactive mode)
  if (options.current && options.new) {
    return {
      current: options.current,
      new: options.new
    };
  }

  // Interactive mode
  const answers = await inquirer.prompt([
    {
      type: 'password',
      name: 'current',
      message: 'Current Password:',
      mask: '*',
      when: !options.current,
      validate: (input) => {
        if (!input) {
          return 'Current password is required';
        }
        return true;
      }
    },
    {
      type: 'password',
      name: 'new',
      message: 'New Password:',
      mask: '*',
      when: !options.new,
      validate: (input) => {
        if (!input || input.length < 6) {
          return 'Password must be at least 6 characters';
        }
        return true;
      }
    },
    {
      type: 'password',
      name: 'confirm',
      message: 'Confirm New Password:',
      mask: '*',
      when: !options.new,
      validate: (input, answers) => {
        if (input !== answers.new) {
          return 'Passwords do not match';
        }
        return true;
      }
    }
  ]);

  return {
    current: options.current || answers.current,
    new: options.new || answers.new
  };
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

module.exports = changePassword;
