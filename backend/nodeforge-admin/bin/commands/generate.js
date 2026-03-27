/**
 * Generate Command
 * Scaffolds models, resources, and hooks
 */

const chalk = require('chalk');
const { isNodeForgeProject, validateProjectStructure } = require('../utils/projectDetector');
const { generateModel } = require('../generators/modelGenerator');
const { generateResource } = require('../generators/resourceGenerator');
const { generateHook } = require('../generators/hookGenerator');

/**
 * Validate model name
 */
function validateModelName(name) {
  if (!name) {
    throw new Error('Model name is required');
  }
  
  // Check for valid characters (letters, numbers, hyphens, underscores)
  if (!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(name)) {
    throw new Error(
      'Invalid model name. Must start with a letter and contain only letters, numbers, hyphens, and underscores'
    );
  }
  
  return true;
}

/**
 * Generate model command handler
 */
async function generateModelCommand(name, options) {
  try {
    // Validate project
    if (!isNodeForgeProject()) {
      console.error(chalk.red('\n❌ Not a NodeForge project'));
      console.error(chalk.yellow('Run this command in a project created with "nodeforge init"\n'));
      process.exit(1);
    }
    
    // Validate project structure
    let structure;
    try {
      structure = validateProjectStructure();
    } catch (error) {
      console.error(chalk.red('\n❌ Invalid project structure'));
      console.error(chalk.yellow(error.message + '\n'));
      process.exit(1);
    }
    
    // Validate model name
    try {
      validateModelName(name);
    } catch (error) {
      console.error(chalk.red('\n❌ ' + error.message + '\n'));
      process.exit(1);
    }
    
    // Generate model
    console.log(chalk.blue('\n🔨 Generating model...\n'));
    
    const result = await generateModel(name, {
      force: options.force,
      fields: [] // TODO: Add interactive mode support
    });
    
    // Success message
    console.log(chalk.green('✓ Generated model: ') + chalk.white(result.modelPath));
    console.log(chalk.green('✓ Generated config: ') + chalk.white(result.configPath));
    
    console.log(chalk.cyan('\nNext steps:'));
    console.log(chalk.white('  1. Customize the model fields in ' + result.modelPath));
    console.log(chalk.white('  2. Update admin config in ' + result.configPath));
    console.log(chalk.white('  3. Run: npm run dev\n'));
    
  } catch (error) {
    console.error(chalk.red('\n❌ Error generating model:'));
    console.error(chalk.red(error.stack || error.message));
    console.error();
    process.exit(1);
  }
}

/**
 * Generate resource command handler
 */
async function generateResourceCommand(name, options) {
  try {
    // Validate project
    if (!isNodeForgeProject()) {
      console.error(chalk.red('\n❌ Not a NodeForge project'));
      console.error(chalk.yellow('Run this command in a project created with "nodeforge init"\n'));
      process.exit(1);
    }
    
    // Validate project structure
    let structure;
    try {
      structure = validateProjectStructure();
    } catch (error) {
      console.error(chalk.red('\n❌ Invalid project structure'));
      console.error(chalk.yellow(error.message + '\n'));
      process.exit(1);
    }
    
    // Validate model name
    try {
      validateModelName(name);
    } catch (error) {
      console.error(chalk.red('\n❌ ' + error.message + '\n'));
      process.exit(1);
    }
    
    // Generate resource
    console.log(chalk.blue('\n🔨 Generating resource...\n'));
    
    const result = await generateResource(name, {
      force: options.force,
      fields: []
    });
    
    // Success message
    console.log(chalk.green('✓ Generated model: ') + chalk.white(result.modelPath));
    console.log(chalk.green('✓ Generated config: ') + chalk.white(result.configPath));
    console.log(chalk.green('✓ Generated seed: ') + chalk.white(result.seedPath));
    
    console.log(chalk.cyan('\nNext steps:'));
    console.log(chalk.white('  1. Customize the model fields in ' + result.modelPath));
    console.log(chalk.white('  2. Add seed data in ' + result.seedPath));
    console.log(chalk.white('  3. Run: npm run seed'));
    console.log(chalk.white('  4. Run: npm run dev\n'));
    
  } catch (error) {
    console.error(chalk.red('\n❌ Error generating resource:'));
    console.error(chalk.red(error.stack || error.message));
    console.error();
    process.exit(1);
  }
}

/**
 * Generate hook command handler
 */
async function generateHookCommand(name, options) {
  try {
    // Validate project
    if (!isNodeForgeProject()) {
      console.error(chalk.red('\n❌ Not a NodeForge project'));
      console.error(chalk.yellow('Run this command in a project created with "nodeforge init"\n'));
      process.exit(1);
    }
    
    // Validate project structure
    let structure;
    try {
      structure = validateProjectStructure();
    } catch (error) {
      console.error(chalk.red('\n❌ Invalid project structure'));
      console.error(chalk.yellow(error.message + '\n'));
      process.exit(1);
    }
    
    // Validate hook name
    if (!name) {
      console.error(chalk.red('\n❌ Hook name is required\n'));
      process.exit(1);
    }
    
    // Generate hook
    console.log(chalk.blue('\n🔨 Generating hook...\n'));
    
    const result = await generateHook(name, {
      force: options.force
    });
    
    // Success message
    console.log(chalk.green('✓ Generated hook: ') + chalk.white(result.hookPath));
    
    console.log(chalk.cyan('\nNext steps:'));
    console.log(chalk.white('  1. Customize the hook logic in ' + result.hookPath));
    console.log(chalk.white('  2. Register the hook in your admin configuration'));
    console.log(chalk.white('  3. Run: npm run dev\n'));
    
  } catch (error) {
    console.error(chalk.red('\n❌ Error generating hook:'));
    console.error(chalk.red(error.stack || error.message));
    console.error();
    process.exit(1);
  }
}

/**
 * Register generate commands
 */
function registerGenerateCommands(program) {
  const generate = program
    .command('generate')
    .alias('g')
    .description('Generate code scaffolding');
  
  // Generate model command
  generate
    .command('model <name>')
    .description('Generate a Sequelize model and admin config')
    .option('-f, --force', 'Overwrite existing files')
    .option('-i, --interactive', 'Interactive field definition (coming soon)')
    .action(generateModelCommand);
  
  // Generate resource command
  generate
    .command('resource <name>')
    .description('Generate a complete resource (model + config + seed)')
    .option('-f, --force', 'Overwrite existing files')
    .action(generateResourceCommand);
  
  // Generate hook command
  generate
    .command('hook <name>')
    .description('Generate a hook file')
    .option('-f, --force', 'Overwrite existing files')
    .action(generateHookCommand);
}

module.exports = { registerGenerateCommands };
