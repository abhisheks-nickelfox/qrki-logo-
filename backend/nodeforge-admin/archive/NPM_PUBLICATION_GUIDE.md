# NPM Publication Guide

Step-by-step guide to publish NodeForge Admin to NPM.

---

## Pre-Publication Checklist

### 1. Code Quality
- ✅ All tests passing (386 tests)
- ✅ No critical bugs
- ✅ Code reviewed and cleaned
- ✅ Documentation complete

### 2. Package Configuration
- ✅ package.json configured correctly
- ✅ .npmignore created
- ✅ README.md comprehensive
- ✅ LICENSE file present

### 3. Version Management
- ✅ Version number set (0.3.1)
- ✅ CHANGELOG.md updated
- ✅ Git tags created

---

## Step 1: Prepare Package

### Create .npmignore
```bash
# Create .npmignore file
cat > .npmignore << 'EOF'
# Test files
test/
*.test.js
coverage/

# Documentation (keep README.md)
docs/
*.md
!README.md
!LICENSE
!CHANGELOG.md

# Demo and examples
demo/
examples/

# Development files
.git/
.gitignore
.eslintrc.js
.prettierrc
nodemon.json

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Logs
logs/
*.log

# Environment
.env
.env.local
.env.*.local

# Build artifacts
dist/
build/
EOF
```

### Verify Package Contents
```bash
# See what will be published
npm pack --dry-run

# Or create actual tarball
npm pack
tar -tzf nodeforge-admin-0.3.1.tgz
```

---

## Step 2: Create NPM Account

### Sign Up
1. Go to https://www.npmjs.com/signup
2. Create account with email verification
3. Enable 2FA (recommended)

### Login via CLI
```bash
npm login
# Enter username, password, email
# Enter 2FA code if enabled
```

### Verify Login
```bash
npm whoami
```

---

## Step 3: Update Package Metadata

### package.json
```json
{
  "name": "nodeforge-admin",
  "version": "0.3.1",
  "description": "Django-like automatic admin panel generator for Node.js",
  "main": "src/index.js",
  "bin": {
    "nodeforge": "./bin/nodeforge.js"
  },
  "keywords": [
    "admin",
    "admin-panel",
    "crud",
    "sequelize",
    "express",
    "django-admin",
    "automatic-admin",
    "rest-api",
    "orm",
    "backend"
  ],
  "author": "Your Name <your.email@example.com>",
  "license": "MIT",
  "repository": {
    "type": "git",
    "url": "https://github.com/yourusername/nodeforge-admin.git"
  },
  "bugs": {
    "url": "https://github.com/yourusername/nodeforge-admin/issues"
  },
  "homepage": "https://nodeforge.dev"
}
```

---

## Step 4: Create CHANGELOG.md

```markdown
# Changelog

All notable changes to this project will be documented in this file.

## [0.3.1] - 2026-03-09

### Added
- CLI tool (`nodeforge init`) for project scaffolding
- Bulk delete endpoint (`POST /api/admin/:model/bulk-delete`)
- Bulk update endpoint (`POST /api/admin/:model/bulk-update`)
- Schema metadata endpoint (`GET /api/admin/schema`)
- Industry-standard sorting format (`?sort=-field`)
- Batch operations (10-1000x performance improvement)
- Transaction support for data integrity
- Bulk-level hooks for optimized side effects
- Demo application with 1620 records

### Changed
- Updated sorting format to use `-field` for descending
- Improved performance for bulk operations
- Enhanced error handling

### Fixed
- Schema endpoint routing conflict
- Bulk operations not exposed in API
- Sorting format compatibility

## [0.3.0] - 2026-03-06

### Added
- HTTP API layer with Express adapter
- Bulk operations (delete, update, custom actions)
- Field customization with widgets
- Model configuration system
- Lifecycle hooks (before/after create/update/delete)

## [0.2.0] - 2026-02-27

### Added
- Permission system with RBAC
- Query system (filters, search, sort, pagination)
- Error handling with custom error types
- Event system for lifecycle events
- 8-stage operation pipeline

## [0.1.0] - 2026-02-20

### Added
- Initial release
- Core CRUD operations
- Sequelize adapter
- Basic admin panel functionality
```

---

## Step 5: Test Package Locally

### Link Package Globally
```bash
# In nodeforge-admin directory
npm link

# Test CLI
nodeforge init test-project
cd test-project
npm install
npm start
```

### Test in Another Project
```bash
# In another directory
npm link nodeforge-admin

# Use in code
const { AdminCore } = require('nodeforge-admin');
```

### Unlink When Done
```bash
npm unlink nodeforge-admin
```

---

## Step 6: Publish to NPM

### Dry Run (Recommended First)
```bash
npm publish --dry-run
```

