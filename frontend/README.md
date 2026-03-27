# NodeForge Admin UI

React-based admin UI for NodeForge Admin. Provides a complete admin panel interface with CRUD operations, search, filtering, sorting, and bulk actions.

## Status

🚧 **In Development** - Phase 1 Setup Complete

## Features

### ✅ Completed
- Project structure setup
- Vite + React + TypeScript configuration
- Tailwind CSS styling
- API client with full CRUD support
- TypeScript types and interfaces

### 🚧 In Progress
- Layout components (sidebar, header, content)
- Model list view with data table
- Pagination component
- Search functionality

### ⏳ Planned
- Model detail view
- Create/Edit forms
- Delete confirmation
- Filtering
- Bulk operations
- Relations support
- Field widgets
- Dark mode
- Responsive design

## Installation

```bash
npm install nodeforge-admin-ui
```

## Usage

### Basic Setup

```tsx
import { AdminUI } from 'nodeforge-admin-ui';
import 'nodeforge-admin-ui/styles.css';

function App() {
  return (
    <AdminUI
      apiUrl="http://localhost:3000/api/admin"
      title="My Admin Panel"
    />
  );
}
```

### Custom Configuration

```tsx
<AdminUI
  apiUrl="http://localhost:3000/api/admin"
  title="My Admin Panel"
  theme={{
    primaryColor: '#3b82f6',
    darkMode: true
  }}
  models={{
    Product: {
      icon: 'ShoppingCart',
      listDisplay: ['name', 'price', 'stock']
    },
    User: {
      icon: 'User',
      listDisplay: ['name', 'email', 'role']
    }
  }}
/>
```

## Development

### Setup

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Project Structure

```
src/
├── components/          # Reusable components
│   ├── Layout/         # Layout components
│   ├── Table/          # Data table
│   ├── Form/           # Form components
│   ├── Filters/        # Filter components
│   └── Common/         # Common UI elements
├── pages/              # Page components
│   ├── ModelList.tsx   # List view
│   ├── ModelShow.tsx   # Detail view
│   ├── ModelCreate.tsx # Create form
│   └── ModelEdit.tsx   # Edit form
├── hooks/              # Custom hooks
│   ├── useApi.ts       # API hooks
│   ├── useSchema.ts    # Schema hooks
│   └── useModels.ts    # Model hooks
├── lib/                # Utilities
│   ├── api.ts          # API client
│   ├── schema.ts       # Schema utilities
│   └── utils.ts        # Helper functions
├── types/              # TypeScript types
│   └── index.ts
├── App.tsx             # Main app component
└── main.tsx            # Entry point
```

## API Integration

### Endpoints

The UI connects to NodeForge Admin API endpoints:

```
GET    /api/admin/schema              # Get all models schema
GET    /api/admin/:model              # List records
GET    /api/admin/:model/:id          # Get record
POST   /api/admin/:model              # Create record
PUT    /api/admin/:model/:id          # Update record
DELETE /api/admin/:model/:id          # Delete record
POST   /api/admin/:model/bulk-delete  # Bulk delete
POST   /api/admin/:model/bulk-update  # Bulk update
```

### Query Parameters

```
?limit=20                # Pagination limit
?offset=0                # Pagination offset
?search=term             # Search
?filter[field]=value     # Filter
?sort=field              # Sort ascending
?sort=-field             # Sort descending
?include=Model1,Model2   # Include relations
```

## Tech Stack

- **React** 18+ - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Headless UI** - Accessible components
- **Heroicons** - Icons
- **TanStack Query** - Server state management
- **Axios** - HTTP client
- **React Router** - Routing
- **React Hook Form** - Form management
- **Zod** - Schema validation

## Roadmap

### Week 1: Core Setup ✅
- [x] Project setup
- [x] API client
- [ ] Layout components
- [ ] List view

### Week 2: CRUD Operations
- [ ] Detail view
- [ ] Create/Edit forms
- [ ] Delete confirmation
- [ ] Validation

### Week 3: Advanced Features
- [ ] Filtering
- [ ] Bulk operations
- [ ] Relations
- [ ] Field widgets

### Week 4: Polish
- [ ] Loading states
- [ ] Error handling
- [ ] Responsive design
- [ ] Dark mode
- [ ] Documentation

## Contributing

Contributions are welcome! Please read the contributing guidelines first.

## License

MIT

## Links

- [NodeForge Admin](https://github.com/yourusername/nodeforge-admin) - Backend framework
- [Documentation](https://nodeforge.dev) - Full documentation
- [Examples](https://github.com/yourusername/nodeforge-admin-ui/tree/main/examples) - Usage examples

