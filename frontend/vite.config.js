import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

// Unified local entry point: the browser and API clients talk only to
// http://localhost:5173 and Vite forwards every /api request to the API Gateway
// (http://127.0.0.1:8080). The Gateway then routes by service name via Eureka.
const gatewayTarget = process.env.GATEWAY_URL || 'http://127.0.0.1:8080';
const proxy = {
  '/api': { target: gatewayTarget, changeOrigin: true },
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
        account: fileURLToPath(new URL('./account/index.html', import.meta.url)),
      },
    },
  },
});
