# NodeForge Admin CLI

Command-line tool for scaffolding NodeForge Admin projects.

## Installation

### Global Installation
```bash
npm install -g nodeforge-admin
```

### Local Installation
```bash
npm install nodeforge-admin
npx nodeforge init my-project
```

---

## Commands

### `nodeforge init [project-name]`

Create a new NodeForge Admin project with interactive prompts.

**Usage:**
```bash
nodeforge init my-admin-panel
```

**Options:**
- `-d, --database <type>` - Database type (sqlite, postgres, mysql) [default: sqlite]
- `-p, --port <number>` - Server port [default: 3000]
- `--skip-install` - Skip npm install

**Interactive Prompts:**
1. Project name (if not provided)
2. Database type (sqlite, postgres, mysql)
3. Server port
4. Include demo models? (User, Product, Category)
5. Include authentication setup?

**Example:**
```bash
# Interactive mode
nodeforge init

# With options
nodeforge init my-project --database postgres --port 4000

# Skip npm install
nodeforge init my-project --skip-install
```

---

## Generated Project Structure

```
my-admin-panel/
├── server.js                 # Express server entry point
├── package.json              # Dependencies and scripts
├── .env                      # Environment variables
├── .gitignore               # Git ignore rules
├── README.md                # Project documentation
└── src/
    ├── database.js          # Database configuration
    ├── models/              # Sequelize models
    │   ├── User.js
    │   ├── Product.js
    │   ├── Category.js
    │   └── index.js
    ├── admin/               # Admin configuration
    │   ├── admin.js         # Admin initialization
    │   └── configs/         # Model configurations
    │       ├── user.config.js
    │       ├── product.config.js
    │       └── category.config.js
    └── seed/                # Seed data (if demo included)
        └── seedData.js
```

---

## Quick Start

### 1. Create Project
```bash
nodeforge init my-admin-panel
```

### 2. Navigate to Project
```bash
cd my-admin-panel
```

### 3. Seed Database (if demo included)
```bash
npm run seed
```

### 4. Start Server
```bash
npm start
```

### 5. Access API
```
http://localhost:3000/api/admin
```

---

## Database Configuration

### SQLite (Default)
```env
DB_DIALECT=sqlite
DB_STORAGE=./database.db
```

### PostgreSQL
```env
DB_DIALECT=postgres
DB_HOST=localhost
DB_PORT=5432
DB_NAME=admin_db
DB_USER=postgres
DB_PASSWORD=password
```

### MySQL
```env
DB_DIALECT=mysql
DB_HOST=localhost
DB_PORT=3306
DB_NAME=admin_db
DB_USER=root
DB_PASSWORD=password
```

---

## Demo Models

When you choose to include demo models, the CLI generates:

### User Model
- Fields: id, name, email, role, active
- Roles: ADMIN, EDITOR, VIEWER
- Features: Email validation, role-based access

### Product Model
- Fields: id, name, sku, description, price, stock, published
- Features: SKU validation, price/stock management

### Category Model
- Fields: id, name, slug, description
- Features: Auto-slug generation, unique constraints

### Relations
- Category → Products (one-to-many)

---

## Available Scripts

### `npm start`
Start the production server

### `npm run dev`
Start the development server with auto-reload (requires nodemon)

### `npm run seed`
Seed the database with demo data (if demo models included)

---

## API Endpoints

The generated project includes these endpoints:

### CRUD Operations
```bash
GET    /api/admin/:model          # List records
GET    /api/admin/:model/:id      # Get record
POST   /api/admin/:model          # Create record
PUT    /api/admin/:model/:id      # Update record
DELETE /api/admin/:model/:id      # Delete record
```

### Bulk Operations
```bash
POST /api/admin/:model/bulk-delete
Body: { "ids": [1, 2, 3] }

POST /api/admin/:model/bulk-update
Body: { "ids": [1, 2, 3], "data": { "field": "value" } }
```

### Schema Metadata
```bash
GET /api/admin/schema  # Get complete schema for all models
```

### Query Parameters
```bash
?limit=20                # Pagination limit
?offset=0                # Pagination offset
?search=term             # Search across searchFields
?filter[field]=value     # Filter by field value
?sort=field              # Sort ascending
?sort=-field             # Sort descending
?include=Model1,Model2   # Include relations
```

---

## Customization

### Adding New Models

1. Create model file in `src/models/`:
```javascript
// src/models/Order.js
const { DataTypes } = require('sequelize');
const sequelize = require('../database');

const Order = sequelize.define('Order', {
  // Define fields
});

module.exports = Order;
```

2. Add to `src/models/index.js`:
```javascript
const Order = require('./Order');
module.exports = { User, Product, Category, Order };
```

3. Create admin config in `src/admin/configs/`:
```javascript
// src/admin/configs/order.config.js
module.exports = {
  listDisplay: ['id', 'orderNumber', 'status'],
  searchFields: ['orderNumber'],
  sortableFields: ['id', 'createdAt']
};
```

### Adding Hooks

Edit `src/admin/admin.js`:
```javascript
admin.on('after:create', async (ctx) => {
  // Custom logic after record creation
});
```

### Adding Custom Validation

Edit model config:
```javascript
// src/admin/configs/product.config.js
module.exports = {
  fields: {
    price: {
      widget: 'text',
      validation: {
        required: true,
        min: 0
      }
    }
  }
};
```

---

## Environment Variables

### Required
- `PORT` - Server port (default: 3000)
- `DB_DIALECT` - Database type (sqlite, postgres, mysql)

### SQLite
- `DB_STORAGE` - Database file path (default: ./database.db)

### PostgreSQL/MySQL
- `DB_HOST` - Database host (default: localhost)
- `DB_PORT` - Database port
- `DB_NAME` - Database name
- `DB_USER` - Database user
- `DB_PASSWORD` - Database password

### Optional
- `NODE_ENV` - Environment (development, production)

---

## Troubleshooting

### Port Already in Use
```bash
# Change port in .env
PORT=4000
```

### Database Connection Error
```bash
# Check database credentials in .env
# Ensure database server is running
```

### Module Not Found
```bash
# Reinstall dependencies
npm install
```

---

## Examples

### Create SQLite Project
```bash
nodeforge init blog-admin --database sqlite
cd blog-admin
npm run seed
npm start
```

### Create PostgreSQL Project
```bash
nodeforge init ecommerce-admin --database postgres --port 4000
cd ecommerce-admin
# Configure .env with PostgreSQL credentials
npm start
```

### Create Minimal Project (No Demo)
```bash
nodeforge init minimal-admin
# Choose "No" for demo models
cd minimal-admin
# Add your own models
npm start
```

---

## Next Steps

After creating your project:

1. **Review generated files** - Understand the project structure
2. **Configure database** - Update .env with your database credentials
3. **Add models** - Create your own models or use demo models
4. **Customize configs** - Adjust admin configurations as needed
5. **Add authentication** - Implement user authentication if needed
6. **Deploy** - Deploy to your hosting platform

---

## Resources

- [NodeForge Admin Documentation](https://nodeforge.dev)
- [GitHub Repository](https://github.com/yourusername/nodeforge-admin)
- [Examples](https://github.com/yourusername/nodeforge-admin/tree/main/examples)
- [API Reference](https://nodeforge.dev/api)

---

## Support

- GitHub Issues: https://github.com/yourusername/nodeforge-admin/issues
- Documentation: https://nodeforge.dev/docs
- Examples: https://github.com/yourusername/nodeforge-admin/tree/main/examples

---

## License

MIT License - See LICENSE file for details
