/**
 * Scan Command
 * Analyzes project compatibility with NodeForge Admin
 */

const fs = require('fs');
const path = require('path');
const chalk = require('chalk');

/**
 * Project Compatibility Scanner
 */
class ProjectScanner {
  constructor() {
    this.results = {
      orm: null,
      version: null,
      models: [],
      relations: [],
      warnings: [],
      score: 0,
      recommendations: []
    };
  }

  async scan(projectPath = process.cwd()) {
    console.log(chalk.blue('🔍 Scanning project for NodeForge compatibility...\n'));

    try {
      await this.detectORM(projectPath);
      await this.discoverModels(projectPath);
      await this.analyzeRelations();
      await this.checkCompatibility();
      this.calculateScore();
      this.generateRecommendations();
      
      return this.results;
    } catch (error) {
      console.error(chalk.red('❌ Error during scan:'), error.message);
      throw error;
    }
  }

  async detectORM(projectPath) {
    const packagePath = path.join(projectPath, 'package.json');
    
    if (!fs.existsSync(packagePath)) {
      this.results.warnings.push('No package.json found in project directory');
      return;
    }

    try {
      const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
      const deps = { ...pkg.dependencies, ...pkg.devDependencies };
      
      if (deps.sequelize) {
        this.results.orm = 'Sequelize';
        this.results.version = deps.sequelize;
        
        if (deps['sequelize-typescript']) {
          this.results.orm = 'Sequelize + TypeScript';
        }
        
        if (deps['@nestjs/sequelize']) {
          this.results.orm = 'NestJS + Sequelize';
        }
      } else {
        this.results.warnings.push('Sequelize not found in dependencies');
      }
    } catch (error) {
      this.results.warnings.push(`Failed to parse package.json: ${error.message}`);
    }
  }

  async discoverModels(projectPath) {
    const modelPaths = ['models', 'src/models', 'app/models', 'database/models'];
    let totalModels = 0;

    for (const modelPath of modelPaths) {
      const fullPath = path.join(projectPath, modelPath);
      if (fs.existsSync(fullPath)) {
        const modelsFound = await this.scanModelsDirectory(fullPath);
        totalModels += modelsFound;
      }
    }

    if (totalModels === 0) {
      this.results.warnings.push('No model files found in common directories');
    }
  }

  async scanModelsDirectory(dirPath) {
    let modelCount = 0;

    try {
      const files = fs.readdirSync(dirPath);
      
      for (const file of files) {
        const filePath = path.join(dirPath, file);
        const stat = fs.statSync(filePath);
        
        if (stat.isFile() && this.isModelFile(file)) {
          const modelInfo = await this.analyzeModelFile(filePath);
          if (modelInfo) {
            this.results.models.push(modelInfo);
            modelCount++;
          }
        }
      }
    } catch (error) {
      this.results.warnings.push(`Failed to scan directory ${dirPath}: ${error.message}`);
    }

    return modelCount;
  }

  isModelFile(filename) {
    if (filename === 'index.js' || filename === 'index.ts' || filename.includes('.test.')) {
      return false;
    }
    return /\.(js|ts)$/.test(filename);
  }

  async analyzeModelFile(filePath) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const filename = path.basename(filePath, path.extname(filePath));
      
      const hasSequelize = content.includes('sequelize') || content.includes('Sequelize') || 
                          content.includes('Model') || content.includes('DataTypes');
      
      if (hasSequelize) {
        return {
          name: filename,
          path: filePath,
          fields: this.extractFields(content),
          associations: this.extractAssociations(content)
        };
      }
      
