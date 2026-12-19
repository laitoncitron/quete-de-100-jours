import { defineConfig } from '@playwright/test';

const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: '.',
  testMatch: 'import-preview.spec.mjs',
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } }
  ],
  reporter: isCI ? [['github'], ['html']] : 'list',
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  webServer: {
    command: 'node serve.mjs',
    url: 'http://127.0.0.1:48192/import-preview.html',
    reuseExistingServer: !isCI,
    timeout: 30_000
  }
});
