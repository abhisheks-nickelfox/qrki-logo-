# NodeForge Test Project - College Logos Management

A complete admin panel for managing college logos with automatic scraping, approval workflow, and user management.

---

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Seed the Database (IMPORTANT!)

The database needs to be populated with sample data before first use:

```bash
npm run seed
```

This will:
- ✅ Create all database tables (drops existing tables!)
- ✅ Create 3 admin users with different roles
- ✅ Create 20 colleges with various logo statuses
- ✅ Create 42 users associated with colleges

**⚠️ WARNING**: The seed command uses `{ force: true }` which **DROPS ALL EXISTING TABLES** and recreates them. Only run this on a fresh database or when you want to reset everything!

### 3. Start the Server

```bash
npm start
```

Server will be available at: `http://localhost:3000`

---

## Database Seeding Details

### What Gets Created?

#### 1. Admin Users (3 users)

| Username | Password | Role | Permissions |
|----------|----------|------|-------------|
| `admin` | `admin123` | SUPER_ADMIN | Full access to everything including admin user management |
| `editor` | `editor123` | EDITOR | Can view, create, and update (but not delete) |
| `viewer` | `viewer123` | VIEWER | Read-only access |

#### 2. Colleges (20 colleges)

The seed creates colleges with different logo statuses to test all workflows:

- **8 Verified** (approved logos): MIT, Stanford, Harvard, Berkeley, Caltech, UMich, UT Austin, Georgia Tech
- **3 Found** (pending approval): Princeton, Yale, Columbia
- **2 Manual** (admin uploaded): Johns Hopkins, Carnegie Mellon
- **2 Not Found** (scraper failed): UChicago, Cornell
- **5 Pending** (no logo yet): UPenn, Duke, Northwestern, UW, NYU

#### 3. Users (42 users)

- 2-3 users per college
- Realistic names and email addresses
- Associated with their respective colleges

### Seed Data Summary Output

After running `npm run seed`, you'll see:

```
📊 Seeding Summary:
═══════════════════════════════════════
👤 Admin Users: 3
   - SUPER_ADMIN: 1 (username: admin, password: admin123)
   - EDITOR: 1 (username: editor, password: editor123)
   - VIEWER: 1 (username: viewer, password: viewer123)

🏫 Colleges: 20
   - Verified (approved): 8
   - Found (pending approval): 3
   - Manual (uploaded by admin): 2
   - Not Found: 2
   - Pending: 5

👥 Users: 42
═══════════════════════════════════════
```

---

## For Someone Receiving This Code

If someone gives you this codebase, here's exactly what to do:

### Step 1: Prerequisites

