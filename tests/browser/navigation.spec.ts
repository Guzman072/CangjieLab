import { expect, test } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

test('首頁依序開啟四階段與鍵盤操作課程', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  // The first screen holds the next lesson with its characters and the table of contents.
  await expect(page.getByRole('heading', { name: /第 1 課/, level: 1 })).toBeVisible()
  await expect(page.locator('.char-sheet li').first()).toHaveText('日A')
  await expect(page.getByRole('link', { name: '上第 1 課' })).toBeInViewport()
  await expect(page.locator('.stage-row')).toHaveCount(4)
  for (const row of await page.locator('.stage-row').all()) await expect(row).toBeInViewport()
  await expect(page.locator('.stage-row').first()).toContainText('第 1–31 課')
  await expect(page.locator('.specimen, .stage-card, .continue-panel')).toHaveCount(0)
  await mkdir('artifacts/screenshots', { recursive: true })
  await page.screenshot({ path: 'artifacts/screenshots/home.png', fullPage: true })
  await page.getByRole('link', { name: '自訂文章' }).click()
  await expect(page.getByRole('textbox', { name: /貼上要練習/ })).toBeVisible()
  await page.getByRole('link', { name: '倉頡研習室', exact: true }).click()
  for (const index of [0, 1, 3]) {
    await page.locator('.stage-row').nth(index).getByRole('link').click()
    await expect(page.locator('.lesson-line').first()).toBeVisible()
    if (index === 3) {
      // Intermediate lessons are grouped per hundred characters; only the current group is open.
      await expect(page.locator('details.lesson-section-group')).toHaveCount(18)
      await expect(page.locator('details.lesson-section-group[open]')).toHaveCount(1)
      await page.locator('details.lesson-section-group').nth(1).locator('summary').click()
      await expect(
        page.locator('details.lesson-section-group').nth(1).locator('.lesson-line').first(),
      ).toBeVisible()
      await page.screenshot({ path: 'artifacts/screenshots/courses-sections.png' })
    }
    await page.getByRole('link', { name: '倉頡研習室', exact: true }).click()
  }
  await page.locator('.stage-row').nth(2).getByRole('link').click()
  await expect(page).toHaveURL(/#\/courses\/3$/)
  await expect(page.getByRole('heading', { name: /漢字分割/, level: 2 })).toBeVisible()
  await page.locator('.lesson-line').first().click()
  // The lesson opens with the keyboard map and examples; reviewed glyphs are drawn in colour.
  await expect(page.locator('.keymap .keycap')).toHaveCount(26)
  await expect(page.locator('.lesson-examples li')).toHaveCount(7)
  await expect(page.locator('.lesson-examples .glyph-figure')).toHaveCount(3)
  // Roots and letters of a coloured example stay hidden until it is hovered.
  const coloured = page.locator('.lesson-examples .has-figure').first()
  await expect(coloured.locator('kbd')).toHaveCount(0)
  await expect(coloured.locator('.part-tip')).toBeHidden()
  await coloured.hover()
  await expect(coloured.locator('.part-tip')).toBeVisible()
  await expect(coloured.locator('.part-tip-keys')).toHaveText(/^[A-Y]+$/)
  await expect(page.locator('.figure-source')).toContainText('倉頡取碼規則及方法')
  const illustration = page.locator('.split-diagram img')
  await expect(illustration).toBeVisible()
  await expect
    .poll(() => illustration.evaluate((image) => (image as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0)
  await page.screenshot({ path: 'artifacts/screenshots/lesson-division.png', fullPage: true })
  await expect(page.getByRole('link', { name: '開始練習' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: '準備開始' })).toBeVisible()
  expect(errors).toEqual([])
})

test('文章分類、混合字元與自訂文章中斷後復原', async ({ page }) => {
  await page.goto('/#/article/article-market')
  await expect(page.getByRole('heading', { name: '早市買菜' })).toBeVisible()
  await expect(page.getByRole('heading', { name: '準備開始' })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.locator('.character-row [aria-current]')).toHaveText('清')
  await page.goto('/#/articles')
  for (const category of ['台灣日常生活', '科技', '歷史', '職場', '現代白話文']) {
    await page.getByRole('button', { name: category, exact: true }).click()
    await expect(page.locator('.article-index button')).toHaveCount(2)
    await page.locator('.article-index button').last().click()
    await expect(page.locator('.reading-category')).toHaveText(category)
  }
  await page.getByRole('button', { name: '自訂文章', exact: true }).click()
  const draft = page.getByRole('textbox', { name: /貼上要練習/ })
  await draft.fill('Hi，123！')
  await expect(page.getByRole('button', { name: '開始練習' })).toBeDisabled()
  await draft.fill('明 A1，好。')
  await expect(page.getByText('可練習 2 字，略過 5 個標點、外文或查不到的字。')).toBeVisible()
  await page.getByRole('button', { name: '開始練習' }).click()
  await expect(page.getByRole('heading', { name: '準備開始' })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.locator('.character-row [aria-current]')).toHaveText('明')
  await page.keyboard.type('ab ')
  await expect(page.locator('.character-row [aria-current]')).toHaveText('好')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: '練習已暫停' })).toBeVisible()
  // The answer is written to IndexedDB after the screen updates; a reload before the
  // transaction commits would abort it, so wait for the stored answer like a real pause would.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<number>((resolve, reject) => {
            const req = indexedDB.open('cangjielab-public')
            req.onerror = () => reject(req.error)
            req.onsuccess = () => {
              const count = req.result.transaction('responses').objectStore('responses').count()
              count.onsuccess = () => {
                req.result.close()
                resolve(count.result)
              }
            }
          }),
      ),
    )
    .toBe(1)
  await page.reload()
  await expect(page.getByRole('heading', { name: '練習已暫停' })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.locator('.character-row [aria-current]')).toHaveText('好')
  await page.keyboard.type('vnd ')
  await expect(page.getByText('已儲存本次紀錄。')).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/articles$/)
  expect(await page.evaluate(() => sessionStorage.getItem('cangjielab-tab-exercise'))).toBeNull()
})

