import { test, expect } from '@playwright/test'

test('本機 Worker 提供部署標頭並保護私人 API', async ({ request }) => {
  const homepage = await request.get('/')
  expect(homepage.status()).toBe(200)
  expect(homepage.headers()['content-security-policy']).toContain("script-src 'self'")
  expect(homepage.headers()['x-content-type-options']).toBe('nosniff')
  expect(homepage.headers()['content-security-policy']).toContain("frame-ancestors 'none'")
  const status = await request.get('/api/auth/status')
  expect(await status.json()).toMatchObject({ owner: false })
  for (const response of [
    await request.get('/api/private/sync'),
    await request.post('/api/private/key'),
  ]) {
    expect(response.status()).toBe(401)
    expect(response.headers()['cache-control']).toContain('no-store')
  }
  const notice = await request.get('/NOTICES.txt')
  expect(await notice.text()).toContain('SIL OPEN FONT LICENSE')
})
