# NodeForge Admin - Framework Boundary Definition

**Status**: 🔒 Critical Architecture Decision  
**Date**: 2024-03-03  
**Context**: Defining scope before API layer implementation

---

## The Critical Question

**Is NodeForge Admin:**

**A) Headless CRUD Engine Only**
- Core orchestration framework
- ORM-agnostic adapters
- No HTTP layer
- No routing
- No UI
- Users bring their own Express/Fastify/NestJS

**B) Full-Stack Admin System**
- Core engine + HTTP layer
- Built-in REST API
- Opinionated routing
- Optional UI adapters
- Complete admin solution

---

## Decision: HYBRID APPROACH (Layered Architecture)

NodeForge Admin will be a **layered framework** with clear boundaries:

```
┌─────────────────────────────────────────────────────┐
│  Layer 4: UI Adapters (Optional, Separate Package) │
│  - React Admin Adapter                              │
│  - Vue Admin Adapter                                │
│  - AdminJS UI Adapter                               │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│  Layer 3: HTTP Adapters (Optional, Pluggable)      │
│  - Express Adapter (built-in)                       │
│  - Fastify Adapter (community)                      │
│  - NestJS Adapter (community)                       │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│  Layer 2: API Layer (Framework-Provided)           │
│  - REST API Generator                               │
│  - GraphQL API Generator (future)                   │
│  - RPC API Generator (future)                       │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│  Layer 1: Core Engine (Framework Core)             │
│  - AdminCore                                        │
│  - OperationPipeline                                │
│  - HookManager                                      │
│  - FieldCustomizer                                  │
│  - BulkActionHandler                                │
│  - PermissionEngine                                 │
│  - ORM Adapters                                     │
└─────────────────────────────────────────────────────┘
```

---

## Layer 1: Core Engine (Headless)

### Responsibility
Pure CRUD orchestration with no HTTP dependencies.

### What's Included
- ✅ AdminCore - Central orchestrator
- ✅ OperationPipeline - Lifecycle management
- ✅ HookManager - Lifecycle hooks
- ✅ FieldCustomizer - Field normalization/validation
- ✅ BulkActionHandler - Bulk operations
- ✅ PermissionEngine - Authorization
- ✅ ConfigManager - Model configuration
- ✅ ModelRegistry - Model management
- ✅ EventBus - Event system
- ✅ ORM Adapters - Database abstraction

### What's NOT Included
- ❌ HTTP request/response handling
- ❌ Routing
- ❌ Middleware
- ❌ Session management
- ❌ Authentication (only authorization)
- ❌ File uploads
- ❌ WebSockets

### Usage (Headless)
```javascript
const admin = new AdminCore();
admin.init(new SequelizeAdapter(sequelize));

// Direct programmatic usage
const result = await admin.execute('create', 'Product', {
  data: { name: 'Test', price: 99.99 },
  user: { id: 1, role: 'ADMIN' }
});
```

---

## Layer 2: API Layer (Framework-Provided)

### Responsibility
Generate REST/GraphQL APIs from core engine, but remain HTTP-framework agnostic.

### What's Included
- ✅ APIGenerator - Generates API definitions
- ✅ RouteBuilder - Builds route configurations
- ✅ RequestParser - Parses HTTP requests to core format
- ✅ ResponseFormatter - Formats core results to HTTP responses
- ✅ OpenAPI Generator - Generates OpenAPI/Swagger specs

### What's NOT Included
- ❌ Actual HTTP server
- ❌ Framework-specific middleware
- ❌ Request validation (uses core validation)
- ❌ Authentication middleware (users provide)

### API Definition Format
```javascript
const apiDefinition = admin.generateAPI({
  models: ['Product', 'User', 'Order'],
  operations: ['findAll', 'findOne', 'create', 'update', 'delete'],
  prefix: '/api/admin'
});

// Returns framework-agnostic API definition:
{
  routes: [
    {
      method: 'GET',
      path: '/api/admin/products',
      handler: async (request) => {
        // Framework-agnostic handler
        return await admin.execute('findAll', 'Product', {
          params: request.query,
          user: request.user
        });
      }
    },
    // ... more routes
  ],
  openapi: { ... } // OpenAPI 3.0 spec
}
```

---

## Layer 3: HTTP Adapters (Pluggable)

### Responsibility
Bind API definitions to specific HTTP frameworks.

### Express Adapter (Built-in)
```javascript
const { ExpressAdapter } = require('@nodeforge/admin-express');

const app = express();
const admin = new AdminCore();
admin.init(adapter);

// Bind to Express
const expressAdapter = new ExpressAdapter(admin);
app.use('/admin', expressAdapter.router());
```

### Fastify Adapter (Community)
```javascript
const { FastifyAdapter } = require('@nodeforge/admin-fastify');

const fastify = Fastify();
const admin = new AdminCore();
admin.init(adapter);

// Bind to Fastify
const fastifyAdapter = new FastifyAdapter(admin);
fastify.register(fastifyAdapter.plugin());
```

### NestJS Adapter (Community)
```javascript
import { NodeForgeModule } from '@nodeforge/admin-nestjs';

@Module({
  imports: [
    NodeForgeModule.forRoot({
      adapter: new SequelizeAdapter(sequelize)
    })
  ]
})
export class AppModule {}
```

---

## Layer 4: UI Adapters (Optional, Separate Packages)

### Responsibility
Connect frontend admin UIs to NodeForge backend.

### React Admin Adapter
```javascript
// @nodeforge/admin-react-admin
import { NodeForgeDataProvider } from '@nodeforge/admin-react-admin';

const dataProvider = NodeForgeDataProvider('/api/admin');

<Admin dataProvider={dataProvider}>
  <Resource name="products" />
</Admin>
```