test('查漢字、反查及重新開啟後取消手動收藏', async ({ page }) => {
  await page.goto('/#/dictionary')
  const field = page.getByRole('searchbox')
  await field.fill('明')
  await expect(page.locator('.dictionary-row').first()).toContainText('AB')
  await page.getByRole('button', { name: '收藏', exact: true }).click()
  await expect(page.getByRole('button', { name: '取消收藏' })).toBeVisible()
  await page
    .getByRole('navigation', { name: '主要導覽' })
    .getByRole('link', { name: '錯題與收藏' })
    .click()
  await page.getByRole('button', { name: '手動收藏', exact: true }).click()
  await page.getByRole('button', { name: '練習這 1 題' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: '收藏複習' })).toBeVisible()
  await expect(page.getByRole('heading', { name: '準備開始' })).toBeVisible()
  await page.keyboard.press('Enter')
  await page.keyboard.type('ab ')
  await expect(page.getByText('已儲存本次紀錄。')).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/bookmarks$/)
  await page
    .getByRole('navigation', { name: '主要導覽' })
    .getByRole('link', { name: '查字碼' })
    .click()
  await field.fill('ab')
  const result = page
    .locator('.dictionary-row')
    .filter({ has: page.getByRole('heading', { name: '明', exact: true }) })
  await expect(result).toContainText('日 月')
  await result.getByRole('button', { name: '取消收藏' }).click()
  await expect(result.getByRole('button', { name: '收藏', exact: true })).toBeVisible()
  await field.fill('0000')
  await expect(page.getByRole('status')).toHaveText('找到 0 個字')
})

test('手機展開導覽後可以查看課程且頁面沒有超寬', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await page.goto('/')
  await page.getByRole('button', { name: '開啟選單' }).click()
  await page
    .getByRole('navigation', { name: '主要導覽' })
    .getByRole('link', { name: '課程目錄' })
    .click()
  await expect(page.getByRole('heading', { name: '課程目錄' })).toBeVisible()
  await expect(page.getByRole('button', { name: '開啟選單' })).toHaveAttribute(
    'aria-expanded',
    'false',
  )
  for (const width of [320, 375, 581, 821, 1024, 1366, 1920]) {
    await page.setViewportSize({ width, height: 700 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      '寬度 ' + width,
    ).toBe(true)
  }
})

