// Development-only regression tests. Run from this folder:  npm install  then  npm test
// The site is served from the folder above by serve.js, a plain static server.
const { defineConfig, devices } = require('@playwright/test');
const path = require('path');

const PORT = 5174;
module.exports = defineConfig({
  testDir: './specs',
  timeout: 45_000,
  fullyParallel: true,
  workers: 4,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}/`,
    // use the Chrome already installed on the machine; set PW_CHANNEL=msedge for Edge,
    // or PW_CHANNEL=chromium after "npx playwright install chromium"
    channel: process.env.PW_CHANNEL || 'chrome',
    serviceWorkers: 'block',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1366, height: 860 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: process.env.PW_CHANNEL || 'chrome' }, grep: /@phone/ },
  ],
  webServer: {
    command: `node serve.js ${PORT}`,
    url: `http://localhost:${PORT}/index.html`,
    reuseExistingServer: true,
  },
});
