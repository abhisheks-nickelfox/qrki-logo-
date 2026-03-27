/**
 * Resource Generator
 * Generates model, config, and seed files
 */

const fs = require('fs');
const path = require('path');
const { toPascalCase, toKebabCase } = require('../utils/nameFormatter');
const { canWriteFile, ensureDirectory, getRelativePath } = require('../utils/fileChecker');
const { getProjectStructure } = require('../utils/projectDetector');
const { generateModelTemplate } = require('../templates/model.template');
const { generateConfigTemplate } = require('../templates/config.template');
const { generateSeedTemplate } = require('../templates/seed.template');

/**
 * Generate resource (model + config + seed)
 */
async function generateResource(name, options = {}) {
  const { force = false, fields = [] } = options;
  
  // Get project structure
  const structure = getProjectStructure();
  const basePath = structure.basePath;
  
  // Format names
  const modelName = toPascalCase(name);
  const configName = toKebabCase(name);
  const seedName = toKebabCase(name);
  
  // Define file paths
  const projectRoot = process.cwd();
  const modelPath = path.join(projectRoot, basePath, 'models', `${modelName}.js`);
  const configPath = path.join(projectRoot, basePath, 'admin', 'configs', `${configName}.config.js`);
  const seedPath = path.join(projectRoot, basePath, 'seed', `${seedName}.seed.js`);
  
  // Check if files exist
  const modelExists = !canWriteFile(modelPath, force);
  const configExists = !canWriteFile(configPath, force);
  const seedExists = !canWriteFile(seedPath, force);
  
  if (modelExists || configExists || seedExists) {
    const existingFiles = [];
    if (modelExists) existingFiles.push(getRelativePath(modelPath));
    if (configExists) existingFiles.push(getRelativePath(configPath));
    if (seedExists) existingFiles.push(getRelativePath(seedPath));
    
    throw new Error(
      `File(s) already exist:\n  ${existingFiles.join('\n  ')}\n\n` +
      'Use --force to overwrite existing files'
    );
  }
  
  // Ensure directories exist
  ensureDirectory(path.dirname(modelPath));
  ensureDirectory(path.dirname(configPath));
  ensureDirectory(path.dirname(seedPath));
  
  // Generate file contents
  const modelContent = generateModelTemplate(modelName, fields);
  const configContent = generateConfigTemplate(modelName, fields);
  const seedContent = generateSeedTemplate(modelName);
  
  // Write files
  fs.writeFileSync(modelPath, modelContent);
  fs.writeFileSync(configPath, configContent);
  fs.writeFileSync(seedPath, seedContent);
  
  // Return created file paths
  return {
    modelPath: getRelativePath(modelPath),
    configPath: getRelativePath(configPath),
    seedPath: getRelativePath(seedPath)
  };
}

module.exports = { generateResource };
