import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    // Unit tests only; Playwright drives tests/e2e via its own runner.
    include: ['tests/unit/**/*.test.js'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      exclude: [
        'node_modules/',
        'tests/',
        'vendor/',
        '*.config.js',
      ],
    },
    setupFiles: ['./tests/setup.js'],
  },
});
