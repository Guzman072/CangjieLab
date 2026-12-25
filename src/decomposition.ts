import raw from '../data/decompositions.json' with { type: 'json' }
import partTable from '../data/decomposition-parts.json' with { type: 'json' }
import splitTable from '../data/decomposition-splits.json' with { type: 'json' }
import { composeGlyph, type PartTable } from './compose.ts'
import { dictionary } from './curriculum.ts'

// Reviewed glyph decompositions are static teaching data. They never enter study events,
// backups or sync payloads; practice looks them up by glyph only while rendering hints.
export type DecompositionPart = { key: string; label: string; role: string; strokes: number[] }
export type OmittedPart = { label: string; reason: string; strokes: number[] }
export type Decomposition = {
  glyph: string
  code: string
  structure: string
  rule: string
  sources: string[]
  width?: number
  strokes: string[]
  parts: DecompositionPart[]
  omitted: OmittedPart[]
}
export type HintState =
  | { kind: 'progress'; index: number }
  | { kind: 'complete' }
  | { kind: 'variant' }
  | { kind: 'mismatch' }

const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const text = (v: unknown, max = 400): v is string =>
  typeof v === 'string' && v.trim().length > 0 && v.length <= max
const path = (v: unknown) =>
  typeof v === 'string' && v.length <= 200 && /^M[-0-9MLHVCQZ .,]+$/.test(v)
const indexes = (v: unknown, size: number): v is number[] =>
  Array.isArray(v) && v.length > 0 && v.every((n) => Number.isInteger(n) && n >= 0 && n < size)

// Returns every problem found. A glyph is only drawn in colour when its entry has none.
export function checkEntry(entry: unknown, codes: Record<string, string[]>, sources: string[]) {
  const errors: string[] = []
  if (!record(entry) || !text(entry.glyph, 4) || Array.from(entry.glyph).length !== 1)
    return ['拆字資料缺少單一字形']
  const glyph = entry.glyph
  const fail = (message: string) => errors.push(glyph + '：' + message)
  if (!text(entry.code, 5) || !/^[a-y]{1,5}$/.test(entry.code)) fail('教學碼格式有誤')
  else if (!codes[glyph]?.includes(entry.code)) fail('教學碼不在五代碼表的接受碼內')
  if (!text(entry.structure, 40) || !text(entry.rule)) fail('缺少結構或規則說明')
  if (
    !Array.isArray(entry.sources) ||
    !entry.sources.length ||
    !entry.sources.every((s) => sources.includes(String(s)))
  )
    fail('規則出處不在來源清單')
  if (entry.status === 'pending') {
    if (!text(entry.pending)) fail('待校對項目需寫明原因')
    return errors
  }
  if (entry.status !== 'verified') return [...errors, glyph + '：狀態不明']
  checkStrokes(entry, fail)
  return errors
}

const partKey = (p: unknown) => (record(p) && typeof p.key === 'string' ? p.key : '?')
function checkStrokes(entry: Record<string, unknown>, fail: (message: string) => void) {
  const strokes = entry.strokes
  if (!Array.isArray(strokes) || !strokes.length || !strokes.every(path)) {
    fail('筆畫路徑格式有誤')
    return
  }
  const parts = Array.isArray(entry.parts) ? entry.parts : []
  const omitted = Array.isArray(entry.omitted) ? entry.omitted : []
  const used: number[] = []
  const collect = (part: unknown, fields: [string, number][], message: string) => {
    const ok =
      record(part) &&
      fields.every(([name, max]) => text(part[name], max)) &&
      indexes(part.strokes, strokes.length)
    if (ok) used.push(...(part.strokes as number[]))
    else fail(message)
  }
  for (const part of parts)
    collect(
      part,
      [
        ['label', 8],
        ['role', 12],
      ],
      '取碼部位欄位有誤',
    )
  for (const part of omitted)
    collect(
      part,
      [
        ['label', 20],
        ['reason', 120],
      ],
      '省略部位欄位有誤',
    )
  if (parts.map(partKey).join('') !== entry.code) fail('部位鍵依序串接後與教學碼不符')
  // Every stroke belongs to exactly one coloured part or one neutral omitted part.
  if (used.length !== strokes.length || new Set(used).size !== strokes.length)
    fail('每段筆畫必須恰好屬於一個部位')
}

