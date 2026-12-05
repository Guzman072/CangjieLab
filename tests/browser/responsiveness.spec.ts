import { test, expect } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'

test('長篇自訂文章的連續輸入在本機即時更新', async ({ page, browser }) => {
  await page.goto('/#/articles')
  await page.getByRole('button', { name: '自訂文章', exact: true }).click()
  await page.getByRole('textbox').fill('明'.repeat(5000))
  await page.getByRole('button', { name: /開始文章練習/ }).click()
  await page.getByRole('button', { name: /開始文章練習/ }).click()
  await expect(page.locator('.character-row')).toBeVisible()
  await page.evaluate(() => {
    const el = document.querySelector('.practice-area')!
    const samples: number[] = []
    let start = 0
    el.addEventListener(
      'keydown',
      () => {
        start = performance.now()
      },
      true,
    )
    new MutationObserver(() => {
      if (start) {
        samples.push(performance.now() - start)
        start = 0
      }
      el.setAttribute('data-measurements', JSON.stringify(samples))
    }).observe(document.querySelector('.answer-bar output')!, {
      childList: true,
      subtree: true,
      characterData: true,
    })
  })
  const network: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('/api/')) network.push(r.url())
  })
  for (let i = 0; i < 20; i++) {
    await page.keyboard.type('ab')
    await page.keyboard.press('Space')
  }
  await expect(page.locator('.progress-line')).toContainText('20 / 5000')
  const samples: number[] = JSON.parse(
    (await page.locator('.practice-area').getAttribute('data-measurements')) || '[]',
  )
  expect(samples.length).toBeGreaterThanOrEqual(50)
  samples.sort((a, b) => a - b)
  const p95 = samples[Math.floor(samples.length * 0.95)]
  expect(p95).toBeLessThan(100)
  expect(network).toEqual([])
  await mkdir('artifacts', { recursive: true })
  await writeFile(
    'artifacts/keyboard-latency.json',
    JSON.stringify(
      {
        platform: process.platform,
        browser: browser.version(),
        characters: 5000,
        measurement: 'keydown capture to visible input DOM mutation; local browser',
        samples: samples.length,
        p95Ms: p95,
        maxMs: samples.at(-1),
        privateApiRequests: network.length,
      },
      null,
      2,
    ),
  )
})
