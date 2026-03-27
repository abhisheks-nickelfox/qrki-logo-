/**
 * Hook Generator
 * Generates hook files
 */

const fs = require('fs');
const path = require('path');
const { toCamelCase } = require('../utils/nameFormatter');
const { canWriteFile, ensureDirectory, getRelativePath } = require('../utils/fileChecker');
const { getProjectStructure } = require('../utils/projectDetector');
const { generateHookTemplate } = require('../templates/hook.template');

/**
 * Generate hook file
 */
async function generateHook(name, options = {}) {
  const { force = false } = options;
  
  // Get project structure
  const structure = getProjectStructure();
  const basePath = structure.basePath;
  
  // Format name (camelCase for hooks)
  const hookName = toCamelCase(name);
  
  // Define file path
  const projectRoot = process.cwd();
  const hookPath = path.join(projectRoot, basePath, 'hooks', `${hookName}.js`);
  
  // Check if file exists
  if (!canWriteFile(hookPath, force)) {
    throw new Error(
      `File already exists: ${getRelativePath(hookPath)}\n\n` +
      'Use --force to overwrite existing file'
    );
  }
  
  // Ensure directory exists
  ensureDirectory(path.dirname(hookPath));
  
  // Generate file content
  const hookContent = generateHookTemplate(hookName);
  
  // Write file
  fs.writeFileSync(hookPath, hookContent);
  
  // Return created file path
  return {
    hookPath: getRelativePath(hookPath)
  };
}

module.exports = { generateHook };
