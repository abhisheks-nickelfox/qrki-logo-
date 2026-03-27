/**
 * UserService
 * Handles user management with college association
 */

const { User } = require('../models');

class UserService {
  constructor(domainExtractorService, collegeService) {
    this.domainExtractor = domainExtractorService;
    this.collegeService = collegeService;
  }

  /**
   * Create or get user by email (for login)
   * @param {Object} userData - User data { name, email }
   * @returns {Promise<User>}
   */
  async createOrGetUser(userData) {
    try {
      const { name, email } = userData;

      // Validate input
      if (!email || !name) {
        throw new Error('Email and name are required');
      }

      // Validate email format
      if (!this.domainExtractor.isValidEmail(email)) {
        throw new Error('Invalid email format');
      }

      // Check if user already exists
      let user = await User.findOne({ where: { email } });

      if (user) {
        console.log(`✅ User found: ${user.name} (${user.email})`);
        return user;
      }

      // Extract both full and main domain from email
      const { fullDomain, mainDomain } = this.domainExtractor.extractDomains(email);
      
      console.log(`📧 Extracted domains from ${email}:`);
      console.log(`   Main domain: ${mainDomain}`);
      console.log(`   Full domain: ${fullDomain}`);

      // Find or create college using main domain
      const college = await this.collegeService.findOrCreateByDomain(mainDomain, fullDomain);

      // Create user with college association
      user = await User.create({
        name,
        email,
        collegeId: college.id
      });

      console.log(`✅ User created: ${name} (${email}) -> ${college.name}`);

      return user;
    } catch (error) {
      console.error('Error in createOrGetUser:', error);
      throw error;
    }
  }

  /**
   * Get user with college info
   * @param {number} userId
   * @returns {Promise<Object>}
   */
  async getUserWithCollege(userId) {
    try {
      const { College } = require('../models');
      
      const user = await User.findByPk(userId, {
        include: [{
          model: College,
          as: 'college'
        }]
      });

      if (!user) {
        throw new Error('User not found');
      }

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        college: user.college ? {
          id: user.college.id,
          name: user.college.name,
          domain: user.college.domain,
          fullDomain: user.college.fullDomain,
          logoUrl: user.college.logoUrl,
          logoStatus: user.college.logoStatus
        } : null
      };
    } catch (error) {
      console.error('Error in getUserWithCollege:', error);
      throw error;
    }
  }

  /**
   * Get user by email
   * @param {string} email
   * @returns {Promise<User|null>}
   */
  async getUserByEmail(email) {
    try {
      const { College } = require('../models');
      
      return await User.findOne({ 
        where: { email },
        include: [{
          model: College,
          as: 'college'
        }]
      });
    } catch (error) {
      console.error('Error in getUserByEmail:', error);
      throw error;
    }
  }
}

module.exports = UserService;
