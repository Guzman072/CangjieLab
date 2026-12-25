import { test, expect, type Page } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

// Article practice runs on a fixed order, so it gives deterministic coloured-hint checks.
async function article(page: Page, text: string) {
  // Hints are off by default; these checks cover the automatic hint ladder.
  await page.addInitScript(() => localStorage.setItem('cangjielab-settings', '{"hints":"auto"}'))
  await page.goto('/#/articles/custom')
  await page.getByRole('textbox', { name: /貼上要練習/ }).fill(text)
  await page.getByRole('button', { name: '開始文章練習' }).click()
  await expect(page.getByRole('heading', { name: '準備開始' })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.locator('.character-row [aria-current]')).toHaveText(text[0])
}
const part = (page: Page, n: number) =>
  page.locator('.code-panel .glyph-figure [data-part="' + n + '"]')
const cell = (page: Page, n: number) => page.locator('.code-cell.part-' + n)
const colour = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => getComputedStyle(el).color)

test('昌 AA：同色對應、第二碼切換、退格、錯誤前綴、異碼與缺資料降級', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await article(page, '昌明困機林')
  const figure = page.locator('.code-panel .glyph-figure')
  await expect(figure).toBeVisible()
  await expect(page.locator('.code-cell')).toHaveText([/①\s*日\s*A/, /②\s*日\s*A/])
  // The upper and lower 日 have their own colours, matched by ① and ② below.
  const first = await colour(page, '.code-panel .glyph-figure [data-part="1"]')
  const second = await colour(page, '.code-panel .glyph-figure [data-part="2"]')
  expect(first).not.toBe(second)
  expect(await colour(page, '.code-cell.part-1')).toBe(first)
  expect(await colour(page, '.code-cell.part-2')).toBe(second)
  await expect(part(page, 1)).toHaveAttribute('data-phase', 'active')
  await expect(part(page, 2)).toHaveAttribute('data-phase', 'waiting')
  await expect(page.locator('.root-keyboard .suggested')).toHaveAttribute('aria-label', /^a /)

  await page.keyboard.press('a')
  await expect(part(page, 1)).toHaveAttribute('data-phase', 'done')
  await expect(part(page, 2)).toHaveAttribute('data-phase', 'active')
  await expect(cell(page, 2)).toHaveAttribute('data-phase', 'active')
  await expect(page.locator('.code-panel output')).toContainText('目前第 2 碼')
  await page.screenshot({ path: 'artifacts/screenshots/decomposition-chang-second.png' })
  await page.keyboard.press('Backspace')
  await expect(part(page, 1)).toHaveAttribute('data-phase', 'active')
  await expect(part(page, 2)).toHaveAttribute('data-phase', 'waiting')

  // A wrong prefix highlights no part and no keyboard key.
  await page.keyboard.press('z')
  await expect(page.locator('.code-hint')).toHaveAttribute('data-state', 'mismatch')
  await expect(figure.locator('[data-phase="active"]')).toHaveCount(0)
  await expect(page.locator('.code-cell[data-phase="active"]')).toHaveCount(0)
  await expect(page.locator('.root-keyboard .suggested')).toHaveCount(0)
  await page.keyboard.press('Backspace')
  await page.keyboard.type('aa')
  await expect(page.locator('.code-hint')).toHaveAttribute('data-state', 'complete')
  await expect(page.locator('.progress-line')).toContainText('0 / 5')
  await page.keyboard.press('Space')
  await expect(page.locator('.practice-feedback')).toContainText('上一題')
  await expect(page.locator('.practice-feedback')).toContainText('昌　✓ 答對')

  await expect(page.locator('.character-row [aria-current]')).toHaveText('明')
  await expect(page.locator('.code-cell')).toHaveText([/①\s*日\s*A/, /②\s*月\s*B/])
  await page.keyboard.type('ab ')

  // 困 also accepts XWD: that prefix is reported as another accepted code, not as part ②.
  await expect(page.locator('.character-row [aria-current]')).toHaveText('困')
  await page.keyboard.press('x')
  await expect(page.locator('.code-hint')).toHaveAttribute('data-state', 'variant')
  await expect(figure.locator('[data-phase="active"]')).toHaveCount(0)
  await page.keyboard.press('Backspace')
  await page.keyboard.type('wd ')

  // 機 has no confirmed split: plain glyph row, no colour, original text hint.
  await expect(page.locator('.character-row [aria-current]')).toHaveText('機')
  await expect(page.locator('.glyph-figure')).toHaveCount(0)
  await expect(page.locator('.code-hint b')).toHaveText('DVII')
  await page.keyboard.type('zz ')
  await expect(page.locator('.practice-feedback')).toContainText('× 答錯')
  await expect(page.locator('.practice-feedback b')).toHaveText('DVII')
  // The next question's hint is shown separately from the previous answer.
  await expect(page.locator('.character-row [aria-current]')).toHaveText('林')
  await expect(page.locator('.code-cell')).toHaveText([/①\s*木\s*D/, /②\s*木\s*D/])

  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: '練習已暫停' })).toBeVisible()
  await page.keyboard.press('Enter')
  await page.keyboard.type('dd ')
  await expect(page.getByText('已儲存本次紀錄。')).toBeVisible()
  const numbers = page.locator('.result-numbers')
  await expect(numbers.locator('strong')).toHaveText('80%')
  await expect(numbers).toContainText('作答速度')
  await expect(numbers.getByLabel('1 星')).toBeVisible()
  await expect(page.getByRole('heading', { name: '錯題（1）' })).toBeVisible()
  await expect(page.locator('.answer-history')).toContainText('機')
  await expect(page.getByRole('heading', { name: '下一步' })).toBeVisible()
  await expect(page.getByRole('button', { name: /繼續/ })).toBeInViewport()
  await mkdir('artifacts/screenshots', { recursive: true })
  await page.screenshot({ path: 'artifacts/screenshots/results-1366x650.png' })
  await page.getByRole('button', { name: '再練一次' }).click()
  await expect(page.getByRole('heading', { name: '準備開始' })).toBeVisible()
  expect(errors).toEqual([])
})

