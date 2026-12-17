import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Run tests as a browser in India would, so timezone handling is exercised
// against sites in other zones (Dubai, San Francisco, ...).
process.env.TZ = 'Asia/Kolkata';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    restoreMocks: true,
    testTimeout: 20_000,
  },
});
