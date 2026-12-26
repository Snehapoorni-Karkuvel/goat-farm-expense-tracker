import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite dev server proxies /api calls to our .NET Core API on port 5276.
// That means React code can just fetch('/api/batches') without hardcoding URLs!
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5276',
        changeOrigin: true,
      },
    },
  },
});
