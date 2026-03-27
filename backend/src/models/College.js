/**
 * College Model - OPTIMIZED VERSION
 * Stores college information extracted from user email domains
 * 
 * CHANGES FROM ORIGINAL:
 * - Removed logoPublicId (redundant with logoUrlKey)
 * - Removed logoSource (can infer from logoStatus)
 * - Removed 'uploaded' from logoStatus enum (use 'manual')
 * - logoApprovedBy now allows null properly
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const College = sequelize.define('College', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
      comment: 'College name (e.g., "Harvard")'
    },
    domain: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      comment: 'Main domain identifier (e.g., "harvard" from "abhi.harvard.edu")'
    },
    fullDomain: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: 'full_domain',
      comment: 'Full domain for logo scraping (e.g., "abhi.harvard.edu")'
    },
    
    // Logo URL - Public URL for display
    logoUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'logo_url',
      comment: 'Public URL to college logo (for display in UI and API)'
    },
    
    // Logo Storage Key - For file management/deletion
    logoUrlKey: {
      type: DataTypes.STRING(500),
      allowNull: true,
      field: 'logo_url_key',
      comment: 'Storage key for logo file (used by NodeForge file system for deletion)'
    },
    
    // Logo Status - Workflow state
    logoStatus: {
      type: DataTypes.ENUM('pending', 'found', 'not_found', 'manual', 'verified', 'rejected'),
      defaultValue: 'pending',
      field: 'logo_status',
      comment: 'Logo workflow status: pending=no logo, found=scraped awaiting approval, not_found=scraper failed, manual=admin uploaded, verified=approved scraped logo, rejected=admin rejected'
    },
    
    // Approval Fields - Admin approval workflow
    logoApproved: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'logo_approved',
      comment: 'Whether logo has been approved by admin for public API'
    },
    logoApprovedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'logo_approved_at',
      comment: 'Timestamp when logo was approved'
    },
    logoApprovedBy: {
      type: DataTypes.INTEGER,
      allowNull: true, // Allow null if system auto-approved or admin unknown
      field: 'logo_approved_by',
      comment: 'Admin user ID who approved the logo (null if system approved)',
      references: {
        model: 'admin_users',
        key: 'id'
      }
    },
    
    // Scraping Metadata
    logoLastChecked: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'logo_last_checked',
      comment: 'Last time logo was checked/scraped (for periodic re-scraping)'
    },
    
    // Upload Tracking
    logoUploadedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'logo_uploaded_by',
      comment: 'Admin user ID who manually uploaded the logo'
    },
    
    // Status
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      field: 'is_active',
      comment: 'Whether college is active in the system'
    }
  }, {
    tableName: 'colleges',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['domain']
      },
      {
        fields: ['full_domain']
      },
      {
        fields: ['logo_status']
      },
      {
        fields: ['logo_approved']
      }
    ],
    hooks: {
      // Before saving, validate logo approval logic
      beforeSave: async (college, options) => {
        // If logoApproved is true, ensure logoUrl is valid
        if (college.logoApproved === true) {
          const logoUrl = college.logoUrl?.trim();
          
          // If logoUrl is blank/empty, set logoApproved to false
          if (!logoUrl || logoUrl === '' || 
              (!logoUrl.startsWith('http://') && !logoUrl.startsWith('https://'))) {
            console.warn(`⚠️  College ${college.id} (${college.name}): Cannot approve without valid logo URL. Setting logoApproved to false.`);
            college.logoApproved = false;
            college.logoStatus = 'pending';
          }
        }
        
        // If logoUrl is deleted/cleared, reset approval status
        if (college.changed('logoUrl')) {
          const newLogoUrl = college.logoUrl?.trim();
          if (!newLogoUrl || newLogoUrl === '') {
            console.log(`🔄 College ${college.id} (${college.name}): Logo URL cleared. Resetting approval status.`);
            college.logoApproved = false;
            college.logoStatus = 'pending';
            college.logoApprovedAt = null;
            college.logoApprovedBy = null;
          }
        }
      }
    }
  });

  // Define associations
  College.associate = (models) => {
    // A college has many users
    College.hasMany(models.User, {
      foreignKey: 'collegeId',
      as: 'users'
    });
  };

  return College;
};