test('考試隱藏拆字、字根與答案', async ({ page }) => {
  await page.goto('/#/exam/divide-above')
  await expect(page.getByRole('button', { name: /開始測驗/ })).toBeVisible()
  await page.keyboard.press('Enter')
  await page.keyboard.press('[')
  await expect(page.locator('.root-keyboard')).toBeVisible()
  await expect(page.locator('.root-keyboard')).not.toContainText('日')
  let sawChang = false
  for (let n = 0; n < 6; n++) {
    const glyph = (await page.locator('.character-row [aria-current]').innerText()).trim()
    if (glyph === '昌') {
      sawChang = true
      await page.keyboard.press('?')
      await page.keyboard.press('a')
      await expect(page.locator('.root-keyboard .suggested')).toHaveCount(0)
    }
    await expect(page.locator('.glyph-figure')).toHaveCount(0)
    await expect(page.locator('.code-cells:not(.plain)')).toHaveCount(0)
    await expect(page.locator('.code-hint')).toHaveText('')
    await page.keyboard.type('zz ')
    if (n < 5) await expect(page.locator('.practice-feedback')).not.toContainText('正確碼')
  }
  expect(sawChang).toBe(true)
  await expect(page.locator('.result-numbers strong')).toHaveText('0%')
})

test('練習沿用熟練度規則預設提示，並可用 ? 手動切換彩色拆字', async ({ page }) => {
  // Stage three keeps the existing mastery rule: no automatic hint for a fresh learner,
  // but ? still turns the coloured decomposition on.
  await page.goto('/#/practice/divide-above')
  await expect(page.getByRole('button', { name: /開始練習/ })).toBeVisible()
  await page.keyboard.press('Enter')
  for (let n = 0; n < 40; n++) {
    const glyph = (await page.locator('.character-row [aria-current]').innerText()).trim()
    if (glyph === '昌') break
    await page.keyboard.type('zz ')
  }
  await expect(page.locator('.character-row [aria-current]')).toHaveText('昌')
  await expect(page.locator('.glyph-figure')).toHaveCount(0)
  await expect(page.locator('.hint-level [data-on]')).toHaveCount(1)
  // ? climbs one rung at a time: code length, then the coloured parts without their keys.
  await page.keyboard.press('?')
  await expect(page.locator('.glyph-figure')).toHaveCount(0)
  await expect(page.locator('.code-cells.plain .code-cell')).toHaveCount(2)
  await page.keyboard.press('?')
  await expect(page.locator('.code-panel .glyph-figure')).toBeVisible()
  await expect(page.locator('.code-cell')).toHaveText([/①\s*日\s*？/, /②\s*日\s*？/])
  await expect(page.getByRole('button', { name: /提示/ })).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('?')
  await expect(page.locator('.root-keyboard .suggested')).toHaveCount(0)
  await expect(page.locator('.code-cell')).toHaveText([/①\s*日\s*A/, /②\s*日\s*？/])
  await page.keyboard.press('?')
  await expect(page.locator('.code-cell')).toHaveText([/①\s*日\s*A/, /②\s*日\s*A/])
  await page.keyboard.press('?')
  await expect(page.locator('.glyph-figure')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /提示/ })).toHaveAttribute('aria-pressed', 'false')
})

