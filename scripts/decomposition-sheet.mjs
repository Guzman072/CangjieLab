// Renders every entry of data/decompositions.json on one page for visual review.
// Usage: node scripts/decomposition-sheet.mjs [output.png]
// Uses the local Chrome channel when CANGJIE_BROWSER_CHANNEL is set, like the e2e suite.
import { readFile, mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'
import { chromium } from '@playwright/test'

const data = JSON.parse(await readFile(new URL('../data/decompositions.json', import.meta.url), 'utf8'))
const out = process.argv[2] || 'artifacts/screenshots/decomposition-review.png'
const colors = ['#1f5c4a', '#a2402b', '#2b4a7a', '#8a6416', '#6b4a8a']
const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const cards = data.entries.map((e) => {
  if (e.status !== 'verified')
    return `<figure><div class="plain">${escape(e.glyph)}</div><figcaption><b>${escape(e.glyph)} ${e.code.toUpperCase()}</b>　待校對（單色）<br>${escape(e.pending)}</figcaption></figure>`
  const paths = (list, color) => list.map((s) => `<path d="${e.strokes[s]}" stroke="${color}"/>`).join('')
  const svg = `<svg viewBox="0 0 100 100" width="150" height="150"><rect width="100" height="100" fill="none" stroke="#ddd" stroke-dasharray="2 2"/>
    <g fill="none" stroke-width="${data.glyphForm.strokeWidth}" stroke-linecap="square" stroke-linejoin="miter">
    ${e.omitted.map((o) => paths(o.strokes, '#b8b2a4')).join('')}${e.parts.map((p, i) => paths(p.strokes, colors[i])).join('')}</g>
    ${e.strokes.map((d, i) => { const [x, y] = d.slice(1).split(/[^-0-9.]+/).map(Number); return `<text x="${x + 1}" y="${y - 1}" font-size="5" fill="#000">${i}</text>` }).join('')}</svg>`
  const legend = e.parts.map((p, i) => `<span style="color:${colors[i]}">${'①②③④⑤'[i]} ${escape(p.label)} ${p.key.toUpperCase()}</span>`).join(' ')
  return `<figure>${svg}<figcaption><b>${escape(e.glyph)} ${e.code.toUpperCase()}</b>　${escape(e.structure)}<br>${legend}${e.omitted.length ? ' <span style="color:#8a857a">灰：省略</span>' : ''}</figcaption></figure>`
}).join('')
const html = `<!doctype html><meta charset="utf-8"><style>body{font:14px 'Microsoft JhengHei',sans-serif;background:#f7f6f1;margin:16px;display:flex;flex-wrap:wrap;gap:16px}
figure{margin:0;width:230px;background:#fffefa;border:1px solid #d4d4cb;padding:10px}.plain{font-size:110px;line-height:150px;text-align:center;color:#252c37}figcaption{margin-top:6px;line-height:1.6}</style>${cards}`
const browser = await chromium.launch({ channel: process.env.CANGJIE_BROWSER_CHANNEL || undefined })
const page = await browser.newPage({ viewport: { width: 1060, height: 600 }, deviceScaleFactor: 1 })
await page.setContent(html)
await mkdir(dirname(out), { recursive: true })
await page.screenshot({ path: out, fullPage: true })
await browser.close()
console.log(out)
