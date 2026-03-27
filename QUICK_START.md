# 🚀 Quick Start Guide

## One-Command Setup

```bash
./setup.sh          # Linux/Mac
# OR
setup.bat           # Windows
```

This will:
1. ✅ Install all dependencies
2. ✅ Build frontend
3. ✅ Seed database with sample data

---

## Start the Application

### Option 1: From Root Directory
```bash
npm start
```

### Option 2: From Backend Directory
```bash
cd backend
npm start
```

---

## Access the Application

Open your browser:
- **Backend API**: http://localhost:3000
- **Frontend UI**: Start separately (see below)

---

## Login

Default credentials:

| Username | Password | Role |
|----------|----------|------|
| admin | admin123 | SUPER_ADMIN |
| editor | editor123 | EDITOR |
| viewer | viewer123 | VIEWER |

---

## Development Mode

Run both backend and frontend in development mode:

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

Then open: http://localhost:5173

---

## Project Structure

```
college-logos-admin/
├── backend/           # 🔧 Backend (run: cd backend && npm start)
│   ├── nodeforge-admin/   # Framework
│   ├── src/               # App code
│   └── server.js          # Main server
│
└── frontend/          # 🎨 Frontend (run: cd frontend && npm run dev)
    ├── src/               # React code
    └── dist/              # Built files
```

---

## Common Commands

```bash
# Setup
npm run setup              # Full setup (install + build + seed)

# Start
npm start                  # Start backend
npm run dev:backend        # Backend with auto-reload
npm run dev:frontend       # Frontend with hot-reload

# Database
npm run seed               # Seed database

# Testing
npm test                   # Run tests
```

---

## Sample Data

After setup, you'll have:
- 3 admin users (different roles)
- 20 colleges with logos
- 42 users across colleges

---

## API Endpoints

### Authentication
```bash
# Login
POST http://localhost:3000/api/admin/auth/login
Body: {"username": "admin", "password": "admin123"}

# Get current user
GET http://localhost:3000/api/admin/auth/me
Header: Authorization: Bearer YOUR_TOKEN
```

### Colleges
```bash
# Get all colleges
GET http://localhost:3000/api/admin/colleges
Header: Authorization: Bearer YOUR_TOKEN

# Get by domain (public)
GET http://localhost:3000/api/colleges/by-domain/mit
```

### Users
```bash
# Get all users
GET http://localhost:3000/api/admin/users
Header: Authorization: Bearer YOUR_TOKEN
```

---

## Troubleshooting

### Port already in use
```bash
# Edit backend/.env
PORT=3001
```

### Module not found
```bash
cd backend
rm -rf node_modules package-lock.json
npm install
```

### Database issues
```bash
rm backend/database.db
npm run seed
```

---

## Next Steps

1. ✅ Run setup script
2. ✅ Start backend
3. ✅ Login with admin/admin123
4. ✅ Explore the admin panel
5. ✅ Check API documentation
6. ✅ Start building your features

---

## Documentation

- **Main README**: `README.md`
- **Structure Guide**: `STRUCTURE.md`
- **API Docs**: `backend/API_DOCUMENTATION.md`
- **Backend**: `backend/README.md`
- **Frontend**: `frontend/README.md`

---

## Support

- Check documentation in each folder
- Run the test suite: `npm test`
- Review sample data: `backend/src/seed/seedData.js`

---

**That's it! You're ready to go!** 🎉
