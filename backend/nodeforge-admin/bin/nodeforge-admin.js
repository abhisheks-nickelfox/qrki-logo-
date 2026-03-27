#!/usr/bin/env node

/**
 * NodeForge Admin CLI
 * Command-line tool for managing admin users
 */

const { program } = require('commander');
const chalk = require('chalk');
const path = require('path');
const fs = require('fs');

// Set version from package.json
const packageJson = require('../package.json');
program.version(packageJson.version);

// Configure program
program
  .name('nodeforge-admin')
  .description('NodeForge Admin - CLI tool for managing admin users')
  .usage('<command> [options]');

// Create Admin command
program
  .command('create-admin')
  .description('Create a new admin user (interactive or with flags)')
  .option('-u, --username <username>', 'Admin username')
  .option('-e, --email <email>', 'Admin email')
  .option('-p, --password <password>', 'Admin password')
  .option('-r, --role <role>', 'Admin role (SUPER_ADMIN, ADMIN, EDITOR, VIEWER)', 'ADMIN')
  .option('--config <path>', 'Path to database config file', './src/database.js')
  .action(async (options) => {
    try {
      const createAdmin = require('../src/cli/commands/create-admin');
      await createAdmin(options);
    } catch (error) {
      console.error(chalk.red('Error:'), error.message);
      process.exit(1);
    }
  });

// List Admins command
program
  .command('list-admins')
  .description('List all admin users')
  .option('--config <path>', 'Path to database config file', './src/database.js')
  .action(async (options) => {
    try {
      const listAdmins = require('../src/cli/commands/list-admins');
      await listAdmins(options);
    } catch (error) {
      console.error(chalk.red('Error:'), error.message);
      process.exit(1);
    }
  });

// Change Password command
program
  .command('change-password [username]')
  .description('Change admin user password')
  .option('--current <password>', 'Current password')
  .option('--new <password>', 'New password')
  .option('--config <path>', 'Path to database config file', './src/database.js')
  .action(async (username, options) => {
    try {
      const changePassword = require('../src/cli/commands/change-password');
      await changePassword(username, options);
    } catch (error) {
      console.error(chalk.red('Error:'), error.message);
      process.exit(1);
    }
  });

// Parse arguments
program.parse(process.argv);

// Show help if no command provided
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
