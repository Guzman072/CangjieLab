import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('公開頁面與訪客登入入口的自動無障礙檢查', async ({ page }) => {
  test.setTimeout(120000)
  await page.route('**/api/auth/status', (route) =>
    route.fulfill({ json: { configured: false, owner: false, syncReady: false } }),
  )
  for (const route of [
    '',
    'courses/1',
    'lesson/root-1-1',
    'practice/root-1-1',
    'articles',
    'dictionary',
    'bookmarks',
    'stats',
    'settings',
    'owner',
  ]) {
    await page.goto('/#/' + route)
    await expect(page.locator('h1')).toBeVisible()
    if (route.startsWith('practice')) {
      await expect(page.getByRole('button', { name: /開始練習/ })).toBeVisible()
      await page.keyboard.press('Enter')
      await expect(page.locator('.root-keyboard')).toBeVisible()
    }
    await page.evaluate(() => document.fonts.ready)
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    const violations = result.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => n.target),
    }))
    expect.soft(violations, route).toEqual([])
  }
})
