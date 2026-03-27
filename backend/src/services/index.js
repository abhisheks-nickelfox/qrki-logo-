/**
 * Services Index
 * Central export point for all services
 */

const DomainExtractorService = require('./DomainExtractorService');
const LogoScrapingService = require('./LogoScrapingService');
const CloudinaryService = require('./CloudinaryService');
const CollegeService = require('./CollegeService');
const UserService = require('./UserService');

// Initialize services with dependencies
const domainExtractorService = new DomainExtractorService();
const logoScrapingService = new LogoScrapingService();
const cloudinaryService = new CloudinaryService();
const collegeService = new CollegeService(logoScrapingService, cloudinaryService);
const userService = new UserService(domainExtractorService, collegeService);

module.exports = {
  DomainExtractorService,
  LogoScrapingService,
  CloudinaryService,
  CollegeService,
  UserService,
  // Export initialized instances
  domainExtractorService,
  logoScrapingService,
  cloudinaryService,
  collegeService,
  userService
};
