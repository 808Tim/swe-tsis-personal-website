// Playwright configuration: builds the site, serves dist/ on port 8181 and runs
// the suite in Chrome; the @cross tests also run in Firefox and WebKit (TC-17).
import { defineConfig, devices } from '@playwright/test';

const PORT = 8181;
// BASE_URL=https://<subdomain> npx playwright test   runs the suite against the live site (TC-18).
const LIVE = process.env.BASE_URL;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: LIVE || `http://localhost:${PORT}`,
    reducedMotion: 'reduce',
    colorScheme: 'light',
  },
  webServer: LIVE ? undefined : {
    command: 'node tools/build.mjs && node tools/serve.mjs',
    url: `http://localhost:${PORT}/kk/`,
    env: { PORT: String(PORT), GPA_FORCE_EXAMPLE: '1' },
    reuseExistingServer: false,
    timeout: 60_000,
  },
  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' }, grepInvert: /@screens|@iphone/ },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, grep: /@cross/ },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, grep: /@cross/ },
    // TC-26: Playwright's iPhone 17 profile (WebKit, touch, 402 x 874); emulation, not a real device.
    { name: 'iphone', use: { ...devices['iPhone 17'] }, grep: /@iphone/ },
    { name: 'screens', use: { ...devices['Desktop Chrome'], channel: 'chrome' }, grep: /@screens/ },
  ],
});
