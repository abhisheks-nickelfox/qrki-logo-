# College Logos Admin Panel

Complete admin panel system for managing college logos with automatic scraping, approval workflow, and user management.

> **📖 Quick Links**: [Quick Start](QUICK_START.md) | [Structure Guide](STRUCTURE.md) | [API Docs](backend/API_DOCUMENTATION.md) | [Test Report](TEST_REPORT.md)

> **✅ Testing Status**: 18/18 tests passed (100%) - [View Report](TESTING_COMPLETE.md)

---

## 🚀 Quick Start

```bash
./setup.sh          # Linux/Mac
# OR
setup.bat           # Windows

npm start
```

Open: **http://localhost:3000**  
Login: **admin** / **admin123**

---

## 📁 Project Structure

```
college-logos-admin/
│
├── backend/                        # 🔧 Backend (Complete Application)
│   ├── nodeforge-admin/            # Framework (subfolder)
│   ├── src/
│   │   ├── models/                 # Database models
│   │   ├── services/               # Business logic
│   │   ├── routes/                 # API routes
│   │   └── seed/                   # Database seeding
│   ├── server.js                   # Main server
│   ├── database.db                 # SQLite database
│   └── package.json                # Backend dependencies
│
├── frontend/                       # 🎨 Frontend (React Admin UI)
│   ├── src/
│   │   ├── components/             # React components
│   │   ├── pages/                  # Page components
│   │   ├── contexts/               # React contexts
│   │   └── lib/                    # Utilities
│   ├── dist/                       # Built files
│   └── package.json                # Frontend dependencies
│
├── package.json                    # Root scripts
├── setup.sh / setup.bat            # Setup scripts
└── README.md                       # This file
```

**Simple Structure**: Just `backend/` and `frontend/` folders. The NodeForge framework is inside backend as a subfolder.

---

## 🎯 Features

### Backend
- ✅ NodeForge Admin Framework
- ✅ Express.js API server
- ✅ JWT authentication
- ✅ Role-based permissions
- ✅ File upload (Cloudinary)
- ✅ SQLite database
- ✅ Sequelize ORM

### Frontend
- ✅ React 18 + TypeScript
- ✅ Modern admin UI
- ✅ TailwindCSS styling
- ✅ Responsive design
- ✅ File upload interface
- ✅ Search & filters

### Demo Application
- ✅ 3 admin users (different roles)
- ✅ 20 colleges with logos
- ✅ 42 users
- ✅ Logo approval workflow
- ✅ Webhook API
- ✅ Public API endpoints

---

## 🛠️ Development

### Available Commands

```bash
# Setup (first time)
npm run setup              # Install, build, seed

# Start application
npm start                  # Start backend server

# Development mode
npm run dev:backend        # Backend with auto-reload
npm run dev:frontend       # Frontend with hot-reload

# Build
npm run build:frontend     # Build frontend for production

# Database
npm run seed               # Seed database with sample data

# Testing
npm test                   # Run tests
```

### Development Workflow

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

Access:
- Frontend Dev: http://localhost:5173
- Backend API: http://localhost:3000

---

## 🔐 Default Credentials

| Username | Password | Role | Access |
|----------|----------|------|--------|
| `admin` | `admin123` | SUPER_ADMIN | Full access |
| `editor` | `editor123` | EDITOR | Create & Edit |
| `viewer` | `viewer123` | VIEWER | Read-only |

**⚠️ Change passwords before production!**

---

## 📊 Sample Data

After running setup, you'll have:

- **3 Admin Users** - Different permission levels
- **20 Colleges** - Various logo statuses:
  - 8 verified (approved)
  - 3 found (pending approval)
  - 2 manual (admin uploaded)
  - 2 not found
  - 5 pending
- **42 Users** - Students across colleges

---

## 🧪 Testing

### Run Complete Test
```bash
npm test
```

### Manual API Testing
```bash
# Login
curl -X POST http://localhost:3000/api/admin/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# Get colleges
curl http://localhost:3000/api/admin/colleges \
  -H "Authorization: Bearer YOUR_TOKEN"

# Public endpoint
curl http://localhost:3000/api/colleges/by-domain/mit
```

---

## 📚 Documentation

- **Backend Framework**: `backend/nodeforge-admin/README.md`
- **Backend Application**: `backend/README.md`
- **API Documentation**: `backend/API_DOCUMENTATION.md`
- **Frontend**: `frontend/README.md`

---

## 🐛 Troubleshooting

### Port 3000 in use
```bash
# Edit backend/.env
PORT=3001
```

### Module not found
```bash
rm -rf node_modules package-lock.json
npm install
```

### Database issues
```bash
rm backend/database.db
npm run seed
```

### Frontend not loading
```bash
npm run build:frontend
```

---

## 🚀 Deployment

Before deploying:

1. Change all default passwords
2. Update `JWT_SECRET` in `.env`
3. Configure Cloudinary credentials
4. Use PostgreSQL/MySQL instead of SQLite
5. Enable HTTPS
6. Set up proper logging
7. Configure CORS
8. Set up monitoring

---

## 📖 Learn More

### Backend
- Framework: NodeForge Admin
- Server: Express.js
- Database: Sequelize + SQLite
- Auth: JWT + bcrypt

### Frontend
- Framework: React 18
- Language: TypeScript
- Styling: TailwindCSS
- Build: Vite

---

## 🤝 Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

---

## 📝 License

MIT License - see LICENSE file

---

## 🎓 For Developers

### Why This Structure?

- **Clear Separation** - Backend and frontend are separate
- **Easy to Understand** - No complex nesting
- **Standard Practice** - Like most web projects
- **Simple Setup** - One command to start

### Use Cases

- Internal admin tools
- Content management systems
- User management
- Data management
- API backends with admin UI

---

## 📞 Support

- **Issues**: Create an issue on GitHub
- **Documentation**: Check the docs in each folder
- **Demo**: Run the application to see examples

---

**Version**: 1.0.0  
**Node.js**: >=16.0.0  
**License**: MIT

---

**Ready to start? Run `./setup.sh` and you're good to go!** 🚀
