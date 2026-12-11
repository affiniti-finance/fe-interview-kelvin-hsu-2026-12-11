import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts so tests don't load the React Router plugin.
export default defineConfig({
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
  },
});
