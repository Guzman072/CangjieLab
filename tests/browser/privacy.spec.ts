import { test, expect } from '@playwright/test'

test('自訂文字只產生可用漢字，帶有標記的標題當純文字顯示', async ({ page }) => {
  const e = {
    id: 'fixture-markup',
    at: 1700000000000,
    kind: 'session',
    payload: {
      lessonId: 'one',
      title: '<b>虛構標題</b>',
      mode: 'practice',
      answers: [{ item: { id: 'root:a', glyph: '日', codes: ['a'] }, input: 'a', correct: true }],
      elapsedMs: 1000,
    },
  }
  await page.goto('/#/settings')
  const send = async (events: unknown[]) => {
    await page.locator('input[type=file]').setInputFiles({
      name: 'fixture.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ format: 'cangjielab', version: 1, events })),
    })
  }
  await send([e])
  await expect(page.getByRole('status')).toContainText('匯入完成')
  const conflicting = { ...e, payload: { ...e.payload, title: '另一筆同識別碼' } }
  await send([{ ...e, id: 'should-rollback' }, conflicting])
  await expect(page.getByRole('status')).toContainText('本次匯入已取消')
  await page.goto('/#/stats')
  await expect(page.locator('.record-list li')).toHaveCount(1)
  await expect(page.locator('.record-list b')).toHaveText('<b>虛構標題</b>')
  await expect(page.locator('.record-list b b')).toHaveCount(0)
})
test('尚未完成的練習會立即收藏錯題，統計只計已完成的課程', async ({ page }) => {
  await page.goto('/#/practice/root-1-1')
  await page.getByRole('button', { name: /開始練習/ }).click()
  // Radicals submit on one key; whole characters need Space.
  const glyph = (await page.locator('.character-row .current').innerText()).trim()
  await page.keyboard.press('z')
  if (!'日月'.includes(glyph)) await page.keyboard.press('Space')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: '返回教材' }).click()
  await page.goto('/#/bookmarks')
  await expect(page.locator('.record-list li')).toHaveCount(1)
  await page.goto('/#/stats')
  await expect(page.locator('.stat-strip strong').first()).toHaveText('0')
})
