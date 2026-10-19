import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/live',
  use: {
    baseURL: 'https://notre-dame-polo-designer.replit.app',
    headless: true,
    viewport: { width: 1440, height: 1000 },
  },
  reporter: [['list']],
});
