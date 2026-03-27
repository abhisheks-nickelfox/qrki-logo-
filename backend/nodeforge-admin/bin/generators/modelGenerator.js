/**
 * Model Generator
 * Generates Sequelize model and admin config files
 */

const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const { toPascalCase, toKebabCase } = require('../utils/nameFormatter');
const { canWriteFile, ensureDirectory, getRelativePath } = require('../utils/fileChecker');
const { getProjectStructure } = require('../utils/projectDetector');
const { generateModelTemplate } = require('../templates/model.template');
const { generateConfigTemplate } = require('../templates/config.template');

/**
 * Generate model and config files
 */
async function generateModel(name, options = {}) {
  const { force = false, fields = [] } = options;
  
  // Get project structure
  const structure = getProjectStructure();
  const basePath = structure.basePath;
  
  // Format names
  const modelName = toPascalCase(name);
  const configName = toKebabCase(name);
  
  // Define file paths based on project structure
  const projectRoot = process.cwd();
  const modelPath = path.join(projectRoot, basePath, 'models', `${modelName}.js`);
  const configPath = path.join(projectRoot, basePath, 'admin', 'configs', `${configName}.config.js`);
  
  // Check if files exist
  const modelExists = !canWriteFile(modelPath, force);
  const configExists = !canWriteFile(configPath, force);
  
  if (modelExists || configExists) {
    const existingFiles = [];
    if (modelExists) existingFiles.push(getRelativePath(modelPath));
    if (configExists) existingFiles.push(getRelativePath(configPath));
    
    throw new Error(
      `File(s) already exist:\n  ${existingFiles.join('\n  ')}\n\n` +
      'Use --force to overwrite existing files'
    );
  }
  
  // Ensure directories exist
  ensureDirectory(path.dirname(modelPath));
  ensureDirectory(path.dirname(configPath));
  
  // Generate file contents
  const modelContent = generateModelTemplate(modelName, fields);
  const configContent = generateConfigTemplate(modelName, fields);
  
  // Write files
  fs.writeFileSync(modelPath, modelContent);
  fs.writeFileSync(configPath, configContent);
  
  // Return created file paths
  return {
    modelPath: getRelativePath(modelPath),
    configPath: getRelativePath(configPath)
  };
}

module.exports = { generateModel };