export function checkDecompositions(input: unknown, codes: Record<string, string[]>) {
  if (!record(input) || input.schema !== 1 || !record(input.glyphForm) || !record(input.sources))
    return ['拆字資料表頭有誤']
  const form = input.glyphForm
  const errors: string[] = []
  if (
    !text(form.id, 60) ||
    !text(form.basis) ||
    !text(form.license) ||
    form.viewBox !== '0 0 100 100'
  )
    errors.push('缺少字形版本、依據或授權')
  const sources = Object.keys(input.sources)
  const entries = Array.isArray(input.entries) ? input.entries : []
  const glyphs = entries.map((e) => (record(e) ? e.glyph : undefined))
  if (new Set(glyphs).size !== glyphs.length) errors.push('拆字資料有重複字形')
  for (const entry of entries) errors.push(...checkEntry(entry, codes, sources))
  return errors
}

const sourceKeys = Object.keys(raw.sources)
export const glyphForm = raw.glyphForm
export const decompositionSources = raw.sources as Record<string, { title: string; url: string }>
const verified = new Map<string, Decomposition>()
for (const entry of raw.entries as unknown[]) {
  if (!record(entry) || entry.status !== 'verified' || typeof entry.glyph !== 'string') continue
  if (checkEntry(entry, dictionary, sourceKeys).length) continue
  verified.set(entry.glyph, entry as unknown as Decomposition)
}

// Most characters are composed from data/decomposition-parts.json by their split. A composed
// entry goes through the same checks as a drawn one, so a split whose code is not in the
// dictionary is never shown.
export const composedParts = partTable as unknown as PartTable
export const composedSplits: Record<string, string> = splitTable
export function composeEntry(glyph: string): Decomposition {
  const { code, structure, width, strokes, parts, omitted } = composeGlyph(
    composedSplits[glyph],
    composedParts,
  )
  const order = parts.map((part) => part.label + ' ' + part.key.toUpperCase()).join('、')
  return {
    glyph,
    code,
    structure,
    rule: '依序取' + order + '。' + (omitted.length ? '灰色部分超過取碼上限，省略不打。' : ''),
    sources: ['cj5-rules', 'wikibooks-rules', 'wikibooks-forms', 'code-table'],
    width,
    strokes,
    parts,
    omitted,
  }
}
export function checkComposed(glyph: string, codes: Record<string, string[]> = dictionary) {
  try {
    return checkEntry({ ...composeEntry(glyph), status: 'verified' }, codes, sourceKeys)
  } catch (error) {
    return [glyph + '：' + (error instanceof Error ? error.message : String(error))]
  }
}
const composed = new Map<string, Decomposition | undefined>()
function composedFor(glyph: string) {
  if (!Object.hasOwn(composedSplits, glyph)) return undefined
  if (!composed.has(glyph))
    composed.set(glyph, checkComposed(glyph).length ? undefined : composeEntry(glyph))
  return composed.get(glyph)
}

// Only entries that passed the checks are returned. Anything else falls back to the plain hint.
export function decompositionFor(glyph: string, accepted?: string[]) {
  const entry = verified.get(glyph) ?? composedFor(glyph)
  return entry && (!accepted || accepted.includes(entry.code)) ? entry : undefined
}

// The highlighted part follows the teaching code only. A prefix of another accepted code
// is reported as a variant, and an unrelated prefix never moves the highlight.
export function hintState(
  entry: Pick<Decomposition, 'code'>,
  buffer: string,
  accepted: string[],
): HintState {
  if (buffer === entry.code) return { kind: 'complete' }
  if (entry.code.startsWith(buffer)) return { kind: 'progress', index: buffer.length }
  if (accepted.some((code) => code !== entry.code && code.startsWith(buffer)))
    return { kind: 'variant' }
  return { kind: 'mismatch' }
}
