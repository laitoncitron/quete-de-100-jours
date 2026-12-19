import { defineConfig } from '@playwright/test';

const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: '.',
  testMatch: 'import-preview.spec.mjs',
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } }
  ],
  use: { trace: 'retain-on-failure' },
  ...(isCI ? {} : {
    webServer: {
      command: 'node serve.mjs',
      url: 'http://127.0.0.1:48192',
      reuseExistingServer: false,
      timeout: 30_000
    }
  })
});