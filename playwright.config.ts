import { defineConfig, devices } from '@playwright/test';

const inCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: inCI,
  reporter: inCI ? 'github' : 'list',
  // Most tests change or block requests, which a service worker would answer itself.
  use: { baseURL: 'http://localhost:4173', serviceWorkers: 'block' },
  projects: [
    {
      name: 'phone',
      use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 740 }, hasTouch: true },
    },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
  // Tests run against the real build, not the development server.
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
  },
});