test('停用本機中文字型後仍能以自託管補字呈現罕用字形', async ({ page }) => {
  await page.goto('/#/lesson/aux-h-1')
  await page.evaluate(() => {
    const webfonts = '"Noto Sans TC Variable", "CangjieLab TC Supplement"'
    document.documentElement.style.setProperty('--serif', webfonts)
    document.documentElement.style.setProperty('--sans', webfonts)
  })
  const devtools = await page.context().newCDPSession(page)
  await devtools.send('DOM.enable')
  await devtools.send('CSS.enable')
  for (const [route, glyph] of [
    ['lesson/aux-h-1', '⺮'],
    ['lesson/aux-p-3', '⺗'],
    ['dictionary', '甽'],
  ]) {
    await page.evaluate((path) => {
      location.hash = path
    }, '/' + route)
    if (route === 'dictionary') await page.getByRole('searchbox').fill(glyph)
    const sample = page
      .locator(route === 'dictionary' ? '.dictionary-row h2' : '.sample-glyph')
      .filter({ hasText: glyph })
      .first()
    await expect(sample).toBeVisible()
    await sample.evaluate((element) => {
      element.setAttribute('data-font-sample', 'true')
    })
    await page.evaluate(async (target) => {
      await document.fonts.load('32px "CangjieLab TC Supplement"', target)
      await document.fonts.ready
    }, glyph)
    const { root } = await devtools.send('DOM.getDocument')
    const { nodeId } = await devtools.send('DOM.querySelector', {
      nodeId: root.nodeId,
      selector: '[data-font-sample]',
    })
    const { fonts } = await devtools.send('CSS.getPlatformFontsForNode', { nodeId })
    expect(
      fonts.some(
        (font) =>
          font.isCustomFont &&
          font.familyName === 'CangjieLab TC Supplement' &&
          font.glyphCount > 0,
      ),
      glyph,
    ).toBeTruthy()
  }
  await devtools.detach()
})

test('文章可改用中文輸入法逐字送出，組字中不判定並保存草稿', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/#/articles')
  await page.getByRole('button', { name: '自訂文章', exact: true }).click()
  await page.getByRole('textbox', { name: /貼上要練習/ }).fill('明天，好人。')
  await page.getByRole('button', { name: '開始練習' }).click()
  await page.getByRole('button', { name: '中文輸入法' }).click()
  await expect(page.getByRole('button', { name: '中文輸入法' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByText('用電腦裡的中文輸入法打字')).toBeVisible()
  await page.keyboard.press('Enter')
  const field = page.getByRole('textbox', { name: '以中文輸入法輸入目前的字' })
  await expect(field).toBeFocused()
  await expect(page.locator('.root-keyboard')).toHaveCount(0)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.imeSetComposition', { text: '日月', selectionStart: 2, selectionEnd: 2 })
  await expect(page.locator('.progress-line')).toContainText('0 /')
  await cdp.send('Input.insertText', { text: '明天' })
  await expect(page.locator('.character-row [aria-current]')).toHaveText('好')
  await expect(page.locator('.character-row .right')).toHaveCount(2)
  await expect(field).toHaveValue('')
  await page.keyboard.insertText('，a')
  await expect(page.getByText('偵測到英文字母，請切換為中文輸入法。')).toBeVisible()
  await expect(page.locator('.progress-line')).toContainText('2 /')
  await page.screenshot({ path: 'artifacts/screenshots/article-ime-1366x650.png' })
  await field.press('Escape')
  await expect(page.getByRole('heading', { name: '練習已暫停' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: '練習已暫停' })).toBeVisible()
  await expect(page.locator('.answer-history li')).toHaveCount(2)
  await page.keyboard.press('Enter')
  await expect(field).toBeFocused()
  await page.keyboard.insertText('好入')
  await expect(page.getByText('已儲存本次紀錄。')).toBeVisible()
  await expect(page.locator('.result-numbers strong')).toHaveText('75%')
  await expect(page.locator('.answer-history')).toContainText('輸入 入')
  await page.goto('/#/settings')
  await expect(page.getByRole('radio', { name: '中文輸入法' })).toBeChecked()
  await page.getByRole('radio', { name: '字母取碼' }).check()
  await page.goto('/#/article/article-market')
  await expect(page.getByRole('button', { name: '字母取碼' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(errors).toEqual([])
})
