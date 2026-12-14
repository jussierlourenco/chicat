import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
  webServer: {
    command: 'npx --yes serve out -l 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
    timeout: 30_000,
  },
  projects: [
    {
      name: 'webkit-ipad',
      use: {
        ...devices['iPad (gen 7)'],
        browserName: 'webkit',
      },
    },
    {
      name: 'chromium-ipad',
      use: {
        ...devices['iPad (gen 7)'],
        browserName: 'chromium',
      },
    },
  ],
});
