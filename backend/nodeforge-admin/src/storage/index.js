/**
 * Storage Module
 * Exports storage adapters and related classes
 */

const StorageAdapter = require('./StorageAdapter');
const LocalStorageAdapter = require('./LocalStorageAdapter');
const CloudinaryStorageAdapter = require('./CloudinaryStorageAdapter');
const S3StorageAdapter = require('./S3StorageAdapter');

module.exports = {
  StorageAdapter,
  LocalStorageAdapter,
  CloudinaryStorageAdapter,
  S3StorageAdapter
};
