import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4184';
export default defineConfig({
  testDir: './tests',
  timeout: 60000,
  use: {
    baseURL,
    locale: 'sv-SE',
    serviceWorkers: 'block',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4184 --strictPort',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'desktop', use: { channel: process.env.PW_CHANNEL, viewport: { width: 1440, height: 900 } } },
    {
      name: 'phone',
      testMatch: '**/app.spec.ts',
      use: {
        channel: process.env.PW_CHANNEL,
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      },
    },
    {
      name: 'webkit',
      testMatch: '**/app.spec.ts',
      use: { browserName: 'webkit', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
});