Make sure you have installed:
- **Node.js** (v16 or higher) - [Download](https://nodejs.org/)
- **npm** (comes with Node.js)

Verify installation:
```bash
node --version
npm --version
```

### Step 2: Install Dependencies

```bash
cd nodeforge-test-project
npm install
```

This installs all required packages (Express, Sequelize, bcrypt, etc.)

### Step 3: Configure Environment (Optional)

Check the `.env` file for configuration. Default values work for local development:

```env
# Cloudinary (for logo uploads - optional for testing)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Server
PORT=3000

# JWT Secret (change in production!)
JWT_SECRET=nodeforge-admin-secret-change-in-production
```

### Step 4: Seed the Database

**This is the most important step!**

```bash
npm run seed
```

This creates:
- SQLite database file (`database.db`)
- All tables (admin_users, colleges, users)
- Sample data for testing

**You MUST run this before starting the server for the first time!**

### Step 5: Start the Server

```bash
npm start
```

You should see:
```
✅ NodeForge Admin Backend Server Running!
📍 Backend API: http://localhost:3000
🔐 Default Admin Credentials:
   Username: admin
   Password: admin123
```

### Step 6: Test the Application

#### Login to Admin Panel

1. Open browser: `http://localhost:3000/admin` (if UI is built)
2. Or use the API directly

#### Test Admin Login (API)

```bash
curl -X POST http://localhost:3000/api/admin/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

#### Test Public Endpoints

```bash
# Get college by domain
curl http://localhost:3000/api/colleges/by-domain/mit

# User login
curl -X POST http://localhost:3000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice Johnson","email":"alice@mit.edu"}'
```

---

## Database Information

### Database Type

This project uses **SQLite** - a file-based database that requires no separate server installation.

- **Database file**: `database.db` (created automatically)
- **Location**: `nodeforge-test-project/database.db`
- **No installation needed**: SQLite is included with the `sqlite3` npm package

### Database Schema

The seed script creates these tables:

1. **admin_users** - Admin panel users with authentication
2. **colleges** - College information and logo data
3. **users** - Website users associated with colleges

### Resetting the Database

If you want to start fresh:

```bash
# Option 1: Delete database and re-seed
rm database.db
npm run seed

# Option 2: Just re-seed (drops and recreates tables)
npm run seed
```

**⚠️ WARNING**: This will delete ALL existing data!

---

## Available Scripts

```bash
# Seed database with sample data
npm run seed

# Start the server
npm start

# Start with auto-reload (development)
npm run dev

# Create admin user via CLI
npm run admin:create

# List all admin users
npm run admin:list

# Change admin password
npm run admin:password
```

---

## Testing the Seeded Data

### Test Admin Logins

```bash
# Super Admin
curl -X POST http://localhost:3000/api/admin/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# Editor
curl -X POST http://localhost:3000/api/admin/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"editor","password":"editor123"}'

# Viewer
curl -X POST http://localhost:3000/api/admin/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"viewer","password":"viewer123"}'
```

### Test College Data

```bash
# Get MIT (verified logo)
curl http://localhost:3000/api/colleges/by-domain/mit

# Get Princeton (pending approval)
curl http://localhost:3000/api/colleges/by-domain/princeton

# Get Duke (no logo)
curl http://localhost:3000/api/colleges/by-domain/duke
```

### Test User Data

```bash
# Login as MIT student
curl -X POST http://localhost:3000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice Johnson","email":"alice@mit.edu"}'

# Login as Stanford student
curl -X POST http://localhost:3000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"name":"David Lee","email":"david@stanford.edu"}'
```

---

## Troubleshooting

### "Cannot find module" errors

```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### "Database locked" error

```bash
# Stop the server (Ctrl+C) and restart
npm start
```

### "Admin user already exists" error

This means the database already has data. Either:
1. Use existing admin credentials
2. Reset the database: `rm database.db && npm run seed`

### Port 3000 already in use

```bash
# Change port in .env file
echo "PORT=3001" >> .env
npm start
```

---

## Project Structure

```
nodeforge-test-project/
├── src/
│   ├── models/           # Database models
│   │   ├── AdminUser.js  # Admin authentication
│   │   ├── College.js    # College data
│   │   ├── User.js       # Website users
│   │   └── index.js
│   ├── services/         # Business logic
│   ├── routes/           # API routes
│   ├── seed/
│   │   └── seedData.js   # 👈 Database seeding script
│   └── database.js       # Database connection
├── server.js             # Main server file
├── package.json          # Dependencies and scripts
├── .env                  # Environment configuration
└── database.db           # SQLite database (created by seed)
```

---

## Important Notes

### For Development

- The seed script is **idempotent** - you can run it multiple times
- Each run **drops all tables** and recreates them with fresh data
- Useful for testing and development

### For Production

- **DO NOT** use the seed script in production!
- Create a proper migration system
- Use environment-specific passwords
- Change the JWT secret in `.env`

### Security Notes

- Default passwords are for development only
- Change all passwords before deploying
- Update JWT_SECRET in production
- Use proper environment variables

---

## Next Steps

1. ✅ Run `npm install`
2. ✅ Run `npm run seed`
3. ✅ Run `npm start`
4. 🎯 Login with `admin` / `admin123`
5. 🚀 Start building!

---

## Support

For issues:
1. Check this README
2. Check `../SETUP_INSTRUCTIONS.md` for full project setup
3. Check `API_DOCUMENTATION.md` for API details
4. Run test scripts to verify setup

---

**Version**: 1.0.0  
**Last Updated**: March 27, 2026
