import { test, expect, type Page } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
const first = '/#/practice/root-1-1'
async function begin(page: Page, url = first) {
  await page.goto(url)
  await expect(page.getByRole('button', { name: /開始練習|開始測驗/ })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.locator('.current')).toHaveCount(1)
}
// Every item, single-key radicals included, waits for Space before it is judged.
async function wrong(page: Page) {
  await page.keyboard.press('z')
  await page.keyboard.press('Space')
}
async function finishWrong(page: Page) {
  const more = page.getByRole('button', { name: /繼續/ })
  while (!(await more.isVisible())) await wrong(page)
}
test('連續按鍵、焦點、暫停、重整、錯題加強與下一課', async ({ page }) => {
  await begin(page)
  await wrong(page)
  await expect(page.locator('.practice-feedback')).toContainText('正確碼')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: '練習已暫停' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: '練習已暫停' })).toBeVisible()
  await page.keyboard.press('Enter')
  // Short lessons repeat their items; finish the round with wrong answers.
  await finishWrong(page)
  await expect(page.locator('.result-numbers')).toContainText('0%')
  await expect(page.getByRole('button', { name: /繼續/ })).toBeEnabled()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/root-1-2/)
  await expect(page.locator('.progress-line')).toContainText(/0 \/ \d+ 題/)
  await page.goto('/#/bookmarks')
  await expect(page.locator('.record-list')).toContainText('累計錯')
})
test('測驗隔離答案，修飾鍵、IME 與按住不重複計分', async ({ page }) => {
  await begin(page, '/#/exam/root-1-1')
  await page.keyboard.press('Control+a')
  await page.locator('.practice-area').dispatchEvent('keydown', { key: 'a', isComposing: true })
  await page.locator('.practice-area').dispatchEvent('keydown', { key: 'b', repeat: true })
  await expect(page.locator('.progress-line')).toContainText('0 /')
  await wrong(page)
  await expect(page.locator('.practice-feedback')).toHaveText(/答錯/)
  await expect(page.locator('.practice-feedback')).not.toContainText('正確碼')
  await page.keyboard.press('?')
  await expect(page.getByRole('button', { name: /提示/ })).toHaveCount(0)
  await page.keyboard.press('[')
  await expect(page.locator('.root-keyboard')).toBeVisible()
  await expect(page.locator('.suggested')).toHaveCount(0)
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: /暫停/ })).toBeFocused()
})
test('單鍵字根也要按空白鍵才送出', async ({ page }) => {
  await begin(page)
  const before = await page.locator('.character-row .current').innerText()
  await page.keyboard.press('z')
  await expect(page.locator('.progress-line')).toContainText('0 /')
  await expect(page.locator('.code-panel output')).toContainText('輸入碼 Z')
  // The cell shows the root of the typed key, not its letter.
  await page.keyboard.press('Backspace')
  await page.keyboard.press('a')
  await expect(page.locator('.code-cell').first()).toHaveText('日')
  await page.keyboard.press('Backspace')
  await page.keyboard.press('z')
  await expect(page.locator('.character-row .current')).toHaveText(before)
  await page.keyboard.press('Space')
  await expect(page.locator('.progress-line')).toContainText('1 /')
})
test('多碼可修正並以空白送出，接受字典異碼', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cangjielab-settings', '{"hints":"auto"}'))
  // 機 has no confirmed split, so it keeps the original text hint.
  await page.goto('/#/articles/custom')
  await page.getByRole('textbox', { name: /貼上要練習/ }).fill('機機')
  await page.getByRole('button', { name: '開始練習' }).click()
  await expect(page.getByRole('heading', { name: '準備開始' })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.locator('.glyph-figure')).toHaveCount(0)
  const code = (await page.locator('.code-hint b').innerText()).toLowerCase()
  await page.keyboard.press('z')
  await page.keyboard.press('Backspace')
  await page.keyboard.type(code)
  await expect(page.locator('.progress-line')).toContainText('0 /')
  await page.keyboard.press('Space')
  await expect(page.locator('.practice-feedback')).toContainText('答對')
})
for (const [width, height] of [
  [1920, 1080],
  [1600, 900],
  [1366, 650],
  [1280, 600],
]) {
  test('100% 練習區 ' + width + '×' + height, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await page.setViewportSize({ width, height })
    await begin(page)
    await page.keyboard.press('z')
    await expect(page.locator('.root-keyboard')).toBeVisible()
    const layout = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
      scale: visualViewport?.scale,
      keyBottom: document.querySelector('.root-keyboard')!.getBoundingClientRect().bottom,
    }))
    expect(layout.width).toBeLessThanOrEqual(width)
    expect(layout.height).toBeLessThanOrEqual(height + 1)
    expect(layout.keyBottom).toBeLessThanOrEqual(height)
    expect(layout.scale).toBe(1)
    expect(errors).toEqual([])
    await mkdir('artifacts/screenshots', { recursive: true })
    await page.screenshot({
      path: 'artifacts/screenshots/practice-' + width + 'x' + height + '.png',
    })
  })
}
test('主題持久保存、手機統計、備份往返與無效檔', async ({ page }) => {
  await begin(page)
  await finishWrong(page)
  await expect(page.getByRole('button', { name: /繼續/ })).toBeEnabled()
  await page.goto('/#/settings')
  for (const [label, value] of [
    ['深色', 'dark'],
    ['護眼', 'paper'],
    ['淺色', 'light'],
  ]) {
    await page.getByLabel(label, { exact: true }).check()
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', value)
    await page.screenshot({ path: 'artifacts/screenshots/theme-' + value + '.png' })
  }
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: '下載學習備份' }).click()
  const path = await (await download).path()
  await page.locator('input[type=file]').setInputFiles(path!)
  await expect(page.getByRole('status')).toContainText('匯入完成')
  await page.locator('input[type=file]').setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  })
  await expect(page.getByRole('status')).toContainText('格式不符')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/stats')
  await expect(page.locator('.record-list li')).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await page.screenshot({ path: 'artifacts/screenshots/mobile-stats.png' })
})
test('離線重開公開課程，保留草稿與學習紀錄', async ({ page, context }) => {
  await begin(page)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller)
      await new Promise<void>((resolve) =>
        navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), {
          once: true,
        }),
      )
  })
  await wrong(page)
  await page.keyboard.press('Escape')
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: '練習已暫停' })).toBeVisible()
  await page.keyboard.press('Enter')
  await finishWrong(page)
  await expect(page.getByRole('button', { name: /繼續/ })).toBeEnabled()
  await context.setOffline(false)
  await page.goto('/#/stats')
  await expect(page.locator('.record-list li')).toHaveCount(1)
})
test('練習按錯鍵立即說明並標出錯鍵，測驗不顯示', async ({ page }) => {
  await begin(page)
  await page.keyboard.press('z')
  await expect(page.locator('.code-hint')).toHaveAttribute('data-state', 'mismatch')
  await expect(page.locator('.code-hint')).toContainText('第 1 碼按了 Z')
  await expect(page.locator('.code-hint')).toContainText('按 Backspace 修正')
  await expect(page.locator('.code-cell[data-phase="wrong"]')).toHaveCount(1)
  await expect(page.locator('.root-keyboard .missed')).toHaveAttribute('aria-label', /^z /)
  await page.keyboard.press('Backspace')
  await expect(page.locator('.root-keyboard .missed')).toHaveCount(0)
  await begin(page, '/#/exam/root-1-1')
  await page.keyboard.press('[')
  await page.keyboard.press('z')
  await expect(page.locator('.code-hint')).toHaveText('')
  await expect(page.locator('.root-keyboard .missed')).toHaveCount(0)
})
test('系統中文輸入法組字時提示切換英數', async ({ page }) => {
  await begin(page)
  await page.locator('.practice-area').dispatchEvent('keydown', { key: 'a', isComposing: true })
  await expect(page.locator('.input-warning')).toContainText('英數模式')
  await page.keyboard.press('a')
  await expect(page.locator('.input-warning')).toHaveCount(0)
})
