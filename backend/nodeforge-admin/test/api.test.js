/**
 * API Layer Tests
 * Tests for RequestParser, ResponseFormatter, RouteBuilder, and ExpressAdapter
 */

const { AdminCore, SequelizeAdapter } = require('../src');
const { Sequelize, DataTypes } = require('sequelize');
const RequestParser = require('../src/api/RequestParser');
const ResponseFormatter = require('../src/api/ResponseFormatter');
const RouteBuilder = require('../src/api/RouteBuilder');
const ExpressAdapter = require('../src/api/ExpressAdapter');
const { FrameworkError } = require('../src/errors');

describe('API Layer', () => {
  let sequelize;
  let admin;
  let Product;
  let User;

  beforeAll(async () => {
    // Setup in-memory database
    sequelize = new Sequelize({
      dialect: 'sqlite',
      storage: ':memory:',
      logging: false
    });

    // Define test models
    Product = sequelize.define('Product', {
      name: DataTypes.STRING,
      price: DataTypes.FLOAT,
      stock: DataTypes.INTEGER,
      status: DataTypes.STRING
    });

    User = sequelize.define('User', {
      name: DataTypes.STRING,
      email: DataTypes.STRING,
      role: DataTypes.STRING
    });

    await sequelize.sync();

    // Initialize admin with permissive permissions for testing
    admin = new AdminCore({
      permissions: {
        defaultPolicy: 'allow' // Allow all operations by default in tests
      }
    });
    const adapter = new SequelizeAdapter(sequelize);
    admin.init(adapter);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('RequestParser', () => {
    let parser;

    beforeEach(() => {
      parser = new RequestParser();
    });

    describe('parseListRequest', () => {
      test('should parse basic list request', () => {
        const req = {
          query: {
            page: '2',
            limit: '50'
          }
        };

        const result = parser.parseListRequest(req);

        expect(result.page).toBe(2);
        expect(result.limit).toBe(50);
      });

      test('should use default pagination', () => {
        const req = { query: {} };
        const result = parser.parseListRequest(req);

        expect(result.page).toBe(1);
        expect(result.limit).toBe(20);
      });

      test('should parse filters from JSON string', () => {
        const req = {
          query: {
            filters: '{"status":"active","price":{"$gt":100}}'
          }
        };

        const result = parser.parseListRequest(req);

        expect(result.filters).toEqual({
          status: 'active',
          price: { $gt: 100 }
        });
      });

      test('should parse filters from object', () => {
        const req = {
          query: {
            filters: { status: 'active' }
          }
        };

        const result = parser.parseListRequest(req);

        expect(result.filters).toEqual({ status: 'active' });
      });

      test('should handle invalid JSON filters gracefully', () => {
        const req = {
          query: {
            filters: 'invalid-json'
          }
        };

        const result = parser.parseListRequest(req);

        expect(result.filters).toEqual({});
      });

      test('should parse search parameter', () => {
        const req = {
          query: {
            search: 'laptop'
          }
        };

        const result = parser.parseListRequest(req);

        expect(result.search).toBe('laptop');
      });

      test('should parse sort parameter', () => {
        const req = {
          query: {
            sort: '-name'
          }
        };

        const result = parser.parseListRequest(req);

        expect(result.sort).toBe('-name');
      });

      test('should default sort order to ASC', () => {
        const req = {
          query: {
            sort: 'name'
          }
        };

        const result = parser.parseListRequest(req);

        expect(result.sort).toBe('name');
      });
    });

    describe('parseCreateRequest', () => {
      test('should extract body data', () => {
        const req = {
          body: {
            name: 'Laptop',
            price: 999
          }
        };

        const result = parser.parseCreateRequest(req);

        expect(result).toEqual({
          name: 'Laptop',
          price: 999
        });
      });

      test('should return empty object if no body', () => {
        const req = {};
        const result = parser.parseCreateRequest(req);

        expect(result).toEqual({});
      });
    });

    describe('parseUpdateRequest', () => {
      test('should extract body data', () => {
        const req = {
          body: {
            name: 'Updated Laptop',
            price: 1099
          }
        };

        const result = parser.parseUpdateRequest(req);

        expect(result).toEqual({
          name: 'Updated Laptop',
          price: 1099
        });
      });
    });

    describe('parseBulkDeleteRequest', () => {
      test('should extract ids array', () => {
        const req = {
          body: {
            ids: [1, 2, 3]
          }
        };

        const result = parser.parseBulkDeleteRequest(req);

        expect(result).toEqual([1, 2, 3]);
      });

      test('should return empty array if no ids', () => {
        const req = { body: {} };
        const result = parser.parseBulkDeleteRequest(req);

        expect(result).toEqual([]);
      });
    });

    describe('parseBulkUpdateRequest', () => {
      test('should extract ids and data', () => {
        const req = {
          body: {
            ids: [1, 2, 3],
            data: { status: 'archived' }
          }
        };

        const result = parser.parseBulkUpdateRequest(req);

        expect(result).toEqual({
          ids: [1, 2, 3],
          data: { status: 'archived' }
        });
      });

      test('should return empty arrays if no data', () => {
        const req = { body: {} };
        const result = parser.parseBulkUpdateRequest(req);

        expect(result).toEqual({
          ids: [],
          data: {}
        });
      });
    });

    describe('parseCustomActionRequest', () => {
      test('should extract ids and params', () => {
        const req = {
          body: {
            ids: [1, 2],
            params: { featured: true }
          }
        };

        const result = parser.parseCustomActionRequest(req);

        expect(result).toEqual({
          ids: [1, 2],
          params: { featured: true }
        });
      });
    });

    describe('extractUser', () => {
      test('should extract user from req.user', () => {
        const req = {
          user: { id: 1, role: 'admin' }
        };

        const result = parser.extractUser(req);

        expect(result).toEqual({ id: 1, role: 'admin' });
      });

      test('should extract user from req.session.user', () => {
        const req = {
          session: {
            user: { id: 2, role: 'editor' }
          }
        };

        const result = parser.extractUser(req);

        expect(result).toEqual({ id: 2, role: 'editor' });
      });

      test('should return guest user if no user found', () => {
        const req = {};
        const result = parser.extractUser(req);

        expect(result).toEqual({ id: null, role: 'guest' });
      });
    });

    describe('extractModelName', () => {
      test('should extract and capitalize model name from params.model', () => {
        const req = {
          params: { model: 'product' }
        };

        const result = parser.extractModelName(req);

        expect(result).toBe('Product');
      });

      test('should extract from params.resource', () => {
        const req = {
          params: { resource: 'user' }
        };

        const result = parser.extractModelName(req);

        expect(result).toBe('User');
      });

      test('should throw error if no model name found', () => {
        const req = { params: {} };

        expect(() => parser.extractModelName(req)).toThrow('Model name not found');
      });
    });

    describe('extractId', () => {
      test('should extract ID from params', () => {
        const req = {
          params: { id: '123' }
        };

        const result = parser.extractId(req);

        expect(result).toBe('123');
      });
    });

    describe('extractActionName', () => {
      test('should extract action name from params', () => {
        const req = {
          params: { action: 'mark-featured' }
        };

        const result = parser.extractActionName(req);

        expect(result).toBe('mark-featured');
      });
    });
  });

  describe('ResponseFormatter', () => {
    let formatter;

    beforeEach(() => {
      formatter = new ResponseFormatter();
    });

    describe('success', () => {
      test('should format success response with default status', () => {
        const result = formatter.success({ message: 'OK' });

        expect(result).toEqual({
          statusCode: 200,
          body: { message: 'OK' }
        });
      });

      test('should format success response with custom status', () => {
        const result = formatter.success({ message: 'Created' }, 201);

        expect(result).toEqual({
          statusCode: 201,
          body: { message: 'Created' }
        });
      });
    });

    describe('list', () => {
      test('should format list response with pagination', () => {
        const result = formatter.list({
          rows: [{ id: 1 }, { id: 2 }],
          total: 100,
          page: 2,
          limit: 20
        });

        expect(result.statusCode).toBe(200);
        expect(result.body.data).toEqual([{ id: 1 }, { id: 2 }]);
        expect(result.body.pagination).toEqual({
          page: 2,
          limit: 20,
          total: 100,
          pages: 5
        });
      });

      test('should handle data property instead of rows', () => {
        const result = formatter.list({
          data: [{ id: 1 }],
          total: 1,
          page: 1,
          limit: 20
        });

        expect(result.body.data).toEqual([{ id: 1 }]);
      });

      test('should use defaults for missing pagination', () => {
        const result = formatter.list({
          rows: []
        });

        expect(result.body.pagination).toEqual({
          page: 1,
          limit: 20,
          total: 0,
          pages: 0
        });
      });
    });

    describe('single', () => {
      test('should format single record response', () => {
        const record = { id: 1, name: 'Test' };
        const result = formatter.single(record);

        expect(result).toEqual({
          statusCode: 200,
          body: { data: record }
        });
      });
    });

    describe('create', () => {
      test('should format create response with 201 status', () => {
        const record = { id: 1, name: 'New' };
        const result = formatter.create(record);

        expect(result).toEqual({
          statusCode: 201,
          body: { data: record }
        });
      });
    });

    describe('update', () => {
      test('should format update response', () => {
        const record = { id: 1, name: 'Updated' };
        const result = formatter.update(record);

        expect(result).toEqual({
          statusCode: 200,
          body: { data: record }
        });
      });
    });

    describe('delete', () => {
      test('should format delete response', () => {
        const result = formatter.delete();

        expect(result).toEqual({
          statusCode: 200,
          body: { message: 'Record deleted successfully' }
        });
      });
    });

    describe('bulk', () => {
      test('should format bulk operation response', () => {
        const result = formatter.bulk({
          success: 8,
          failed: 2,
          total: 10,
          errors: [{ id: 3, error: 'Not found' }]
        });

        expect(result.statusCode).toBe(200);
        expect(result.body).toEqual({
          success: 8,
          failed: 2,
          total: 10,
          errors: [{ id: 3, error: 'Not found' }]
        });
      });
    });

    describe('action', () => {
      test('should format custom action response', () => {
        const result = formatter.action({ updated: 5 });

        expect(result).toEqual({
          statusCode: 200,
          body: { data: { updated: 5 } }
        });
      });
    });

    describe('error', () => {
      test('should format FrameworkError', () => {
        const error = new FrameworkError('Test error', 'TEST_ERROR', { field: 'name' });
        error.statusCode = 400;

        const result = formatter.error(error);

        expect(result.statusCode).toBe(400);
        expect(result.body.error).toBe('FrameworkError');
        expect(result.body.message).toBe('Test error');
        expect(result.body.details).toEqual({ field: 'name' });
      });

      test('should format unknown error with 500 status', () => {
        const error = new Error('Unknown error');
        const result = formatter.error(error);

        expect(result.statusCode).toBe(500);
        expect(result.body.error).toBe('InternalServerError');
        expect(result.body.message).toBe('Unknown error');
      });

      test('should handle error without message', () => {
        const error = new Error();
        const result = formatter.error(error);

        expect(result.body.message).toBe('An unexpected error occurred');
      });
    });

    describe('validationError', () => {
      test('should format validation error', () => {
        const errors = {
          name: 'Name is required',
          email: 'Invalid email'
        };

        const result = formatter.validationError(errors);

        expect(result).toEqual({
          statusCode: 400,
          body: {
            error: 'ValidationError',
            message: 'Validation failed',
            details: errors
          }
        });
      });
    });

    describe('notFound', () => {
      test('should format not found error', () => {
        const result = formatter.notFound('Product');

        expect(result).toEqual({
          statusCode: 404,
          body: {
            error: 'NotFound',
            message: 'Product not found',
            details: {}
          }
        });
      });

      test('should use default resource name', () => {
        const result = formatter.notFound();

        expect(result.body.message).toBe('Resource not found');
      });
    });

    describe('unauthorized', () => {
      test('should format unauthorized error', () => {
        const result = formatter.unauthorized();

        expect(result).toEqual({
          statusCode: 401,
          body: {
            error: 'Unauthorized',
            message: 'Authentication required',
            details: {}
          }
        });
      });
    });

    describe('forbidden', () => {
      test('should format forbidden error', () => {
        const result = formatter.forbidden();

        expect(result).toEqual({
          statusCode: 403,
          body: {
            error: 'Forbidden',
            message: 'You do not have permission to perform this action',
            details: {}
          }
        });
      });
    });
  });

  describe('RouteBuilder', () => {
    let routeBuilder;

    beforeEach(() => {
      routeBuilder = new RouteBuilder(admin);
    });

    describe('buildRoutes', () => {
      test('should build routes for all models', () => {
        const routes = routeBuilder.buildRoutes();

        expect(routes.length).toBeGreaterThan(0);
        expect(routes.length).toBe(16); // 2 models × 8 routes each
      });

      test('should include all CRUD routes', () => {
        const routes = routeBuilder.buildRoutes();
        const productRoutes = routes.filter(r => r.modelName === 'Product');

        const handlers = productRoutes.map(r => r.handler);
        expect(handlers).toContain('list');
        expect(handlers).toContain('create');
        expect(handlers).toContain('get');
        expect(handlers).toContain('update');
        expect(handlers).toContain('delete');
        expect(handlers).toContain('bulkDelete');
        expect(handlers).toContain('bulkUpdate');
        expect(handlers).toContain('customAction');
      });
    });

    describe('buildModelRoutes', () => {
      test('should build 8 routes for a model', () => {
        const routes = routeBuilder.buildModelRoutes('Product');

        expect(routes.length).toBe(8);
      });

      test('should create correct route paths', () => {
        const routes = routeBuilder.buildModelRoutes('Product');

        const paths = routes.map(r => r.path);
        expect(paths).toContain('/products');
        expect(paths).toContain('/products/:id');
        expect(paths).toContain('/products/bulk-delete');
        expect(paths).toContain('/products/bulk-update');
        expect(paths).toContain('/products/actions/:action');
      });

      test('should set correct HTTP methods', () => {
        const routes = routeBuilder.buildModelRoutes('Product');

        const listRoute = routes.find(r => r.handler === 'list');
        expect(listRoute.method).toBe('GET');

        const createRoute = routes.find(r => r.handler === 'create');
        expect(createRoute.method).toBe('POST');

        const updateRoute = routes.find(r => r.handler === 'update');
        expect(updateRoute.method).toBe('PUT');

        const deleteRoute = routes.find(r => r.handler === 'delete');
        expect(deleteRoute.method).toBe('DELETE');
      });

      test('should include descriptions', () => {
        const routes = routeBuilder.buildModelRoutes('Product');

        routes.forEach(route => {
          expect(route.description).toBeDefined();
          expect(typeof route.description).toBe('string');
        });
      });
    });

    describe('toResourceName', () => {
      test('should pluralize regular nouns', () => {
        expect(routeBuilder.toResourceName('Product')).toBe('products');
        expect(routeBuilder.toResourceName('User')).toBe('users');
      });

      test('should handle nouns ending in y', () => {
        expect(routeBuilder.toResourceName('Category')).toBe('categories');
      });

      test('should handle nouns ending in s', () => {
        expect(routeBuilder.toResourceName('Status')).toBe('statuses');
      });
    });

    describe('getRouteMetadata', () => {
      test('should return metadata grouped by model', () => {
        const metadata = routeBuilder.getRouteMetadata();

        expect(metadata).toHaveProperty('Product');
        expect(metadata).toHaveProperty('User');
        expect(Array.isArray(metadata.Product)).toBe(true);
        expect(metadata.Product.length).toBe(8);
      });

      test('should include route details', () => {
        const metadata = routeBuilder.getRouteMetadata();
        const productRoute = metadata.Product[0];

        expect(productRoute).toHaveProperty('method');
        expect(productRoute).toHaveProperty('path');
        expect(productRoute).toHaveProperty('handler');
        expect(productRoute).toHaveProperty('description');
      });
    });

    describe('File Upload Integration', () => {
      let uploadManager;
      let mockAdapter;
      let FileField;

      beforeEach(() => {
        // Mock UploadManager and FileField
        FileField = require('../src/fields/FileField');
        const UploadManager = require('../src/upload/UploadManager');
        const StorageAdapter = require('../src/storage/StorageAdapter');

        class MockStorageAdapter extends StorageAdapter {
          async upload(file, options) {
            return { url: 'https://example.com/file.jpg', key: 'file.jpg' };
          }
          async delete(key) {
            return true;
          }
          getUrl(key) {
            return `https://example.com/${key}`;
          }
        }

        mockAdapter = new MockStorageAdapter();
        uploadManager = new UploadManager();
        uploadManager.registerStorage('default', mockAdapter);
      });

      test('should not include upload routes without upload manager', () => {
        const routes = routeBuilder.buildModelRoutes('Product');
        const uploadRoutes = routes.filter(r => r.handler === 'upload');
        
        expect(uploadRoutes.length).toBe(0);
      });

      test('should include upload routes when upload manager is set', () => {
        const fileField = new FileField({
          name: 'avatar',
          modelName: 'User',
          adapter: 'default'
        });
        uploadManager.registerFileField('User', 'avatar', fileField);
        routeBuilder.setUploadManager(uploadManager);

        const routes = routeBuilder.buildModelRoutes('User');
        const uploadRoutes = routes.filter(r => r.handler === 'upload');
        const deleteRoutes = routes.filter(r => r.handler === 'deleteFile');

        expect(uploadRoutes.length).toBe(1);
        expect(deleteRoutes.length).toBe(1);
        expect(uploadRoutes[0].path).toBe('/users/:id/upload/avatar');
        expect(deleteRoutes[0].path).toBe('/users/:id/upload/avatar');
      });

      test('should include multiple upload routes for multiple file fields', () => {
        const avatarField = new FileField({
          name: 'avatar',
          modelName: 'User',
          adapter: 'default'
        });
        const coverField = new FileField({
          name: 'cover',
          modelName: 'User',
          adapter: 'default'
        });
        uploadManager.registerFileField('User', 'avatar', avatarField);
        uploadManager.registerFileField('User', 'cover', coverField);
        routeBuilder.setUploadManager(uploadManager);

        const routes = routeBuilder.buildModelRoutes('User');
        const uploadRoutes = routes.filter(r => r.handler === 'upload');
        const deleteRoutes = routes.filter(r => r.handler === 'deleteFile');

        expect(uploadRoutes.length).toBe(2);
        expect(deleteRoutes.length).toBe(2);
      });

      test('should set correct metadata for upload routes', () => {
        const fileField = new FileField({
          name: 'avatar',
          modelName: 'User',
          adapter: 'default'
        });
        uploadManager.registerFileField('User', 'avatar', fileField);
        routeBuilder.setUploadManager(uploadManager);

        const routes = routeBuilder.buildModelRoutes('User');
        const uploadRoute = routes.find(r => r.handler === 'upload');

        expect(uploadRoute.method).toBe('POST');
        expect(uploadRoute.modelName).toBe('User');
        expect(uploadRoute.fieldName).toBe('avatar');
        expect(uploadRoute.description).toContain('avatar');
      });

      test('getFileFieldsForModel should return empty array without upload manager', () => {
        const fields = routeBuilder.getFileFieldsForModel('User');
        expect(fields).toEqual([]);
      });

      test('getFileFieldsForModel should return file fields for model', () => {
        const fileField = new FileField({
          name: 'avatar',
          modelName: 'User',
          adapter: 'default'
        });
        uploadManager.registerFileField('User', 'avatar', fileField);
        routeBuilder.setUploadManager(uploadManager);

        const fields = routeBuilder.getFileFieldsForModel('User');
        expect(fields.length).toBe(1);
        expect(fields[0].name).toBe('avatar');
        expect(fields[0].modelName).toBe('User');
      });

      test('getFileFieldsForModel should return empty array for model without file fields', () => {
        const fileField = new FileField({
          name: 'avatar',
          modelName: 'User',
          adapter: 'default'
        });
        uploadManager.registerFileField('User', 'avatar', fileField);
        routeBuilder.setUploadManager(uploadManager);

        const fields = routeBuilder.getFileFieldsForModel('Product');
        expect(fields).toEqual([]);
      });
    });
  });

  describe('ExpressAdapter', () => {

    let adapter;
    let mockExpress;
    let mockRouter;

    beforeEach(async () => {
      // Create test data
      await Product.create({
        name: 'Test Product',
        price: 99.99,
        stock: 10,
        status: 'active'
      });

      // Mock Express
      mockRouter = {
        get: jest.fn(),
        post: jest.fn(),
        put: jest.fn(),
        delete: jest.fn(),
        use: jest.fn()
      };

      mockExpress = {
        Router: jest.fn(() => mockRouter)
      };

      adapter = new ExpressAdapter(admin, { cors: true });
    });

    afterEach(async () => {
      await Product.destroy({ where: {}, truncate: true });
    });

    describe('createRouter', () => {
      test('should create Express router', () => {
        const router = adapter.createRouter(mockExpress);

        expect(mockExpress.Router).toHaveBeenCalled();
        expect(router).toBe(mockRouter);
      });

      test('should add CORS middleware when enabled', () => {
        adapter.createRouter(mockExpress);

        expect(mockRouter.use).toHaveBeenCalled();
        const calls = mockRouter.use.mock.calls;
        expect(calls.length).toBeGreaterThan(0);
      });

      test('should not add CORS middleware when disabled', () => {
        const noCorsAdapter = new ExpressAdapter(admin, { cors: false });
        noCorsAdapter.createRouter(mockExpress);

        // Should only have error middleware, not CORS
        expect(mockRouter.use).toHaveBeenCalledTimes(1);
      });

      test('should mount all routes', () => {
        adapter.createRouter(mockExpress);

        // Should have called router methods for all routes
        expect(mockRouter.get).toHaveBeenCalled();
        expect(mockRouter.post).toHaveBeenCalled();
        expect(mockRouter.put).toHaveBeenCalled();
        expect(mockRouter.delete).toHaveBeenCalled();
      });

      test('should add error handling middleware', () => {
        adapter.createRouter(mockExpress);

        const errorMiddleware = mockRouter.use.mock.calls.find(call => {
          const fn = call[0];
          return fn.length === 4; // Error middleware has 4 params
        });

        expect(errorMiddleware).toBeDefined();
      });
    });

    describe('handleList', () => {
      test('should handle list request', async () => {
        const req = {
          query: { page: '1', limit: '20' }
        };

        const result = await adapter.handleList(req, 'Product', {});

        expect(result.statusCode).toBe(200);
        expect(result.body.data).toBeDefined();
        expect(Array.isArray(result.body.data)).toBe(true);
        expect(result.body.pagination).toBeDefined();
      });
    });

    describe('handleCreate', () => {
      test('should handle create request', async () => {
        const req = {
          body: {
            name: 'New Product',
            price: 149.99,
            stock: 5,
            status: 'active'
          }
        };

        const user = { id: 1, role: 'ADMIN' };
        const result = await adapter.handleCreate(req, 'Product', user);

        expect(result.statusCode).toBe(201);
        expect(result.body.data).toBeDefined();
        expect(result.body.data.name).toBe('New Product');
      });
    });

    describe('handleGet', () => {
      test('should handle get request', async () => {
        const product = await Product.findOne();
        const req = {
          params: { id: product.id }
        };

        const result = await adapter.handleGet(req, 'Product', {});

        expect(result.statusCode).toBe(200);
        expect(result.body.data).toBeDefined();
        expect(result.body.data.id).toBe(product.id);
      });

      test('should return 404 for non-existent record', async () => {
        const req = {
          params: { id: 99999 }
        };

        const result = await adapter.handleGet(req, 'Product', {});

        expect(result.statusCode).toBe(404);
        expect(result.body.error).toBe('NotFound');
      });
    });

    describe('handleUpdate', () => {
      test('should handle update request', async () => {
        const product = await Product.findOne();
        const req = {
          params: { id: product.id },
          body: { name: 'Updated Product' }
        };

        const user = { id: 1, role: 'ADMIN' };
        const result = await adapter.handleUpdate(req, 'Product', user);

        expect(result.statusCode).toBe(200);
        expect(result.body.data.name).toBe('Updated Product');
      });
    });

    describe('handleDelete', () => {
      test('should handle delete request', async () => {
        const product = await Product.findOne();
        const req = {
          params: { id: product.id }
        };

        const user = { id: 1, role: 'ADMIN' };
        const result = await adapter.handleDelete(req, 'Product', user);

        expect(result.statusCode).toBe(200);
        expect(result.body.message).toContain('deleted');

        // Verify deletion
        const deleted = await Product.findByPk(product.id);
        expect(deleted).toBeNull();
      });
    });

    describe('handleBulkDelete', () => {
      test('should handle bulk delete request', async () => {
        const p1 = await Product.create({ name: 'P1', price: 10, stock: 1, status: 'active' });
        const p2 = await Product.create({ name: 'P2', price: 20, stock: 2, status: 'active' });

        const req = {
          body: { ids: [p1.id, p2.id] }
        };

        const user = { id: 1, role: 'ADMIN' };
        const result = await adapter.handleBulkDelete(req, 'Product', user);

        expect(result.statusCode).toBe(200);
        expect(result.body.success).toBeGreaterThan(0);
      });
    });

    describe('handleBulkUpdate', () => {
      test('should handle bulk update request', async () => {
        const p1 = await Product.create({ name: 'P1', price: 10, stock: 1, status: 'active' });
        const p2 = await Product.create({ name: 'P2', price: 20, stock: 2, status: 'active' });

        const req = {
          body: {
            ids: [p1.id, p2.id],
            data: { status: 'archived' }
          }
        };

        const user = { id: 1, role: 'ADMIN' };
        const result = await adapter.handleBulkUpdate(req, 'Product', user);

        expect(result.statusCode).toBe(200);
        expect(result.body.success).toBeGreaterThan(0);
      });
    });

    describe('corsMiddleware', () => {
      test('should set CORS headers', () => {
        const middleware = adapter.corsMiddleware();
        const mockRes = {
          header: jest.fn(),
          sendStatus: jest.fn()
        };
        const mockNext = jest.fn();

        middleware({ method: 'GET' }, mockRes, mockNext);

        expect(mockRes.header).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
        expect(mockRes.header).toHaveBeenCalledWith('Access-Control-Allow-Methods', expect.any(String));
        expect(mockNext).toHaveBeenCalled();
      });

      test('should handle OPTIONS preflight', () => {
        const middleware = adapter.corsMiddleware();
        const mockRes = {
          header: jest.fn(),
          sendStatus: jest.fn()
        };
        const mockNext = jest.fn();

        middleware({ method: 'OPTIONS' }, mockRes, mockNext);

        expect(mockRes.sendStatus).toHaveBeenCalledWith(200);
        expect(mockNext).not.toHaveBeenCalled();
      });
    });

    describe('errorMiddleware', () => {
      test('should format and send error response', () => {
        const middleware = adapter.errorMiddleware();
        const error = new Error('Test error');
        const mockRes = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn()
        };

        middleware(error, {}, mockRes, jest.fn());

        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith(
          expect.objectContaining({
            error: 'InternalServerError',
            message: 'Test error'
          })
        );
      });
    });
  });

  describe('Integration - AdminCore.createExpressRouter', () => {
    test('should create router through AdminCore', () => {
      const mockExpress = {
        Router: jest.fn(() => ({
          get: jest.fn(),
          post: jest.fn(),
          put: jest.fn(),
          delete: jest.fn(),
          use: jest.fn()
        }))
      };

      const router = admin.createExpressRouter(mockExpress);

      expect(router).toBeDefined();
      expect(mockExpress.Router).toHaveBeenCalled();
    });

    test('should pass options to ExpressAdapter', () => {
      const mockExpress = {
        Router: jest.fn(() => ({
          get: jest.fn(),
          post: jest.fn(),
          put: jest.fn(),
          delete: jest.fn(),
          use: jest.fn()
        }))
      };

      admin.createExpressRouter(mockExpress, {
        cors: false,
        prefix: '/admin'
      });

      // Should create router without errors
      expect(mockExpress.Router).toHaveBeenCalled();
    });
  });
});
