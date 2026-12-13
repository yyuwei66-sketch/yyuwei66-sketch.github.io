import { defineConfig } from 'vite';

// Relative base works for both https://<user>.github.io/ and https://<user>.github.io/<repo>/
export default defineConfig({
  base: './',
  server: { port: 5173, strictPort: true },
});