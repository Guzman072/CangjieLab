// 讀取 tokens-*.css 的實際色值，計算 WCAG 對比與強調色／部位色色相差。
// 用法：node artifacts/screenshots/redesign/directions-v2/contrast.mjs
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const lum = (hex) => {
  const c = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
const hue = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
  if (d === 0) return 0
  let h
  if (max === r) h = ((g - b) / d) % 6
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return (h * 60 + 360) % 360
}
const hueGap = (a, b) => {
  const d = Math.abs(hue(a) - hue(b))
  return Math.min(d, 360 - d)
}
const parse = (file) => {
  const css = readFileSync(join(here, file), 'utf8')
  const themes = {}
  const re = /:root(?:\[data-theme="(\w+)"\])?\s*\{([^}]*)\}/g
  let m
  while ((m = re.exec(css))) {
    const name = m[1] ?? 'light'
    const vars = {}
    for (const [, k, v] of m[2].matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)) vars[k] = v
    themes[name] = { ...(themes[name] ?? {}), ...vars }
  }
  return themes
}

let failures = 0
for (const file of ['tokens-precise.css', 'tokens-warm.css']) {
  console.log(`\n== ${file}`)
  const themes = parse(file)
  for (const [name, t] of Object.entries(themes)) {
    const surfaces = { bg: t.bg, surface: t.surface, soft: t.soft }
    const parts = ['part-1', 'part-2', 'part-3', 'part-4', 'part-5', 'part-omit']
    console.log(`\n[${name}] 部位色對比（≥4.5 為 AA 內文）`)
    for (const p of parts) {
      const row = Object.entries(surfaces).map(([sn, sv]) => `${sn} ${ratio(t[p], sv).toFixed(2)}`)
      const min = Math.min(...Object.values(surfaces).map((sv) => ratio(t[p], sv)))
      if (min < 4.5) failures++
      console.log(`  ${p.padEnd(10)} ${t[p]}  ${row.join('  ')}  ${min >= 4.5 ? 'PASS' : 'FAIL'}`)
    }
    const textPairs = [
      ['ink/bg', t.ink, t.bg], ['ink/surface', t.ink, t.surface],
      ['muted/surface', t.muted, t.surface], ['muted/bg', t.muted, t.bg],
      ['accent-ink/accent', t['accent-ink'], t.accent], ['accent/surface', t.accent, t.surface],
      ['success/surface', t.success, t.surface], ['danger/surface', t.danger, t.surface],
    ]
    for (const [label, a, b] of textPairs) {
      const r = ratio(a, b)
      if (label.includes('muted') || label.includes('ink/') || label.includes('accent-ink') || label.includes('success') || label.includes('danger')) {
        if (r < 4.5) failures++
      }
      console.log(`  ${label.padEnd(20)} ${r.toFixed(2)}`)
    }
    const partHueGap = Math.min(...parts.slice(0, 5).map((p) => hueGap(t.accent, t[p])))
    console.log(`  accent 色相 ${hue(t.accent).toFixed(0)}°，與 part-1～5 最小色相差 ${partHueGap.toFixed(0)}°`)
  }
}
console.log(failures === 0 ? '\n全部 AA 項目通過。' : `\n未達 AA 的項目：${failures}`)