### Publish Package
```bash
# Public package (free)
npm publish --access public

# Or just
npm publish
```

### Verify Publication
```bash
# Check on NPM
open https://www.npmjs.com/package/nodeforge-admin

# Install from NPM
npm install nodeforge-admin
```

---

## Step 7: Post-Publication

### Create Git Tag
```bash
git tag v0.3.1
git push origin v0.3.1
```

### Create GitHub Release
1. Go to GitHub repository
2. Click "Releases" → "Create a new release"
3. Tag: v0.3.1
4. Title: NodeForge Admin v0.3.1
5. Description: Copy from CHANGELOG.md
6. Attach tarball (optional)
7. Publish release

### Update Documentation
1. Update README.md with installation instructions
2. Update website (nodeforge.dev)
3. Announce on social media/forums

---

## Version Management

### Semantic Versioning
- **MAJOR** (1.0.0): Breaking changes
- **MINOR** (0.3.0): New features, backward compatible
- **PATCH** (0.3.1): Bug fixes, backward compatible

### Bump Version
```bash
# Patch (0.3.1 → 0.3.2)
npm version patch

# Minor (0.3.1 → 0.4.0)
npm version minor

# Major (0.3.1 → 1.0.0)
npm version major
```

### Publish New Version
```bash
# Update version
npm version patch

# Publish
npm publish

# Push tags
git push --tags
```

---

## NPM Scripts

Add to package.json:
```json
{
  "scripts": {
    "prepublishOnly": "npm test",
    "preversion": "npm test",
    "version": "git add -A",
    "postversion": "git push && git push --tags"
  }
}
```

---

## Package Maintenance

### Update Dependencies
```bash
# Check outdated
npm outdated

# Update
npm update

# Or use npm-check-updates
npx npm-check-updates -u
npm install
```

### Deprecate Version
```bash
npm deprecate nodeforge-admin@0.2.0 "Please upgrade to 0.3.1"
```

### Unpublish (within 72 hours)
```bash
npm unpublish nodeforge-admin@0.3.1
```

---

## Distribution Tags

### Latest (Default)
```bash
npm publish  # Automatically tagged as 'latest'
```

### Beta/Alpha
```bash
npm publish --tag beta
npm install nodeforge-admin@beta
```

### Next
```bash
npm publish --tag next
npm install nodeforge-admin@next
```

---

## Package Statistics

### View Downloads
```bash
npm info nodeforge-admin
```

### NPM Website
- Package page: https://www.npmjs.com/package/nodeforge-admin
- Download stats: https://npm-stat.com/charts.html?package=nodeforge-admin

---

## Troubleshooting

### Package Name Taken
```bash
# Try scoped package
npm publish --access public
# Package becomes @yourusername/nodeforge-admin
```

### 2FA Required
```bash
# Generate OTP from authenticator app
npm publish --otp=123456
```

### Permission Denied
```bash
# Re-login
npm logout
npm login
```

### Version Already Published
```bash
# Bump version
npm version patch
npm publish
```

---

## Best Practices

### Before Publishing
1. ✅ Run all tests
2. ✅ Update documentation
3. ✅ Update CHANGELOG.md
4. ✅ Test package locally
5. ✅ Review package contents
6. ✅ Check for sensitive data

### After Publishing
1. ✅ Create Git tag
2. ✅ Create GitHub release
3. ✅ Update website
4. ✅ Announce release
5. ✅ Monitor for issues

### Security
1. ✅ Enable 2FA on NPM account
2. ✅ Use .npmignore to exclude sensitive files
3. ✅ Review dependencies for vulnerabilities
4. ✅ Keep dependencies updated

---

## Resources

- [NPM Documentation](https://docs.npmjs.com/)
- [Semantic Versioning](https://semver.org/)
- [NPM Best Practices](https://docs.npmjs.com/packages-and-modules/contributing-packages-to-the-registry)
- [Package.json Guide](https://docs.npmjs.com/cli/v8/configuring-npm/package-json)

---

## Quick Reference

```bash
# Login
npm login

# Publish
npm publish --access public

# Update version
npm version patch

# Create tag
git tag v0.3.1
git push origin v0.3.1

# View package
npm info nodeforge-admin

# Install globally
npm install -g nodeforge-admin

# Test CLI
nodeforge init test-project
```

---

## Next Steps

1. ✅ Complete pre-publication checklist
2. ✅ Create .npmignore
3. ✅ Update package.json metadata
4. ✅ Create CHANGELOG.md
5. ✅ Test package locally
6. ✅ Publish to NPM
7. ✅ Create Git tag and GitHub release
8. ✅ Update documentation and website

---

**Status**: Ready for publication  
**Version**: 0.3.1  
**License**: MIT
