// Lists every decomposition example with the code checks a machine can decide, so the
// teacher reviewer only has to judge the split and the wording. Read only.
//   node scripts/lesson-audit.mjs [lesson id prefix, default divide-] [--rime <local file>]
// The Rime table is GPL: read it from outside the repository, never copy it in.
import { readFile } from 'node:fs/promises'
import { dictionary, lessons } from '../src/curriculum.ts'

const args = process.argv.slice(2)
const rimeAt = args.indexOf('--rime')
const rimePath = rimeAt === -1 ? undefined : args.splice(rimeAt, 2)[1]
if (rimeAt !== -1 && !rimePath) throw new Error('--rime 後面要接檔案路徑')
const prefix = args[0] ?? 'divide-'

const rime = new Map()
if (rimePath) {
  for (const line of (await readFile(rimePath, 'utf8')).split(/\r?\n/)) {
    const [glyph, code] = line.split('\t')
    if (!code || !/^[a-z']+$/.test(code)) continue
    rime.set(glyph, [...(rime.get(glyph) ?? []), code.replaceAll("'", '')])
  }
  if (!rime.size) throw new Error('讀不到 Rime 碼表內容：' + rimePath)
}

const roots = '日月金木水火土竹戈十大中一弓人心手口尸廿山女田卜'
const letters = 'abcdefghijklmnopqrstuvwy'
// Components whose auxiliary-form key is taught in stage two and differs from the code of the
// isolated character, and stroke names that are words rather than components.
const forms = {
  亻: 'o',
  士: 'g',
  艹: 't',
  宀: 'j',
  辶: 'y',
  厂: 'm',
  广: 'i',
  疒: 'k',
  勹: 'p',
  匚: 's',
  冂: 'b',
  凵: 'u',
  囗: 'w',
  氵: 'e',
  扌: 'q',
  亠: 'y',
  冖: 'b',
  八: 'c',
}
const strokeNames = new Set(['豎', '點', '鉤', '橫', '撇', '捺'])
const upper = (codes) => codes.map((code) => code.toUpperCase()).join('/')
const ends = (code) => (code.length > 2 ? code[0] + code.at(-1) : code)
const three = (code) => (code.length > 3 ? code.slice(0, 2) + code.at(-1) : code)
// A label may name a component whose own code is longer than its share of the character.
const shares = (code) => new Set([code, ends(code), three(code), code.at(-1)])

const selected = lessons.filter((lesson) => lesson.id.startsWith(prefix))
if (!selected.length) throw new Error('沒有符合的課程：' + prefix)
const totals = { lessons: selected.length, examples: 0, codeErrors: 0, labelFlags: 0 }
for (const lesson of selected) {
  console.log(
    `\n## ${lesson.id}｜${lesson.title}${lesson.exam ? '（測驗）' : ''}｜${lesson.section}`,
  )
  console.log('目標：' + lesson.objective)
  if (lesson.exam) {
    console.log('說明：' + lesson.body.join(' '))
    console.log('題目：' + lesson.items.map((i) => i.glyph + ' ' + upper(i.codes)).join('、'))
    continue
  }
  console.log(
    '原則：' + lesson.body.filter((line) => !lesson.items.some((i) => i.note === line)).join(' '),
  )
  if (lesson.diagram) console.log('圖說：' + lesson.diagram.alt)
  for (const item of lesson.items) {
    totals.examples++
    const flags = []
    const groups = [...(item.note ?? '').matchAll(/([^\s＋→]+)〔([A-Z]+)〕/g)].map((m) => [
      m[1],
      m[2].toLowerCase(),
    ])
    const code = groups.map((group) => group[1]).join('')
    if (code && !dictionary[item.glyph]?.includes(code)) {
      totals.codeErrors++
      flags.push('全碼不在五代碼表')
    }
    if (code && rimePath && !rime.get(item.glyph)?.includes(code)) {
      totals.codeErrors++
      flags.push('全碼不在 Rime 碼表')
    }
    for (const [label, share] of groups) {
      if (strokeNames.has(label) || forms[label] === share) continue
      const own = roots.includes(label)
        ? [letters[roots.indexOf(label)]]
        : (dictionary[label] ?? rime.get(label))
      if (!own) continue
      if (!own.some((full) => shares(full).has(share))) {
        totals.labelFlags++
        flags.push(`「${label}」單獨取 ${upper(own)}，此處標 ${share.toUpperCase()}`)
      }
    }
    console.log(
      `- ${item.note ?? item.glyph}｜可接受 ${upper(item.codes)}${flags.length ? '｜查：' + flags.join('；') : ''}`,
    )
  }
}
console.log('\n' + JSON.stringify({ ...totals, rime: rimePath ? 'checked' : 'not checked' }))
