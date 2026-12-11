import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

// Each backend runs on its own port. The browser only talks to the Vite dev
// server, and these rules forward /api calls to the right service.
const proxy = {
  '/api/pets': { target: 'http://127.0.0.1:8082', changeOrigin: true },
  '/api/species': { target: 'http://127.0.0.1:8082', changeOrigin: true },
  '/api/breeds': { target: 'http://127.0.0.1:8082', changeOrigin: true },
  '/api/adopters': { target: 'http://127.0.0.1:8083', changeOrigin: true },
  '/api/adoption-requests': { target: 'http://127.0.0.1:8083', changeOrigin: true },
  '/api/rescue-reports': { target: 'http://127.0.0.1:8081', changeOrigin: true },
};

export default defineConfig({
  plugins: [tailwindcss()],
  server: { proxy },
  preview: { proxy },
  build: {
    rolldownOptions: {
      input: {
        home: fileURLToPath(new URL('./index.html', import.meta.url)),
        adopt: fileURLToPath(new URL('./adopt/index.html', import.meta.url)),
      },
    },
  },
});
