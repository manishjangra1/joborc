/**
 * Playwright E2E Test Configuration — JobOrc Dashboard & Critical Journey Smoke
 * Strictly per /docs/09-testing/05-e2e-testing.md
 */

export const config = {
  testDir: './tests',
  timeout: 30000,
  retries: process.env.CI ? 1 : 0, // Bounded retry: <= 1 in CI per FQ-R03
  workers: process.env.CI ? 2 : undefined,
  use: {
    baseURL: process.env.BASE_URL || process.env.APP_BASE_URL,
    trace: 'on-first-retry',
    video: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
};

export default config;