### Refine Adapter
```javascript
// @nodeforge/admin-refine
import { NodeForgeDataProvider } from '@nodeforge/admin-refine';

const dataProvider = NodeForgeDataProvider('/api/admin');
```

---

## Package Structure

### Core Package
```
@nodeforge/admin (or nodeforge-admin)
- Core engine (Layer 1)
- API generator (Layer 2)
- No HTTP dependencies
```

### HTTP Adapters (Separate Packages)
```
@nodeforge/admin-express
- Express adapter
- Express middleware
- Depends on: express, @nodeforge/admin

@nodeforge/admin-fastify
- Fastify adapter
- Fastify plugin
- Depends on: fastify, @nodeforge/admin

@nodeforge/admin-nestjs
- NestJS module
- NestJS decorators
- Depends on: @nestjs/*, @nodeforge/admin
```

### UI Adapters (Separate Packages)
```
@nodeforge/admin-react-admin
- React Admin data provider
- Depends on: react-admin, @nodeforge/admin

@nodeforge/admin-refine
- Refine data provider
- Depends on: @refinedev/core, @nodeforge/admin
```

---

## What Goes Into Phase 2 Week 7-8

### ✅ Include in Core Package
1. **APIGenerator** - Generate framework-agnostic API definitions
2. **RouteBuilder** - Build route configurations
3. **RequestParser** - Parse requests to core format
4. **ResponseFormatter** - Format core results to HTTP responses
5. **OpenAPI Generator** - Generate OpenAPI specs

### ✅ Include as Built-in Adapter
6. **ExpressAdapter** - Reference implementation for Express

### ❌ Defer to Separate Packages
- Fastify adapter (community)
- NestJS adapter (community)
- React Admin adapter (community)
- Refine adapter (community)
- AdminJS UI (community)

---

## Boundary Rules

### Core Engine (Layer 1)
**Rule**: ZERO HTTP dependencies

**Allowed**:
- Pure JavaScript/Node.js
- ORM libraries (Sequelize, Prisma, etc.)
- Utility libraries (lodash, etc.)

**Forbidden**:
- Express
- Fastify
- Koa
- HTTP-specific libraries
- Request/response objects

### API Layer (Layer 2)
**Rule**: HTTP-aware but framework-agnostic

**Allowed**:
- HTTP concepts (methods, status codes, headers)
- Generic request/response interfaces
- OpenAPI/Swagger specs

**Forbidden**:
- Framework-specific code
- Middleware
- Routing implementations

### HTTP Adapters (Layer 3)
**Rule**: Framework-specific bindings only

**Allowed**:
- Framework-specific code
- Middleware
- Routing
- Request/response handling

**Forbidden**:
- Business logic
- CRUD operations
- Validation logic

---

## Benefits of This Approach

### 1. Flexibility
- ✅ Use as headless engine
- ✅ Use with any HTTP framework
- ✅ Use with any frontend

### 2. Testability
- ✅ Core engine tests without HTTP
- ✅ API layer tests without framework
- ✅ Adapter tests with framework

### 3. Maintainability
- ✅ Clear separation of concerns
- ✅ Independent versioning
- ✅ Community can build adapters

### 4. Adoption
- ✅ Low barrier to entry (headless)
- ✅ Quick start (Express adapter)
- ✅ Enterprise-ready (custom adapters)

---

## Comparison with Competitors

### AdminJS
- **Approach**: Full-stack with built-in Express
- **Flexibility**: Low (Express-only)
- **UI**: Built-in React UI

### Forest Admin
- **Approach**: SaaS with agent
- **Flexibility**: Medium (agent-based)
- **UI**: Hosted UI

### NodeForge Admin
- **Approach**: Layered with adapters
- **Flexibility**: High (any framework, any UI)
- **UI**: Bring your own

---

## Migration Path

### Phase 2 (Current)
- ✅ Core engine complete
- ✅ API generator (Week 7-8)
- ✅ Express adapter (Week 7-8)

### Phase 3 (Future)
- ⏳ Fastify adapter (community)
- ⏳ NestJS adapter (community)
- ⏳ GraphQL API generator
- ⏳ React Admin adapter (community)

### Phase 4 (Future)
- ⏳ Built-in UI (optional)
- ⏳ WebSocket support
- ⏳ Real-time features

---

## Decision Summary

**NodeForge Admin is:**

✅ **Headless CRUD engine** (Layer 1 - Core)  
✅ **API generator** (Layer 2 - Framework-agnostic)  
✅ **HTTP adapter system** (Layer 3 - Pluggable)  
✅ **UI adapter system** (Layer 4 - Optional)

**NOT:**

❌ Opinionated full-stack framework  
❌ Locked to Express  
❌ Locked to specific UI  
❌ SaaS platform

---

## Next Steps

### Week 7-8 Implementation

1. **Create API Layer** (Layer 2)
   - APIGenerator
   - RouteBuilder
   - RequestParser
   - ResponseFormatter
   - OpenAPI Generator

2. **Create Express Adapter** (Layer 3)
   - ExpressAdapter class
   - Middleware integration
   - Error handling
   - Example app

3. **Documentation**
   - API layer docs
   - Express adapter docs
   - Custom adapter guide
   - Migration guide

---

## Conclusion

NodeForge Admin is a **layered framework** with clear boundaries:

- **Core**: Headless CRUD engine (framework-agnostic)
- **API**: Framework-agnostic API generator
- **Adapters**: Pluggable HTTP and UI adapters
- **Flexibility**: Use any layer independently

This approach provides maximum flexibility while maintaining a clear, testable architecture.

**Status**: 🔒 **BOUNDARY DEFINED** - Ready for Phase 2 Week 7-8 implementation
