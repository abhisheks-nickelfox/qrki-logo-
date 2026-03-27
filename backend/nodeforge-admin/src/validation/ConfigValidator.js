const FrameworkError = require('../errors/FrameworkError');

/**
 * Configuration Validator
 * Validates admin and model configurations to catch issues early
 */
class ConfigValidator {
  /**
   * Enhanced Sequelize compatibility validation with detailed reporting
   */
  static async validateSequelizeCompatibility(sequelize, models) {
    const results = {
      connection: false,
      models: 0,
      relations: 0,
      warnings: [],
      errors: [],
      score: 0,
      recommendations: []
    };

    try {
      console.log('\n🔍 NodeForge Compatibility Validation');
      console.log('=====================================');

      // Test database connection with retry logic
      console.log('Testing database connection...');
      await this.testConnection(sequelize, 3);
      results.connection = true;
      console.log('✅ Database Connected: Yes');
      
      // Validate models
      console.log('Validating models...');
      const modelValidation = await this.validateModels(models);
      results.models = modelValidation.count;
      results.relations = modelValidation.relations;
      results.warnings.push(...modelValidation.warnings);
      console.log(`📋 Models Registered: ${results.models}`);
      console.log(`🔗 Relations Detected: ${results.relations}`);
      
      // Calculate compatibility score
      results.score = this.calculateCompatibilityScore(results);
      
      // Generate recommendations
      results.recommendations = this.generateCompatibilityRecommendations(results);
      
      // Log summary
      this.logCompatibilitySummary(results);
      
    } catch (error) {
      results.errors.push(`Database connection failed: ${error.message}`);
      console.log('❌ Database Connected: No');
      console.log(`🔴 Error: ${error.message}`);
      
      // Still try to validate models if available
      if (models) {
        try {
          const modelValidation = await this.validateModels(models);
          results.models = modelValidation.count;
          results.relations = modelValidation.relations;
          results.warnings.push(...modelValidation.warnings);
        } catch (modelError) {
          results.errors.push(`Model validation failed: ${modelError.message}`);
          // Set default values when model validation fails
          results.models = 0;
          results.relations = 0;
        }
      }
      
      results.score = this.calculateCompatibilityScore(results);
      results.recommendations = this.generateCompatibilityRecommendations(results);
      this.logCompatibilitySummary(results);
      
      throw new FrameworkError(
        `NodeForge compatibility check failed: ${error.message}`,
        'COMPATIBILITY_CHECK_FAILED',
        { results }
      );
    }

    return results;
  }

