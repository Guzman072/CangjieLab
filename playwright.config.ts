import {defineConfig} from '@playwright/test'
export default defineConfig({
  testDir:'tests/browser',fullyParallel:true,workers:2,timeout:45000,
  use:{baseURL:'http://127.0.0.1:4173',channel:process.env.CANGJIE_BROWSER_CHANNEL||undefined,
    viewport:{width:1366,height:650},deviceScaleFactor:1,locale:'zh-TW',timezoneId:'Asia/Taipei',
    trace:'retain-on-failure',screenshot:'only-on-failure'},
  webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI},
  reporter:'list'
})