      return null;
    } catch (error) {
      this.results.warnings.push(`Failed to analyze model file ${filePath}: ${error.message}`);
      return null;
    }
  }

  extractFields(content) {
    const fields = [];
    const patterns = [
      // Standard field definitions: fieldName: { type: DataTypes.TYPE }
      /(\w+):\s*\{\s*type:\s*DataTypes\./g,
      // Direct DataTypes usage: fieldName: DataTypes.TYPE
      /(\w+):\s*DataTypes\./g,
      // Sequelize direct usage: fieldName: Sequelize.TYPE
      /(\w+):\s*Sequelize\./g,
      // String key definitions: 'fieldName': { ... }
      /['"](\w+)['"]\s*:\s*\{/g
    ];
    
    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        const fieldName = match[1];
        if (fieldName && !fields.includes(fieldName)) {
          fields.push(fieldName);
        }
      }
    });
    
    return fields;
  }

  extractAssociations(content) {
    const associations = [];
    const patterns = [
      { type: 'belongsTo', pattern: /\.belongsTo\s*\(\s*(\w+)/g },
      { type: 'hasOne', pattern: /\.hasOne\s*\(\s*(\w+)/g },
      { type: 'hasMany', pattern: /\.hasMany\s*\(\s*(\w+)/g },
      { type: 'belongsToMany', pattern: /\.belongsToMany\s*\(\s*(\w+)/g }
    ];
    
    patterns.forEach(({ type, pattern }) => {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        associations.push({ type: type, target: match[1] });
      }
    });
    
    return associations;
  }

  async analyzeRelations() {
    // Collect all relations from models
    this.results.relations = [];
    
    for (const model of this.results.models) {
      for (const association of model.associations) {
        this.results.relations.push({
          source: model.name,
          target: association.target,
          type: association.type
        });
      }
    }

    // Check for missing reverse associations
    this.checkMissingReverseAssociations();
  }

  checkMissingReverseAssociations() {
    const modelNames = this.results.models.map(m => m.name);
    
    for (const relation of this.results.relations) {
      const { source, target, type } = relation;
      
      // Check if target model exists
      if (!modelNames.includes(target)) {
        this.results.warnings.push(
          `Model "${source}" references "${target}" but "${target}" model not found`
        );
        continue;
      }

      // Check for reverse association
      const reverseRelation = this.findReverseRelation(source, target, type);
      if (!reverseRelation) {
        const suggestion = this.suggestReverseAssociation(source, target, type);
        this.results.warnings.push(
          `Missing reverse association: ${suggestion}`
        );
      }
    }
  }

  findReverseRelation(source, target, type) {
    const expectedReverseTypes = {
      'belongsTo': ['hasOne', 'hasMany'],
      'hasOne': ['belongsTo'],
      'hasMany': ['belongsTo'],
      'belongsToMany': ['belongsToMany']
    };

    const expectedTypes = expectedReverseTypes[type] || [];
    
    return this.results.relations.find(rel => 
      rel.source === target && 
      rel.target === source && 
      expectedTypes.includes(rel.type)
    );
  }

  suggestReverseAssociation(source, target, type) {
    const suggestions = {
      'belongsTo': `${target}.hasMany(${source}) or ${target}.hasOne(${source})`,
      'hasOne': `${target}.belongsTo(${source})`,
      'hasMany': `${target}.belongsTo(${source})`,
      'belongsToMany': `${target}.belongsToMany(${source})`
    };

    return suggestions[type] || `Add reverse association between ${target} and ${source}`;
  }

  async checkCompatibility() {
    // Check for common compatibility issues
    
    // 1. Check for primary keys
    for (const model of this.results.models) {
      const hasPrimaryKey = model.fields.includes('id') || 
                           model.fields.some(field => field.includes('Id'));
      
      if (!hasPrimaryKey) {
        this.results.warnings.push(
          `Model "${model.name}" may be missing a primary key field`
        );
      }
    }

    // 2. Check for timestamp fields
    for (const model of this.results.models) {
      const hasTimestamps = model.fields.includes('createdAt') || 
                           model.fields.includes('updatedAt') ||
                           model.fields.includes('created_at') ||
                           model.fields.includes('updated_at');
      
      // Also check if timestamps: true is set in model options
      const modelContent = fs.readFileSync(model.path, 'utf8');
      const hasTimestampsOption = /timestamps:\s*true/i.test(modelContent);
      
      if (!hasTimestamps && !hasTimestampsOption) {
        this.results.warnings.push(
          `Model "${model.name}" may be missing timestamp fields (createdAt, updatedAt)`
        );
      }
    }

    // 3. Check for foreign key naming patterns
    for (const model of this.results.models) {
      for (const association of model.associations) {
        const expectedForeignKey = `${association.target.toLowerCase()}Id`;
        const expectedSnakeCase = `${association.target.toLowerCase()}_id`;
        
        const hasForeignKey = model.fields.includes(expectedForeignKey) ||
                             model.fields.includes(expectedSnakeCase);
        
        if (!hasForeignKey && association.type === 'belongsTo') {
          this.results.warnings.push(
            `Model "${model.name}" may be missing foreign key "${expectedForeignKey}" for ${association.type} association with "${association.target}"`
          );
        }
      }
    }
  }

  calculateScore() {
    let score = 0;
    
    // Base score for having Sequelize (30 points)
    if (this.results.orm && this.results.orm.includes('Sequelize')) {
      score += 30;
    }

    // Score for model count (25 points max)
    const modelCount = this.results.models.length;
    if (modelCount > 0) {
      score += Math.min(25, modelCount * 5); // 5 points per model, max 25
    }

    // Score for relations (25 points max)
    const relationCount = this.results.relations.length;
    if (relationCount > 0) {
      score += Math.min(25, relationCount * 3); // 3 points per relation, max 25
    }

    // Deduct points for warnings (max 20 points deduction)
    const warningPenalty = Math.min(20, this.results.warnings.length * 2);
    score -= warningPenalty;

    // Ensure score is between 0 and 100
    this.results.score = Math.max(0, Math.min(100, score));
  }

  generateRecommendations() {
    this.results.recommendations = [];

    // ORM recommendations
    if (!this.results.orm) {
      this.results.recommendations.push(
        'Install Sequelize: npm install sequelize'
      );
    }

    // Model recommendations
    if (this.results.models.length === 0) {
      this.results.recommendations.push(
        'Create Sequelize models in one of these directories: models/, src/models/, app/models/'
      );
    }

    // Relation recommendations
    if (this.results.relations.length === 0 && this.results.models.length > 1) {
      this.results.recommendations.push(
        'Define associations between your models using belongsTo, hasOne, hasMany, or belongsToMany'
      );
    }

    // Warning-based recommendations
    const missingAssociations = this.results.warnings.filter(w => w.includes('Missing reverse association'));
    if (missingAssociations.length > 0) {
      this.results.recommendations.push(
        'Add missing reverse associations to ensure proper bidirectional relationships'
      );
    }

    const missingPrimaryKeys = this.results.warnings.filter(w => w.includes('missing a primary key'));
    if (missingPrimaryKeys.length > 0) {
      this.results.recommendations.push(
        'Ensure all models have a primary key field (usually "id")'
      );
    }

    const missingTimestamps = this.results.warnings.filter(w => w.includes('missing timestamp fields'));
    if (missingTimestamps.length > 0) {
      this.results.recommendations.push(
        'Add timestamp fields (createdAt, updatedAt) to models for better data tracking'
      );
    }

    // Score-based recommendations
    if (this.results.score < 50) {
      this.results.recommendations.push(
        'Consider reviewing the NodeForge Admin documentation for best practices'
      );
    }

    if (this.results.score >= 80) {
      this.results.recommendations.push(
        'Great! Your project looks highly compatible with NodeForge Admin'
      );
    }
  }

  generateReport(format = 'console') {
    if (format === 'json') {
      return JSON.stringify(this.results, null, 2);
    }

    // Console format
    let report = '';
    report += chalk.cyan.bold('📊 NodeForge Compatibility Report\n');
    report += chalk.cyan('='.repeat(40) + '\n\n');
    
    report += chalk.white('🔧 ORM: ') + chalk.green(this.results.orm || 'Not detected') + '\n';
    report += chalk.white('📦 Version: ') + chalk.green(this.results.version || 'Unknown') + '\n';
    report += chalk.white('📋 Models Found: ') + chalk.yellow(this.results.models.length) + '\n';
    report += chalk.white('🔗 Relations Found: ') + chalk.yellow(this.results.relations.length) + '\n';
    report += chalk.white('⚠️  Warnings: ') + chalk.yellow(this.results.warnings.length) + '\n';
    
    // Color-coded compatibility score
    const score = this.results.score;
    let scoreColor = chalk.red;
    if (score >= 80) scoreColor = chalk.green;
    else if (score >= 60) scoreColor = chalk.yellow;
    
    report += chalk.white('🎯 Compatibility Score: ') + scoreColor(`${score}/100`) + '\n\n';

    // Model details
    if (this.results.models.length > 0) {
      report += chalk.cyan.bold('📋 Models:\n');
      this.results.models.forEach(model => {
        report += chalk.white(`  • ${model.name}`) + chalk.gray(` (${model.fields.length} fields, ${model.associations.length} associations)\n`);
      });
      report += '\n';
    }

    // Relations details
    if (this.results.relations.length > 0) {
      report += chalk.cyan.bold('🔗 Relations:\n');
      this.results.relations.forEach(relation => {
        report += chalk.white(`  • ${relation.source}`) + chalk.gray(` ${relation.type} `) + chalk.white(`${relation.target}\n`);
      });
      report += '\n';
    }

    // Warnings
    if (this.results.warnings.length > 0) {
      report += chalk.yellow.bold('⚠️  Warnings:\n');
      this.results.warnings.forEach((warning, i) => {
        report += chalk.yellow(`  ${i + 1}. ${warning}\n`);
      });
      report += '\n';
    }

    // Recommendations
    if (this.results.recommendations.length > 0) {
      report += chalk.green.bold('💡 Recommendations:\n');
      this.results.recommendations.forEach((rec, i) => {
        report += chalk.green(`  ${i + 1}. ${rec}\n`);
      });
      report += '\n';
    }

    return report;
  }
}

/**
 * Register scan command with CLI
 */
function registerScanCommand(program) {
  program
    .command('scan-project [path]')
    .alias('scan')
    .description('Analyze project compatibility with NodeForge Admin')
    .option('-j, --json', 'Output results in JSON format')
    .option('-o, --output <file>', 'Save results to file')
    .action(async (projectPath, options) => {
      try {
        const scanner = new ProjectScanner();
        const results = await scanner.scan(projectPath);
        
        const format = options.json ? 'json' : 'console';
        const report = scanner.generateReport(format);
        
        if (options.output) {
          const fs = require('fs');
          fs.writeFileSync(options.output, report);
          console.log(chalk.green(`✓ Report saved to ${options.output}`));
        } else {
          console.log(report);
        }
        
        // Exit with appropriate code based on score
        const exitCode = results.score >= 50 ? 0 : 1;
        process.exit(exitCode);
        
      } catch (error) {
        console.error(chalk.red('❌ Scan failed:'), error.message);
        process.exit(1);
      }
    });
}

module.exports = { ProjectScanner, registerScanCommand };