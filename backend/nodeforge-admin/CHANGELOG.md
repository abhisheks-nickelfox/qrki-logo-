# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.1] - 2026-03-09

### Added
- CLI tool (`nodeforge init`) for project scaffolding
- Interactive prompts for project configuration
- ORM selection (Sequelize available, Prisma/TypeORM coming soon)
- Multiple database support (SQLite, PostgreSQL, MySQL)
- Demo models generation (User, Product, Category)
- Seed data script for quick testing
- Bulk delete endpoint (`POST /api/admin/:model/bulk-delete`)
- Bulk update endpoint (`POST /api/admin/:model/bulk-update`)
- Schema metadata endpoint (`GET /api/admin/schema`)
- Industry-standard sorting format (`?sort=-field` for descending)
- Batch operations with 10-1000x performance improvement
- Transaction support for data integrity
- Bulk-level hooks for optimized side effects
- Demo application with 1620 records (100 users, 20 categories, 500 products, 1000 orders)

### Changed
- Updated sorting format to use `-field` for descending (industry standard)
- Improved performance for bulk operations (10-1000x faster)
- Enhanced error handling with detailed messages
- Optimized query builder to reduce database queries

### Fixed
- Schema endpoint routing conflict (moved before admin routes)
- Bulk operations not exposed in API (added routes and controllers)
- Sorting format compatibility with industry standards

## [0.3.0] - 2026-03-06

### Added
- HTTP API layer with Express adapter
- Request parser for query parameters
- Response formatter for consistent API responses
- Route builder for automatic endpoint generation
- Bulk operations (delete, update, custom actions)
- Bulk action registry and handler
- Field customization with widgets
- Widget registry for custom field types
- Model configuration system
- Configuration validator and merger
- Lifecycle hooks (before/after create/update/delete)

### Changed
- Refactored core engine for better extensibility
- Improved error handling with custom error types
- Enhanced permission system with fine-grained control

## [0.2.0] - 2026-02-27

### Added
- Permission system with role-based access control (RBAC)
- Query system (filters, search, sort, pagination)
- Relation resolver for eager/lazy loading
- Filter parser for complex queries
- Search parser for full-text search
- Sort parser for multi-field sorting
- Error handling with custom error types
- Event system for lifecycle events
- 8-stage operation pipeline

### Changed
- Improved core engine architecture
- Enhanced adapter pattern for multiple ORMs
- Better separation of concerns

## [0.1.0] - 2026-02-20

### Added
- Initial release
- Core CRUD operations (create, read, update, delete, count)
- Sequelize adapter for database integration
- Basic admin panel functionality
- Model registry for automatic model discovery
- Service container for dependency injection
- Event bus for event-driven architecture
- Basic error handling
- Unit tests for core functionality

### Technical Details
- 386 tests with 100% pass rate
- 4-layer architecture (HTTP API, Core Engine, Business Logic, Data Access)
- 8-stage operation pipeline
- Support for Sequelize ORM
- Express.js integration

---

## Roadmap

### v0.4.0 - React Admin UI (Planned)
- React components for CRUD operations
- Responsive design
- Theme customization
- Integration with NodeForge Admin API

### v0.5.0 - Additional ORMs (Planned)
- Prisma adapter
- TypeORM adapter
- Mongoose adapter (MongoDB)

### v1.0.0 - Production Release (Planned)
- All core features complete
- Comprehensive documentation
- Multiple ORM support
- React UI package
- Plugin system
- Enterprise features

---

## Links

- [GitHub Repository](https://github.com/yourusername/nodeforge-admin)
- [NPM Package](https://www.npmjs.com/package/nodeforge-admin)
- [Documentation](https://nodeforge.dev)
- [Issues](https://github.com/yourusername/nodeforge-admin/issues)
