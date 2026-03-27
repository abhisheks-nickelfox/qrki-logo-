/**
 * File Checking Utilities
 * Check file existence and ensure directories
 */

const fs = require('fs');
const path = require('path');

/**
 * Check if file exists
 */
function fileExists(filePath) {
  return fs.existsSync(filePath);
}

/**
 * Ensure directory exists, create if it doesn't
 */
function ensureDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * Check if file can be written (doesn't exist or force flag is set)
 */
function canWriteFile(filePath, force = false) {
  if (!fileExists(filePath)) {
    return true;
  }
  
  if (force) {
    return true;
  }
  
  return false;
}

/**
 * Get relative path from project root
 */
function getRelativePath(absolutePath) {
  return path.relative(process.cwd(), absolutePath);
}

module.exports = {
  fileExists,
  ensureDirectory,
  canWriteFile,
  getRelativePath
};
