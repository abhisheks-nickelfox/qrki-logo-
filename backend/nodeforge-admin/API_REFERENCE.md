# API Reference

Complete reference for all NodeForge Admin API endpoints.

## Base URL

All endpoints are relative to your configured base path:
```
/api/admin
```

## Authentication

NodeForge Admin doesn't include authentication by default. Add your own middleware:

```javascript
const authMiddleware = (req, res, next) => {
  // Your authentication logic
  if (!req.headers.authorization) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
};

app.use('/api/admin', authMiddleware, adminRoutes);
```

## Common Query Parameters

All list endpoints support these parameters:

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `limit` | number | Records per page | `?limit=50` |
| `offset` | number | Skip N records | `?offset=100` |
| `search` | string | Search term | `?search=john` |
| `sort` | string | Sort field(s) | `?sort=-createdAt` |
| `filter[field]` | any | Filter by field | `?filter[active]=true` |
| `include` | string | Load relations | `?include=category,user` |
| `attributes` | string | Select fields | `?attributes=id,name,email` |

## Endpoints

### List Records

Get a paginated list of records.

```http
GET /api/admin/:model
```

**Parameters:**
- `limit` (number, optional): Records per page (default: 20)
- `offset` (number, optional): Skip N records (default: 0)
- `search` (string, optional): Search term
- `sort` (string, optional): Sort field (prefix with `-` for descending)
- `filter[field]` (any, optional): Filter by field value
- `include` (string, optional): Comma-separated list of relations to load
- `attributes` (string, optional): Comma-separated list of fields to return

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": "USER",
      "active": true,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "meta": {
    "total": 100,
    "page": 1,
    "limit": 20
  }
}
```

**Examples:**
```bash
# Basic list
GET /api/admin/User

# With pagination
GET /api/admin/User?limit=50&offset=100

# With search
GET /api/admin/User?search=john

# With filter
GET /api/admin/User?filter[active]=true&filter[role]=ADMIN

# With sort
GET /api/admin/User?sort=-createdAt

# With relations
GET /api/admin/Order?include=user,product

# Select specific fields
GET /api/admin/User?attributes=id,name,email

# Combined
GET /api/admin/Product?search=laptop&filter[published]=true&sort=-price&limit=20
```

---

### Get Single Record

Get a single record by ID.

```http
GET /api/admin/:model/:id
```

**Parameters:**
- `include` (string, optional): Comma-separated list of relations to load

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "USER",
    "active": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Examples:**
```bash
# Get user by ID
GET /api/admin/User/1

# Get with relations
GET /api/admin/Order/123?include=user,product
```

---

### Create Record

Create a new record.

```http
POST /api/admin/:model
```

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "role": "USER",
  "active": true
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "USER",
    "active": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Examples:**
```bash
# Create user
curl -X POST http://localhost:3000/api/admin/User \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "role": "USER"
  }'

# Create product
curl -X POST http://localhost:3000/api/admin/Product \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Laptop",
    "sku": "LAP-001",
    "price": 999.99,
    "stock": 50,
    "categoryId": 1
  }'
```

---

### Update Record

Update an existing record.

```http
PUT /api/admin/:model/:id
PATCH /api/admin/:model/:id
```

**Request Body:**
```json
{
  "name": "Jane Doe",
  "active": false
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Jane Doe",
    "email": "john@example.com",
    "role": "USER",
    "active": false,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-02T00:00:00.000Z"
  }
}
```

**Examples:**
```bash
# Update user
curl -X PUT http://localhost:3000/api/admin/User/1 \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jane Doe",
    "active": false
  }'

# Partial update
curl -X PATCH http://localhost:3000/api/admin/Product/5 \
  -H "Content-Type: application/json" \
  -d '{
    "stock": 25
  }'
```

---

### Delete Record

Delete a record by ID.

```http
DELETE /api/admin/:model/:id
```

**Response:**
```json
{
  "success": true,
  "message": "Record deleted successfully"
}
```

**Examples:**
```bash
# Delete user
curl -X DELETE http://localhost:3000/api/admin/User/1

# Delete product
curl -X DELETE http://localhost:3000/api/admin/Product/5
```

---

### Count Records

Get the total count of records matching filters.

```http
GET /api/admin/:model/count
```

**Parameters:**
- `filter[field]` (any, optional): Filter by field value
- `search` (string, optional): Search term

**Response:**
```json
{
  "success": true,
  "data": {
    "count": 150
  }
}
```

**Examples:**
```bash
# Total count
GET /api/admin/User/count

# Count with filter
GET /api/admin/User/count?filter[active]=true

# Count with search
GET /api/admin/Product/count?search=laptop
```

---

### Bulk Delete

Delete multiple records at once.

```http
POST /api/admin/:model/bulk-delete
```

**Request Body:**
```json
{
  "ids": [1, 2, 3, 4, 5]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "deleted": 5
  }
}
```

**Examples:**
```bash
# Delete multiple users
curl -X POST http://localhost:3000/api/admin/User/bulk-delete \
  -H "Content-Type: application/json" \
  -d '{
    "ids": [1, 2, 3, 4, 5]
  }'
