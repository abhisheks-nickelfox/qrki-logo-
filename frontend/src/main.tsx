import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AdminUI } from './AdminUI';

// Use environment variable or default to localhost
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/admin';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AdminUI
      apiUrl={API_URL}
      title="NodeForge Admin with Authentication"
      enableAuth={true}
    />
  </StrictMode>
);
