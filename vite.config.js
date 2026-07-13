import { defineConfig } from 'vite';

// The app is a set of static files (no bundling step). Vite just serves them
// during development and for the Playwright e2e suite, which expects port 3000.
export default defineConfig({
  server: {
    port: 3000,
    strictPort: true,
  },
  preview: {
    port: 3000,
    strictPort: true,
  },
});
