/**
 * CollegeService
 * Manages college records and associations
 */

const { College } = require('../models');

class CollegeService {
  constructor(logoScrapingService = null, cloudinaryService = null) {
    this.logoScrapingService = logoScrapingService;
    this.cloudinaryService = cloudinaryService;
  }

  /**
   * Find or create college by domain
   * @param {string} mainDomain - Main domain (e.g., "havord")
   * @param {string} fullDomain - Full domain (e.g., "abhi.havord.in")
   * @returns {Promise<College>}
   */
  async findOrCreateByDomain(mainDomain, fullDomain) {
    try {
      // Try to find existing college by main domain
      let college = await College.findOne({ 
        where: { domain: mainDomain } 
      });
      
      if (!college) {
        // Create new college
        college = await College.create({
          name: this.generateNameFromDomain(mainDomain),
          domain: mainDomain,
          fullDomain: fullDomain,
          logoStatus: 'pending'
        });

        console.log(`✅ Created new college: ${college.name} (${mainDomain})`);
        
        // Trigger async logo scraping
        if (this.logoScrapingService) {
          this.triggerLogoScraping(college.id);
        }
      }
      
      return college;
    } catch (error) {
      console.error('Error in findOrCreateByDomain:', error);
      throw error;
    }
  }

  /**
   * Generate college name from domain
   * @param {string} domain - Main domain (e.g., "havord")
   * @returns {string} - Formatted name (e.g., "Havord")
   */
  generateNameFromDomain(domain) {
    // Simple capitalization: "havord" -> "Havord"
    if (!domain || domain.length === 0) {
      return 'Unknown College';
    }
    
    return domain.charAt(0).toUpperCase() + domain.slice(1);
  }

  /**
   * Get college by ID
   * @param {number} collegeId
   * @returns {Promise<College|null>}
   */
  async getCollegeById(collegeId) {
    try {
      return await College.findByPk(collegeId);
    } catch (error) {
      console.error('Error in getCollegeById:', error);
      throw error;
    }
  }

  /**
   * Get college by domain
   * @param {string} domain - Main domain
   * @returns {Promise<College|null>}
   */
  async getCollegeByDomain(domain) {
    try {
      return await College.findOne({ where: { domain } });
    } catch (error) {
      console.error('Error in getCollegeByDomain:', error);
      throw error;
    }
  }

  /**
   * Update college
   * @param {number} collegeId
   * @param {Object} data - Update data
   * @returns {Promise<College>}
   */
  async updateCollege(collegeId, data) {
    try {
      const college = await College.findByPk(collegeId);
      
      if (!college) {
        throw new Error(`College with ID ${collegeId} not found`);
      }

      await college.update(data);
      return college;
    } catch (error) {
      console.error('Error in updateCollege:', error);
      throw error;
    }
  }

