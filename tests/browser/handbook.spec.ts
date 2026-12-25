import { test, expect } from '@playwright/test'

test('1280×600 的易混淆字形測驗，鍵盤只顯示字母', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 })
  await page.goto('/#/exam/aux-diff-exam')
  await page.getByRole('button', { name: /開始測驗/ }).click()
  await page.keyboard.press('[')
  await expect(page.locator('.root-keyboard')).toBeVisible()
  await expect(page.locator('.root-keyboard')).not.toContainText('日')
  await page.keyboard.press('z')
  await expect(page.locator('.progress-line')).toContainText(/^0 \/ \d+/)
  await page.keyboard.press('Space')
  await expect(page.locator('.progress-line')).toContainText(/^1 \/ \d+/)
  await expect(page.locator('.practice-feedback')).not.toContainText('正確碼')
  // Windows 字型排版比 Ubuntu 高約 3px（實測 603），容許少量跨平台差異
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(610)
  await page.screenshot({ path: 'artifacts/screenshots/handbook-exam-1280x600.png' })
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: '已答題目' })).toBeVisible()
  await expect(page.locator('.answer-history')).toContainText('答錯')
  await expect(page.locator('.answer-history')).not.toContainText('正確碼')
})