```

---

### Bulk Update

Update multiple records at once.

```http
POST /api/admin/:model/bulk-update
```

**Request Body:**
```json
{
  "ids": [1, 2, 3],
  "data": {
    "active": false,
    "role": "VIEWER"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "updated": 3
  }
}
```

**Examples:**
```bash
# Update multiple users
curl -X POST http://localhost:3000/api/admin/User/bulk-update \
  -H "Content-Type: application/json" \
  -d '{
    "ids": [1, 2, 3],
    "data": {
      "active": false
    }
  }'

# Update product stock
curl -X POST http://localhost:3000/api/admin/Product/bulk-update \
  -H "Content-Type: application/json" \
  -d '{
    "ids": [10, 11, 12],
    "data": {
      "stock": 0,
      "published": false
    }
  }'
```

---

## Filter Operators

Use operators for advanced filtering:

### Equality

```bash
# Equals
GET /api/admin/User?filter[role]=ADMIN

# Not equals
GET /api/admin/User?filter[role][ne]=ADMIN
```

### Comparison

```bash
# Greater than
GET /api/admin/Product?filter[price][gt]=100

# Greater than or equal
GET /api/admin/Product?filter[price][gte]=100

# Less than
GET /api/admin/Product?filter[price][lt]=1000

# Less than or equal
GET /api/admin/Product?filter[price][lte]=1000
```

### Pattern Matching

```bash
# Contains (case-insensitive)
GET /api/admin/User?filter[name][like]=john

# Starts with
GET /api/admin/Product?filter[sku][like]=PRD-%
```

### Array Operations

```bash
# In array
GET /api/admin/User?filter[role][in]=ADMIN,USER

# Not in array
GET /api/admin/User?filter[role][notIn]=VIEWER,GUEST
```

### Null Checks

```bash
# Is null
GET /api/admin/User?filter[deletedAt][isNull]=true

# Is not null
GET /api/admin/User?filter[deletedAt][isNotNull]=true
```

### Range

```bash
# Between
GET /api/admin/Product?filter[price][between]=100,500
```

---

## Error Responses

All errors follow this format:

```json
{
  "error": "ErrorType",
  "message": "Human-readable error message",
  "statusCode": 400,
  "details": null,
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Common Error Codes

| Status | Error Type | Description |
|--------|------------|-------------|
| 400 | `ValidationError` | Invalid input data |
| 400 | `QueryError` | Invalid query parameters |
| 401 | `AuthenticationError` | Not authenticated |
| 403 | `PermissionError` | Not authorized |
| 404 | `NotFoundError` | Record not found |
| 409 | `ConflictError` | Duplicate or conflict |
| 500 | `InternalError` | Server error |

**Examples:**

```json
// Validation error
{
  "error": "ValidationError",
  "message": "Validation failed",
  "statusCode": 400,
  "details": {
    "email": "Email is required",
    "password": "Password must be at least 8 characters"
  }
}

// Query error
{
  "error": "QueryError",
  "message": "Invalid filter field: invalidField",
  "statusCode": 400
}

// Not found
{
  "error": "NotFoundError",
  "message": "Record not found",
  "statusCode": 404
}
```

---

## Rate Limiting

NodeForge Admin includes built-in performance protection:

- Maximum 1000 records per request
- Maximum 3 levels of relation nesting
- 30-second query timeout

These can be configured:

```javascript
const admin = new AdminCore({
  performance: {
    maxLimit: 1000,
    defaultLimit: 20,
    maxIncludeDepth: 3,
    queryTimeout: 30000
  }
});
```

---

## Pagination

All list endpoints return pagination metadata:

```json
{
  "success": true,
  "data": [...],
  "meta": {
    "total": 1000,      // Total records
    "page": 5,          // Current page
    "limit": 20         // Records per page
  }
}
```

Calculate pages:
```javascript
const totalPages = Math.ceil(meta.total / meta.limit);
const hasNextPage = (meta.page * meta.limit) < meta.total;
const hasPrevPage = meta.page > 1;
```

---

## Schema Endpoint

Get model schema information:

```http
GET /api/admin/schema
```

**Response:**
```json
{
  "success": true,
  "data": {
    "User": {
      "name": "User",
      "fields": {
        "id": {
          "type": "INTEGER",
          "primaryKey": true,
          "autoIncrement": true
        },
        "name": {
          "type": "STRING",
          "allowNull": false
        },
        "email": {
          "type": "STRING",
          "allowNull": false,
          "unique": true
        },
        "role": {
          "type": "ENUM",
          "enumValues": ["ADMIN", "USER", "VIEWER"]
        }
      },
      "relations": {
        "orders": {
          "type": "HasMany",
          "model": "Order"
        }
      },
      "listDisplay": ["id", "name", "email", "role"],
      "searchFields": ["name", "email"],
      "filterFields": ["role", "active"],
      "sortableFields": ["name", "email", "createdAt"]
    }
  }
}
```

---

## Next Steps

- [Configuration Guide](./CONFIGURATION_GUIDE.md) - Customize your admin
- [CLI Reference](./CLI_REFERENCE.md) - Code generation
- [Hook API](./HOOK_API.md) - Lifecycle hooks
- [Examples](./examples/) - Real-world examples
