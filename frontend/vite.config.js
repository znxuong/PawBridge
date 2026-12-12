import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

// Unified local entry point: the browser and API clients talk only to
// http://localhost:5173 and Vite forwards each /api route to its microservice.
const proxy = {
  '/api/pets': { target: 'http://127.0.0.1:8082', changeOrigin: true },
  '/api/species': { target: 'http://127.0.0.1:8082', changeOrigin: true },
  '/api/breeds': { target: 'http://127.0.0.1:8082', changeOrigin: true },
  '/api/adopters': { target: 'http://127.0.0.1:8083', changeOrigin: true },
  '/api/adoption-requests': { target: 'http://127.0.0.1:8083', changeOrigin: true },
  '/api/handovers': { target: 'http://127.0.0.1:8083', changeOrigin: true },
  '/api/rescue-reports': { target: 'http://127.0.0.1:8081', changeOrigin: true },
  '/api/rescue-teams': { target: 'http://127.0.0.1:8081', changeOrigin: true },
  '/api/rescue-cases': { target: 'http://127.0.0.1:8081', changeOrigin: true },
  '/api/notifications': { target: 'http://127.0.0.1:8084', changeOrigin: true },
};

export default defineConfig({
  plugins: [tailwindcss()],
  server: { port: 5173, strictPort: true, proxy },
  preview: { port: 5173, strictPort: true, proxy },
  build: {
    rolldownOptions: {
      input: {
        home: fileURLToPath(new URL('./index.html', import.meta.url)),
        adopt: fileURLToPath(new URL('./adopt/index.html', import.meta.url)),
        admin: fileURLToPath(new URL('./admin/index.html', import.meta.url)),
      },
    },
  },
});
