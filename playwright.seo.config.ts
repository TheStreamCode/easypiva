import { defineConfig, devices } from '@playwright/test';

// SEO and production-output checks run against the built dist/ served by a
// Vercel-like static server (cleanUrls, trailingSlash: false, 404.html).
// Run `npm run build` before `npm run test:e2e:seo`; `npm run ci` does both.
export default defineConfig({
  testDir: './tests/seo',
  fullyParallel: true,
  use: {
    baseURL: 'http://127.0.0.1:4174',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'node scripts/serve-static.mjs --port 4174',
    url: 'http://127.0.0.1:4174',
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
