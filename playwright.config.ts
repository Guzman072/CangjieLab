import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  workers: 2,
  timeout: 45000,
  use: {
    baseURL: 'http://127.0.0.1:4180',
    channel: process.env.CANGJIE_BROWSER_CHANNEL || undefined,
    viewport: { width: 1366, height: 650 },
    deviceScaleFactor: 1,
    locale: 'zh-TW',
    timezoneId: 'Asia/Taipei',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command:
      'npm run worker -- --local --ip 127.0.0.1 --port 4180 --inspector-port 9234 --persist-to .wrangler/e2e',
    url: 'http://127.0.0.1:4180',
    reuseExistingServer: false,
    env: { WRANGLER_SEND_METRICS: 'false' },
  },
  reporter: 'list',
})
