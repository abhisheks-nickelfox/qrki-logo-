/**
 * Project Detection Utilities
 * Validates that current directory is a NodeForge project
 */

const fs = require('fs');
const path = require('path');

/**
 * Check if current directory is a NodeForge project
 */
function isNodeForgeProject() {
  try {
    const packageJsonPath = path.join(process.cwd(), 'package.json');
    
    if (!fs.existsSync(packageJsonPath)) {
      return false;
    }
    
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
    
    // Check if nodeforge-admin is in dependencies
    return packageJson.dependencies && 
           packageJson.dependencies['nodeforge-admin'];
  } catch (error) {
    return false;
  }
}

/**
 * Validate project structure
 * Throws error if required directories don't exist
 */
function validateProjectStructure() {
  // Check for standard structure (src/models, src/admin)
  const standardDirs = [
    'src/models',
    'src/admin',
    'src/admin/configs'
  ];
  
  const hasStandardStructure = standardDirs.every(dir => {
    return fs.existsSync(path.join(process.cwd(), dir));
  });
  
  if (hasStandardStructure) {
    return { type: 'standard', basePath: 'src' };
  }
  
  // Check for flat structure (models/, admin/)
  const flatDirs = [
    'models',
    'admin',
    'admin/configs'
  ];
  
  const hasFlatStructure = flatDirs.every(dir => {
    return fs.existsSync(path.join(process.cwd(), dir));
  });
  
  if (hasFlatStructure) {
    return { type: 'flat', basePath: '' };
  }
  
  // Neither structure found
  throw new Error(
    'Missing required directories.\n' +
    'Expected either:\n' +
    '  - src/models, src/admin, src/admin/configs (standard)\n' +
    '  - models, admin, admin/configs (flat)\n' +
    'Ensure your project structure is intact.'
  );
}

/**
 * Get project structure info
 */
function getProjectStructure() {
  return validateProjectStructure();
}

/**
 * Get project root directory
 */
function getProjectRoot() {
  return process.cwd();
}

module.exports = {
  isNodeForgeProject,
  validateProjectStructure,
  getProjectStructure,
  getProjectRoot
};