for (const [width, height] of [
  [1920, 1080],
  [1600, 900],
  [1366, 650],
  [1280, 600],
]) {
  test('100% 彩色拆字練習 ' + width + '×' + height, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await page.setViewportSize({ width, height })
    await article(page, '明昌語臼')
    await page.keyboard.type('ab ')
    await page.keyboard.press('a')
    for (const selector of [
      '.character-row',
      '.code-panel .glyph-figure',
      '.code-cells',
      '.practice-feedback',
      '.root-keyboard',
    ])
      await expect(page.locator(selector), selector).toBeInViewport({ ratio: 1 })
    const layout = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
      scale: visualViewport?.scale,
    }))
    expect(layout.width).toBeLessThanOrEqual(width)
    expect(layout.height).toBeLessThanOrEqual(height + 1)
    expect(layout.scale).toBe(1)
    await mkdir('artifacts/screenshots', { recursive: true })
    await page.screenshot({
      path: 'artifacts/screenshots/practice-decomposition-' + width + 'x' + height + '.png',
    })
    if (width === 1366)
      for (const theme of ['dark', 'paper']) {
        await page.evaluate((value) => {
          document.documentElement.dataset.theme = value
        }, theme)
        const [one, two] = await Promise.all([
          colour(page, '.code-panel .glyph-figure [data-part="1"]'),
          colour(page, '.code-panel .glyph-figure [data-part="2"]'),
        ])
        expect(one, theme).not.toBe(two)
        expect(await colour(page, '.code-cell.part-2'), theme).toBe(two)
        await page.screenshot({
          path: 'artifacts/screenshots/practice-decomposition-' + theme + '.png',
        })
      }
    expect(errors).toEqual([])
  })
}

test('漢字分割課的例字全部著色，移上才顯示字根與字母', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  for (const id of ['divide-left', 'divide-divided-lr', 'divide-symmetry', 'divide-inside']) {
    await page.goto('/#/lesson/' + id)
    const examples = page.locator('.lesson-examples li')
    await expect(examples.first()).toBeVisible()
    await expect(page.locator('.lesson-examples .glyph-figure')).toHaveCount(await examples.count())
    await expect(page.locator('.lesson-examples .sample-glyph')).toHaveCount(0)
  }
  // 圖 types W R Y W; the enclosed 口 is left out and stays neutral.
  const tu = page.locator('.lesson-examples li').last()
  await expect(tu.locator('.part-tip')).toBeHidden()
  await tu.hover()
  await expect(tu.locator('.part-tip-roots')).toHaveText('田口卜田')
  await expect(tu.locator('.part-tip-keys')).toHaveText('WRYW')
  await expect(tu.locator('.part-omit path')).toHaveCount(1)
  await page.screenshot({ path: 'artifacts/screenshots/lesson-decomposition.png' })
  await page.mouse.move(0, 0)
  await tu.focus()
  await expect(tu.locator('.part-tip')).toBeVisible()
  expect(errors).toEqual([])
})

test('常用字練習顯示組成的彩色拆字，省略部分為灰色', async ({ page }) => {
  await article(page, '的謝')
  await expect(page.locator('.code-cell')).toHaveText([/丿\s*H/, /日\s*A/, /勹\s*P/, /丶\s*I/])
  await page.keyboard.type('hapi ')
  await expect(page.locator('.character-row [aria-current]')).toHaveText('謝')
  await expect(page.locator('.code-cell')).toHaveCount(5)
  await expect(page.locator('.code-panel .part-omit')).toHaveCount(4)
  await page.keyboard.type('yrh')
  await expect(part(page, 4)).toHaveAttribute('data-phase', 'active')
  const omitted = await colour(page, '.code-panel .part-omit')
  for (const n of [1, 2, 3, 4, 5])
    expect(await colour(page, '.code-panel .glyph-figure [data-part="' + n + '"]')).not.toBe(
      omitted,
    )
  await page.screenshot({ path: 'artifacts/screenshots/practice-decomposition-composed.png' })
})
