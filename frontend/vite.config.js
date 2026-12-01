import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// El proxy envía las peticiones /api al backend (Express) en el puerto 5000
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:5000' } },
});
