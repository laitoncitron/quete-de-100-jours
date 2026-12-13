import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: 'import-preview.spec.mjs',
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } }
  ],
  use: { trace: 'retain-on-failure' },
  webServer: {
    command: 'node serve.mjs',
    url: 'http://127.0.0.1:48192',
    reuseExistingServer: false
  }
});
