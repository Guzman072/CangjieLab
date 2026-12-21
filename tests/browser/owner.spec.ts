import { expect, test } from '@playwright/test'
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'

test.use({ serviceWorkers: 'block', trace: 'off', screenshot: 'off' })

test('私人專區在瀏覽器本機審查與加密保存，完成同意後同步、離線刪除與還原連線', async ({
  page,
  context,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  let owner = true
  const key = randomBytes(32).toString('base64url')
  const writes: { kind: string; payload: { deleted: boolean; entries: { text: string }[] } }[] = []
  const fromDevice = {
    id: crypto.randomUUID(),
    at: Date.now(),
    kind: 'session',
    payload: {
      lessonId: 'article-test',
      title: '虛構遠端學習紀錄',
      mode: 'article',
      elapsedMs: 1000,
      answers: [{ item: { id: 'char:水', glyph: '水', codes: ['e'] }, input: 'a', correct: false }],
    },
  }
  await page.route('**/api/**', async (route) => {
    const request = route.request(),
      path = new URL(request.url()).pathname
    if (path === '/api/auth/status')
      return route.fulfill({
        json: {
          configured: true,
          owner,
          syncReady: true,
          expires: Math.floor(Date.now() / 1000) + 3600,
        },
      })
    if (path === '/api/auth/logout') {
      owner = false
      return route.fulfill({ json: { ok: true } })
    }
    if (!owner) return route.fulfill({ status: 401, json: { error: '未登入' } })
    if (path === '/api/private/key') return route.fulfill({ json: { key } })
    if (path === '/api/private/sync' && request.method() === 'POST') {
      writes.push(request.postDataJSON())
      return route.fulfill({ json: { ok: true } })
    }
    if (path === '/api/private/sync')
      return route.fulfill({
        json: {
          records:
            new URL(request.url()).searchParams.get('bucket') === 'articles' ? [fromDevice] : [],
          next: null,
        },
      })
    return route.fulfill({ status: 404 })
  })
  await page.goto('/#/owner')
  const raw = [
    {
      title: '虛構教材',
      mapping: {
        a: {
          message: {
            author: { role: 'user' },
            content: { content_type: 'text', parts: ['日月山水。\n密碼：秋葉'] },
          },
        },
        b: {
          message: {
            author: { role: 'assistant' },
            content: { content_type: 'text', parts: ['秋葉'] },
          },
        },
      },
    },
  ]
  await page
    .locator('input[type=file]')
    .setInputFiles({
      name: 'conversations.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(raw)),
    })
  await page.getByRole('button', { name: '分析並預覽' }).click()
  const review = page.getByRole('group', { name: /逐項審查/ })
  await expect(review).not.toContainText('秋葉')
  await review.getByRole('checkbox', { name: /字 · 山/ }).check()
  await page.getByRole('checkbox', { name: /允許所選項目同步/ }).check()
  await page.getByRole('button', { name: '儲存勾選項目' }).click()
  await expect(page.getByText('已儲存所選的 1 個項目。')).toBeVisible()
  expect(writes).toHaveLength(0)
  const sealed = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open('cangjielab-owner-v1')
      r.onsuccess = () => resolve(r.result)
      r.onerror = () => reject(r.error)
    })
    const row = await new Promise<{ iv: Uint8Array; bytes: ArrayBuffer }>((resolve, reject) => {
      const r = db.transaction('decks').objectStore('decks').getAll()
      r.onsuccess = () => resolve(r.result[0])
      r.onerror = () => reject(r.error)
    })
    db.close()
    return {
      fields: Object.keys(row).sort(),
      ivLength: row.iv.length,
      ciphertext: row.bytes instanceof ArrayBuffer,
    }
  })
  expect(sealed).toEqual({
    fields: ['bytes', 'deleted', 'id', 'iv', 'share'],
    ivLength: 12,
    ciphertext: true,
  })
  await page.reload()
  await page.getByRole('button', { name: '開始個人化練習' }).click()
  await expect(page.getByRole('heading', { name: '私人練習' })).toBeVisible()
  await page.getByRole('textbox').fill('a')
  await page.getByRole('textbox').press('Space')
  await page.getByRole('button', { name: '返回題庫' }).click()
  // Owner chooses sync; reconnect must flush deletion without sending any original conversation.
  await page.getByRole('checkbox', { name: /自動同步/ }).check()
  await expect.poll(() => writes.length).toBe(1)
  expect(writes[0].payload.entries.map((e) => e.text)).toEqual(['山'])
  await page.getByText('練習與文章歷史', { exact: true }).click()
  await expect(page.getByText(/虛構遠端學習紀錄/)).toBeVisible()
  await page.getByText('錯題與收藏', { exact: true }).click()
  await expect(page.getByText('水 · e · 錯 1 次')).toBeVisible()
  await context.setOffline(true)
  await page.getByRole('button', { name: '刪除', exact: true }).click()
  await page.getByRole('button', { name: '確認刪除這批題庫' }).click()
  await expect(page.getByText('目前沒有已審查的題庫。')).toBeVisible()
  expect(writes).toHaveLength(1)
  await context.setOffline(false)
  await expect.poll(() => writes.length).toBe(2)
  expect(writes[1].payload).toEqual({ deleted: true, entries: [] })
  await page.getByRole('button', { name: '登出', exact: true }).click()
  await expect(page.getByRole('link', { name: '使用 Google 登入' })).toBeVisible()
  await expect(page.locator('input[type=file]')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('cangjie-owner-sync'))).toBeNull()
  await page.evaluate(() => window.dispatchEvent(new Event('cangjie:studied')))
  expect(writes).toHaveLength(2)
  await page.goto('/#/stats')
  await expect(page.getByText('完成第一課後，這裡會顯示正確率、星級與練習時間。')).toBeVisible()
  await page.goto('/#/settings')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: '下載學習備份' }).click()
  const path = await (await download).path()
  expect(JSON.parse(await readFile(path!, 'utf8')).events).toEqual([])
  expect(errors).toEqual([])
})