  /**
   * Test database connection with retry logic and exponential backoff
   */
  static async testConnection(sequelize, retries = 3) {
    for (let i = 0; i < retries; i++) {
      try {
        await sequelize.authenticate();
        return true;
      } catch (error) {
        if (i === retries - 1) {
          throw new FrameworkError(
            'Database connection failed after retries',
            'CONNECTION_FAILED',
            {
              attempts: retries,
              lastError: error.message,
              suggestion: 'Check your database configuration and ensure the database server is running'
            }
          );
        }
        
        const delay = 1000 * Math.pow(2, i); // Exponential backoff: 1s, 2s, 4s
        console.log(`⚠️  Connection attempt ${i + 1} failed, retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  /**
   * Enhanced model validation with detailed analysis
   */
  static async validateModels(models) {
    const results = {
      count: 0,
      relations: 0,
      warnings: []
    };

    if (!models || typeof models !== 'object') {
      // Be more forgiving - just warn instead of throwing
      console.warn('[ConfigValidator] Models should be an object, got:', typeof models);
      return results;
    }

    const modelNames = Object.keys(models);
    results.count = modelNames.length;
    
    if (modelNames.length === 0) {
      results.warnings.push('No models found - ensure your ORM has models defined and properly registered');
      return results;
    }

    // Validate each model - be more forgiving with errors
    for (const modelName of modelNames) {
      const model = models[modelName];
      
      try {
        // Check for primary key - don't fail if missing
        const hasPrimaryKey = this.checkModelPrimaryKey(model, modelName);
        if (!hasPrimaryKey) {
          results.warnings.push(`Model "${modelName}" may be missing a primary key field`);
        }

        // Check for associations - don't fail if missing
        const associations = this.getModelAssociations(model, modelName);
        results.relations += associations.length;
        
        // Validate associations - collect warnings instead of failing
        const associationWarnings = this.validateModelAssociations(model, modelName, associations, modelNames);
        results.warnings.push(...associationWarnings);

        // Check for common configuration issues - collect warnings
        const configWarnings = this.checkCommonModelIssues(model, modelName);
        results.warnings.push(...configWarnings);

      } catch (error) {
        // Don't fail validation - just collect warnings
        results.warnings.push(`Failed to validate model "${modelName}": ${error.message}`);
      }
    }

    return results;
  }

  /**
   * Check if model has a primary key
   */
  static checkModelPrimaryKey(model, modelName) {
    try {
      // For Sequelize models
      if (model.primaryKeyAttribute) {
        return true;
      }
      
      // Check rawAttributes for primary key
      if (model.rawAttributes) {
        return Object.values(model.rawAttributes).some(attr => attr.primaryKey);
      }
      
      // Check if 'id' field exists (common convention)
      if (model.rawAttributes && model.rawAttributes.id) {
        return true;
      }
      
      return false;
    } catch (error) {
      return false; // Assume no primary key if we can't determine
    }
  }

  /**
   * Get model associations
   */
  static getModelAssociations(model, modelName) {
    try {
      if (model.associations) {
        return Object.values(model.associations);
      }
      return [];
    } catch (error) {
      return [];
    }
  }

  /**
   * Validate model associations
   */
  static validateModelAssociations(model, modelName, associations, allModelNames) {
    const warnings = [];
    
    for (const association of associations) {
      try {
        // Check if target model exists
        const targetName = association.target?.name || association.target;
        if (targetName && !allModelNames.includes(targetName)) {
          warnings.push(`Model "${modelName}" references "${targetName}" but target model not found`);
        }

        // Check for reverse associations (simplified check)
        if (association.associationType) {
          const suggestion = this.suggestReverseAssociation(modelName, targetName, association.associationType);
          if (suggestion) {
            // This is a simplified check - in a real implementation, we'd check if the reverse association actually exists
            // For now, we'll just note that associations exist
          }
        }
      } catch (error) {
        warnings.push(`Failed to validate association in model "${modelName}": ${error.message}`);
      }
    }
    
    return warnings;
  }

  /**
   * Suggest reverse association
   */
  static suggestReverseAssociation(source, target, type) {
    const suggestions = {
      'BelongsTo': `${target}.hasMany(${source}) or ${target}.hasOne(${source})`,
      'HasOne': `${target}.belongsTo(${source})`,
      'HasMany': `${target}.belongsTo(${source})`,
      'BelongsToMany': `${target}.belongsToMany(${source})`
    };

    return suggestions[type] || null;
  }

  /**
   * Check for common model configuration issues
   */
  static checkCommonModelIssues(model, modelName) {
    const warnings = [];
    
    try {
      // Check for timestamp configuration
      const hasTimestamps = this.checkModelTimestamps(model);
      if (!hasTimestamps) {
        warnings.push(`Model "${modelName}" may be missing timestamp fields (createdAt, updatedAt)`);
      }

      // Check for proper field definitions
      if (model.rawAttributes) {
        const fieldCount = Object.keys(model.rawAttributes).length;
        if (fieldCount === 0) {
          warnings.push(`Model "${modelName}" has no fields defined`);
        }
      }

    } catch (error) {
      warnings.push(`Failed to check common issues for model "${modelName}": ${error.message}`);
    }
    
    return warnings;
  }

  /**
   * Check if model has timestamp configuration
   */
  static checkModelTimestamps(model) {
    try {
      // Check if timestamps are enabled in options
      if (model.options && model.options.timestamps === true) {
        return true;
      }
      
      // Check if timestamp fields exist
      if (model.rawAttributes) {
        const hasCreatedAt = model.rawAttributes.createdAt || model.rawAttributes.created_at;
        const hasUpdatedAt = model.rawAttributes.updatedAt || model.rawAttributes.updated_at;
        return hasCreatedAt || hasUpdatedAt;
      }
      
      return false;
    } catch (error) {
      return false;
    }
  }

  /**
   * Calculate compatibility score
   */
  static calculateCompatibilityScore(results) {
    let score = 0;
    
    // Base score for database connection (40 points)
    if (results.connection) {
      score += 40;
    }

    // Score for model count (30 points max)
    if (results.models > 0) {
      score += Math.min(30, results.models * 3); // 3 points per model, max 30
    }

    // Score for relations (20 points max)
    if (results.relations > 0) {
      score += Math.min(20, results.relations * 2); // 2 points per relation, max 20
    }

    // Deduct points for warnings (max 10 points deduction)
    const warningPenalty = Math.min(10, results.warnings.length);
    score -= warningPenalty;

    // Ensure score is between 0 and 100
    return Math.max(0, Math.min(100, score));
  }

  /**
   * Generate compatibility recommendations
   */
  static generateCompatibilityRecommendations(results) {
    const recommendations = [];

    if (!results.connection) {
      recommendations.push('Fix database connection issues before proceeding');
    }

    if (results.models === 0) {
      recommendations.push('Define Sequelize models to use NodeForge Admin');
    }

    if (results.relations === 0 && results.models > 1) {
      recommendations.push('Define associations between models for better admin experience');
    }

    if (results.warnings.length > 5) {
      recommendations.push('Review and fix model configuration warnings');
    }

    if (results.score < 50) {
      recommendations.push('Consider reviewing the NodeForge Admin documentation for best practices');
    } else if (results.score >= 80) {
      recommendations.push('Great! Your project looks highly compatible with NodeForge Admin');
    }

    return recommendations;
  }

  /**
   * Log compatibility summary
   */
  static logCompatibilitySummary(results) {
    console.log(`⚠️  Warnings: ${results.warnings.length}`);
    
    // Color-coded compatibility score
    const score = results.score;
    let scoreIcon = '🔴';
    if (score >= 80) scoreIcon = '🟢';
    else if (score >= 60) scoreIcon = '🟡';
    
    console.log(`🎯 Compatibility Score: ${scoreIcon} ${score}/100`);
    
    if (results.warnings.length > 0) {
      console.log('\n⚠️  Compatibility Warnings:');
      results.warnings.slice(0, 5).forEach((warning, i) => {
        console.log(`  ${i + 1}. ${warning}`);
      });
      if (results.warnings.length > 5) {
        console.log(`  ... and ${results.warnings.length - 5} more warnings`);
      }
    }
    
    if (results.recommendations.length > 0) {
      console.log('\n💡 Recommendations:');
      results.recommendations.forEach((rec, i) => {
        console.log(`  ${i + 1}. ${rec}`);
      });
    }
    
    console.log('=====================================\n');
  }
  /**
   * Validate main admin configuration
   */
  static validateAdminConfig(config) {
    const errors = [];
    
    if (!config || typeof config !== 'object') {
      throw new FrameworkError(
        'Admin configuration must be an object',
        'INVALID_CONFIG',
        { received: typeof config }
      );
    }

    // Validate basePath
    if (config.basePath && typeof config.basePath !== 'string') {
      errors.push('basePath must be a string');
    }

    // Validate auth config
    if (config.auth) {
      if (typeof config.auth !== 'object') {
        errors.push('auth must be an object');
      } else {
        if (config.auth.enabled !== undefined && typeof config.auth.enabled !== 'boolean') {
          errors.push('auth.enabled must be a boolean');
        }
        if (config.auth.secret && typeof config.auth.secret !== 'string') {
          errors.push('auth.secret must be a string');
        }
      }
    }

    // Validate permissions config
    if (config.permissions) {
      if (typeof config.permissions !== 'object') {
        errors.push('permissions must be an object');
      } else {
        if (config.permissions.enabled !== undefined && typeof config.permissions.enabled !== 'boolean') {
          errors.push('permissions.enabled must be a boolean');
        }
      }
    }

    if (errors.length > 0) {
      throw new FrameworkError(
        'Invalid admin configuration',
        'INVALID_CONFIG',
        {
          errors,
          suggestion: 'Check the configuration guide: https://github.com/nodeforge-admin/docs/configuration'
        }
      );
    }

    return true;
  }

  /**
   * Validate model configuration - be more forgiving
   */
  static validateModelConfig(modelName, config, metadata) {
    const errors = [];
    const warnings = [];

    if (!modelName || typeof modelName !== 'string') {
      console.warn(`[ConfigValidator] Model name should be a non-empty string, got: ${modelName}`);
      return true; // Don't fail, just warn
    }

    if (!config || typeof config !== 'object') {
      console.warn(`[ConfigValidator] Configuration for model '${modelName}' should be an object, got: ${typeof config}`);
      return true; // Don't fail, just warn
    }

    // Validate fields configuration - be more lenient
    if (config.fields && typeof config.fields !== 'object') {
      warnings.push('fields should be an object');
    } else if (config.fields && metadata && metadata.fields) {
      // Check if configured fields exist in model - warn instead of error
      const modelFields = Object.keys(metadata.fields);
      const configuredFields = Object.keys(config.fields);
      
      configuredFields.forEach(fieldName => {
        if (!modelFields.includes(fieldName)) {
          warnings.push(`Field '${fieldName}' configured but not found in model`);
        }
      });
    }

    // Validate list configuration - be more lenient
    if (config.list && typeof config.list !== 'object') {
      warnings.push('list should be an object');
    } else if (config.list) {
      if (config.list.fields && !Array.isArray(config.list.fields)) {
        warnings.push('list.fields should be an array');
      }
      if (config.list.pageSize && typeof config.list.pageSize !== 'number') {
        warnings.push('list.pageSize should be a number');
      }
    }

    // Validate form configuration - be more lenient
    if (config.form && typeof config.form !== 'object') {
      warnings.push('form should be an object');
    } else if (config.form) {
      if (config.form.fields && !Array.isArray(config.form.fields)) {
        warnings.push('form.fields should be an array');
      }
    }

    // Validate hooks - be more lenient
    if (config.hooks && typeof config.hooks !== 'object') {
      warnings.push('hooks should be an object');
    } else if (config.hooks) {
      const validHooks = ['beforeCreate', 'afterCreate', 'beforeUpdate', 'afterUpdate', 'beforeDelete', 'afterDelete'];
      Object.keys(config.hooks).forEach(hookName => {
        if (!validHooks.includes(hookName)) {
          warnings.push(`Unknown hook '${hookName}'. Valid hooks: ${validHooks.join(', ')}`);
        }
        if (typeof config.hooks[hookName] !== 'function') {
          warnings.push(`Hook '${hookName}' should be a function`);
        }
      });
    }

    // Only throw if there are critical errors (none currently)
    if (errors.length > 0) {
      throw new FrameworkError(
        `Invalid configuration for model '${modelName}'`,
        'INVALID_MODEL_CONFIG',
        {
          model: modelName,
          errors,
          warnings,
          suggestion: 'Check the model configuration guide'
        }
      );
    }

    // Log warnings if any
    if (warnings.length > 0) {
      console.warn(`[NodeForge Admin] Warnings for model '${modelName}':`, warnings);
    }

    return true;
  }

  /**
   * Validate ORM adapter
   */
  static validateAdapter(adapter) {
    if (!adapter || typeof adapter !== 'object') {
      throw new FrameworkError(
        'Adapter must be an object',
        'INVALID_ADAPTER',
        {
          received: typeof adapter,
          suggestion: 'Pass a valid adapter instance (e.g., new SequelizeAdapter(sequelize))'
        }
      );
    }

    const requiredMethods = [
      'getModels',
      'getFields',
      'getRelations',
      'findAll',
      'findById',
      'create',
      'update',
      'delete'
    ];

    const missing = requiredMethods.filter(method => typeof adapter[method] !== 'function');

    if (missing.length > 0) {
      throw new FrameworkError(
        'Adapter missing required methods',
        'INVALID_ADAPTER',
        {
          missing,
          required: requiredMethods,
          adapter: adapter.constructor.name,
          suggestion: 'Ensure your adapter extends BaseORMAdapter and implements all required methods'
        }
      );
    }

    return true;
  }

  /**
   * Validate models from adapter (basic validation)
   */
  static validateModelsBasic(models) {
    if (!models || typeof models !== 'object') {
      throw new FrameworkError(
        'Models must be an object',
        'INVALID_MODELS',
        {
          received: typeof models,
          suggestion: 'Adapter.getModels() should return an object with model names as keys'
        }
      );
    }

    const modelNames = Object.keys(models);
    
    if (modelNames.length === 0) {
      throw new FrameworkError(
        'No models found',
        'NO_MODELS',
        {
          suggestion: 'Ensure your ORM has models defined and properly registered'
        }
      );
    }

    return true;
  }

  /**
   * Validate field definition
   */
  static validateFieldDefinition(modelName, fieldName, field) {
    const errors = [];

    if (!field || typeof field !== 'object') {
      throw new FrameworkError(
        `Field definition for '${modelName}.${fieldName}' must be an object`,
        'INVALID_FIELD',
        { model: modelName, field: fieldName, received: typeof field }
      );
    }

    // Required properties
    if (!field.type) {
      errors.push('type is required');
    }

    // Validate type
    const validTypes = ['string', 'number', 'boolean', 'date', 'text', 'enum', 'json', 'uuid'];
    if (field.type && !validTypes.includes(field.type)) {
      errors.push(`Invalid type '${field.type}'. Valid types: ${validTypes.join(', ')}`);
    }

    // Validate enum values
    if (field.type === 'enum' && !Array.isArray(field.values)) {
      errors.push('enum type requires values array');
    }

    if (errors.length > 0) {
      throw new FrameworkError(
        `Invalid field definition for '${modelName}.${fieldName}'`,
        'INVALID_FIELD',
        {
          model: modelName,
          field: fieldName,
          errors
        }
      );
    }

    return true;
  }

  /**
   * Validate relation definition
   */
  static validateRelationDefinition(modelName, relationName, relation) {
    const errors = [];

    if (!relation || typeof relation !== 'object') {
      throw new FrameworkError(
        `Relation definition for '${modelName}.${relationName}' must be an object`,
        'INVALID_RELATION',
        { model: modelName, relation: relationName, received: typeof relation }
      );
    }

    // Required properties
    if (!relation.type) {
      errors.push('type is required');
    }
    if (!relation.target) {
      errors.push('target model is required');
    }

    // Validate type
    const validTypes = ['belongsTo', 'hasOne', 'hasMany', 'belongsToMany'];
    if (relation.type && !validTypes.includes(relation.type)) {
      errors.push(`Invalid type '${relation.type}'. Valid types: ${validTypes.join(', ')}`);
    }

    if (errors.length > 0) {
      throw new FrameworkError(
        `Invalid relation definition for '${modelName}.${relationName}'`,
        'INVALID_RELATION',
        {
          model: modelName,
          relation: relationName,
          errors
        }
      );
    }

    return true;
  }
}

module.exports = { ConfigValidator };