  /**
   * List colleges with filtering
   * @param {Object} options - Query options
   * @returns {Promise<Object>} - { colleges, total }
   */
  async listColleges(options = {}) {
    try {
      const {
        logoStatus,
        search,
        page = 1,
        limit = 20
      } = options;

      const where = {};

      // Filter by logo status
      if (logoStatus) {
        where.logoStatus = logoStatus;
      }

      // Search by name or domain
      if (search) {
        const { Op } = require('sequelize');
        where[Op.or] = [
          { name: { [Op.like]: `%${search}%` } },
          { domain: { [Op.like]: `%${search}%` } },
          { fullDomain: { [Op.like]: `%${search}%` } }
        ];
      }

      const offset = (page - 1) * limit;

      const { count, rows } = await College.findAndCountAll({
        where,
        limit,
        offset,
        order: [['createdAt', 'DESC']]
      });

      return {
        colleges: rows,
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit)
      };
    } catch (error) {
      console.error('Error in listColleges:', error);
      throw error;
    }
  }

  /**
   * Trigger async logo scraping
   * @param {number} collegeId
   */
  async triggerLogoScraping(collegeId) {
    // Queue background job (non-blocking)
    setTimeout(async () => {
      try {
        await this.scrapeLogoForCollege(collegeId);
      } catch (error) {
        console.error(`Failed to scrape logo for college ${collegeId}:`, error);
      }
    }, 0);
  }

  /**
   * Scrape logo for college
   * @param {number} collegeId
   */
  async scrapeLogoForCollege(collegeId) {
    try {
      const college = await College.findByPk(collegeId);
      
      if (!college) {
        console.error(`College ${collegeId} not found for logo scraping`);
        return;
      }

      if (!this.logoScrapingService) {
        console.warn('LogoScrapingService not configured');
        return;
      }

      console.log(`🔍 Scraping logo for ${college.name} (${college.fullDomain})...`);
      const result = await this.logoScrapingService.scrapeLogo(college);
      
      if (result.success) {
        console.log(`✅ Logo found for ${college.name} from ${result.source}`);
      } else {
        console.log(`❌ Logo not found for ${college.name}`);
      }
    } catch (error) {
      console.error(`Error scraping logo for college ${collegeId}:`, error);
    }
  }

  /**
   * Upload logo manually via Cloudinary
   * @param {number} collegeId
   * @param {string} filePath - Path to uploaded file
   * @param {number} adminUserId - Admin user who uploaded
   * @returns {Promise<College>}
   */
  async uploadLogo(collegeId, filePath, adminUserId) {
    try {
      const college = await College.findByPk(collegeId);
      
      if (!college) {
        throw new Error(`College with ID ${collegeId} not found`);
      }

      if (!this.cloudinaryService) {
        throw new Error('CloudinaryService not configured');
      }

      if (!this.cloudinaryService.isReady()) {
        throw new Error('Cloudinary credentials not set');
      }

      // Delete old logo from Cloudinary if exists
      if (college.logoPublicId) {
        await this.cloudinaryService.deleteLogo(college.logoPublicId);
      }

      // Upload new logo to Cloudinary
      const { url, publicId } = await this.cloudinaryService.uploadLogo(filePath, collegeId);

      // Update college record
      await college.update({
        logoUrl: url,
        logoPublicId: publicId,
        logoStatus: 'manual',
        logoSource: 'cloudinary',
        logoUploadedBy: adminUserId,
        logoLastChecked: new Date()
      });

      console.log(`✅ Logo uploaded for ${college.name}: ${url}`);

      return college;
    } catch (error) {
      console.error('Error in uploadLogo:', error);
      throw error;
    }
  }

  /**
   * Update logo URL manually (without upload)
   * @param {number} collegeId
   * @param {string} logoUrl - External logo URL
   * @param {number} adminUserId - Admin user who updated
   * @returns {Promise<College>}
   */
  async updateLogoUrl(collegeId, logoUrl, adminUserId) {
    try {
      const college = await College.findByPk(collegeId);
      
      if (!college) {
        throw new Error(`College with ID ${collegeId} not found`);
      }

      // Delete old logo from Cloudinary if exists
      if (college.logoPublicId && this.cloudinaryService) {
        await this.cloudinaryService.deleteLogo(college.logoPublicId);
      }

      // Update college record
      await college.update({
        logoUrl: logoUrl,
        logoPublicId: null,
        logoStatus: 'manual',
        logoSource: 'manual_url',
        logoUploadedBy: adminUserId,
        logoLastChecked: new Date()
      });

      console.log(`✅ Logo URL updated for ${college.name}: ${logoUrl}`);

      return college;
    } catch (error) {
      console.error('Error in updateLogoUrl:', error);
      throw error;
    }
  }

  /**
   * Get all college logos (optimized for public API)
   * Returns only essential fields: domain, logoUrl
   * ONLY returns APPROVED logos with valid URLs
   * Excludes: pending, not_found, rejected, found (awaiting approval)
   * @returns {Promise<Array>}
   */
  async getAllCollegeLogos() {
    try {
      const { Op } = require('sequelize');
      
      const colleges = await College.findAll({
        attributes: ['domain', 'logoUrl', 'logoStatus'],
        where: {
          logoUrl: {
            [Op.and]: [
              { [Op.ne]: null },      // Not null
              { [Op.ne]: '' },        // Not empty string
              { [Op.ne]: ' ' }        // Not blank space
            ]
          },
          logoApproved: true,         // ONLY approved logos
          logoStatus: {
            [Op.in]: ['verified', 'manual']  // ONLY verified or manual (excludes pending, not_found, rejected, found)
          }
        },
        order: [['domain', 'ASC']]
      });

      // Additional filter to ensure logoUrl is a valid URL
      return colleges
        .filter(college => {
          const url = college.logoUrl?.trim();
          return url && (url.startsWith('http://') || url.startsWith('https://'));
        })
        .map(college => ({
          domain: college.domain,
          logoUrl: college.logoUrl,
          status: college.logoStatus
        }));
    } catch (error) {
      console.error('Error in getAllCollegeLogos:', error);
      throw error;
    }
  }

  /**
   * Get college by domain with logo (for public API)
   * ONLY returns logo if approved and has valid URL
   * @param {string} domain - Main domain
   * @returns {Promise<Object|null>}
   */
  async getCollegeByDomainWithLogo(domain) {
    try {
      const college = await College.findOne({ where: { domain } });
      
      if (!college) {
        return null;
      }

      // Check if logo is approved and has valid URL
      const hasValidLogo = college.logoApproved && 
                          college.logoUrl && 
                          college.logoUrl.trim() !== '' &&
                          (college.logoUrl.startsWith('http://') || college.logoUrl.startsWith('https://'));

      return {
        id: college.id,
        name: college.name,
        domain: college.domain,
        fullDomain: college.fullDomain,
        logoUrl: hasValidLogo ? college.logoUrl : null,  // Only if approved and valid
        logoStatus: college.logoStatus,
        logoSource: college.logoSource,
        logoApproved: college.logoApproved
      };
    } catch (error) {
      console.error('Error in getCollegeByDomainWithLogo:', error);
      throw error;
    }
  }

  /**
   * Create college with automatic logo scraping
   * Used by webhook endpoint
   * @param {string} domain - Main domain
   * @param {string} fullDomain - Full domain
   * @returns {Promise<College>}
   */
  async createCollegeWithLogo(domain, fullDomain) {
    try {
      // Create college
      const college = await College.create({
        name: this.generateNameFromDomain(domain),
        domain: domain,
        fullDomain: fullDomain,
        logoStatus: 'pending',
        logoApproved: false
      });

      console.log(`✅ Created new college: ${college.name} (${domain})`);
      
      // Trigger async logo scraping
      if (this.logoScrapingService) {
        this.triggerLogoScrapingWithApproval(college.id);
      }

      return college;
    } catch (error) {
      console.error('Error in createCollegeWithLogo:', error);
      throw error;
    }
  }

  /**
   * Trigger async logo scraping with approval workflow
   * @param {number} collegeId
   */
  async triggerLogoScrapingWithApproval(collegeId) {
    // Queue background job (non-blocking)
    setTimeout(async () => {
      try {
        const college = await College.findByPk(collegeId);
        
        if (!college) {
          console.error(`College ${collegeId} not found for logo scraping`);
          return;
        }

        if (!this.logoScrapingService) {
          console.warn('LogoScrapingService not configured');
          return;
        }

        console.log(`🔍 Scraping logo for ${college.name} (${college.fullDomain})...`);
        const result = await this.logoScrapingService.scrapeLogo(college);
        
        if (result.success) {
          // Logo found - set to 'found' status, NOT approved yet
          await college.update({
            logoStatus: 'found',
            logoApproved: false  // Requires admin approval
          });
          console.log(`✅ Logo found for ${college.name} from ${result.source} - Awaiting approval`);
        } else {
          console.log(`❌ Logo not found for ${college.name}`);
        }
      } catch (error) {
        console.error(`Failed to scrape logo for college ${collegeId}:`, error);
      }
    }, 0);
  }

  /**
   * Approve college logo
   * @param {number} collegeId
   * @param {number} adminUserId - Admin user who approved
   * @returns {Promise<College>}
   */
  async approveCollegeLogo(collegeId, adminUserId) {
    try {
      const college = await College.findByPk(collegeId);
      
      if (!college) {
        throw new Error(`College with ID ${collegeId} not found`);
      }

      if (!college.logoUrl) {
        throw new Error('Cannot approve college without logo');
      }

      // Update approval status
      await college.update({
        logoApproved: true,
        logoApprovedAt: new Date(),
        logoApprovedBy: adminUserId,
        logoStatus: college.logoStatus === 'found' ? 'verified' : college.logoStatus
      });

      console.log(`✅ Logo approved for ${college.name} by admin ${adminUserId}`);

      return college;
    } catch (error) {
      console.error('Error in approveCollegeLogo:', error);
      throw error;
    }
  }

  /**
   * Reject college logo
   * @param {number} collegeId
   * @param {number} adminUserId - Admin user who rejected
   * @returns {Promise<College>}
   */
  async rejectCollegeLogo(collegeId, adminUserId) {
    try {
      const college = await College.findByPk(collegeId);
      
      if (!college) {
        throw new Error(`College with ID ${collegeId} not found`);
      }

      // Update rejection status
      await college.update({
        logoApproved: false,
        logoStatus: 'rejected',
        logoApprovedAt: new Date(),
        logoApprovedBy: adminUserId
      });

      console.log(`❌ Logo rejected for ${college.name} by admin ${adminUserId}`);

      return college;
    } catch (error) {
      console.error('Error in rejectCollegeLogo:', error);
      throw error;
    }
  }

  /**
   * Get colleges pending approval
   * @returns {Promise<Array<College>>}
   */
  async getPendingApprovalColleges() {
    try {
      return await College.findAll({
        where: {
          logoUrl: {
            [require('sequelize').Op.ne]: null
          },
          logoApproved: false,
          logoStatus: 'found'
        },
        order: [['createdAt', 'DESC']]
      });
    } catch (error) {
      console.error('Error in getPendingApprovalColleges:', error);
      throw error;
    }
  }
}

module.exports = CollegeService;
