import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { dictionary, lessons, commonFrequency } from '../src/curriculum.ts'
import coverage from '../data/coverage.json' with { type: 'json' }
import fingerprints from '../data/generated.sha256.json' with { type: 'json' }
import handbook from '../data/handbook-forms.json' with { type: 'json' }
import decompositions from '../data/decompositions.json' with { type: 'json' }
import { checkComposed, checkDecompositions, composedSplits, decompositionFor } from '../src/decomposition.ts'

for (const [file, digest] of Object.entries(fingerprints)) {
  const data = await readFile(new URL('../data/' + file, import.meta.url))
  assert.equal(createHash('sha256').update(data).digest('hex'), digest, file)
}
const seenLessons = new Set()
const seenItems = new Map()
const coverageInPractice = []
let lastStage = 0
for (const lesson of lessons) {
  assert.ok(!seenLessons.has(lesson.id), '重複課號 ' + lesson.id)
  seenLessons.add(lesson.id)
  assert.ok(lesson.stage >= lastStage && lesson.stage >= 1 && lesson.stage <= 4)
  lastStage = lesson.stage
  assert.ok(lesson.objective && lesson.body.every(line => line.trim()) && lesson.items.length)
  assert.equal(new Set(lesson.items.map(item => item.id)).size, lesson.items.length, lesson.id)
  for (const item of lesson.items) {
    assert.ok(item.codes.length > 0 && item.codes.every(code => /^[a-y]{1,5}$/.test(code)), item.id)
    assert.equal(new Set(item.codes).size, item.codes.length)
    assert.equal([...item.glyph].length, 1, '題目必須是一個字或部件')
    const canonical = JSON.stringify([item.glyph, item.codes])
    if (seenItems.has(item.id)) assert.equal(seenItems.get(item.id), canonical, '同題號有相異答案')
    seenItems.set(item.id, canonical)
    if (item.id.startsWith('char:')) assert.deepEqual(item.codes, dictionary[item.glyph])
  }
  if (lesson.stage === 3 && lesson.id.startsWith('divide-') && !lesson.exam) {
    assert.ok(lesson.diagram?.src && lesson.diagram?.alt)
  }
  if (lesson.stage === 4 && !lesson.exam) coverageInPractice.push(...lesson.items.map(i => i.glyph))
  if (lesson.exam) {
    const earlierItems = lessons.slice(0, lessons.indexOf(lesson)).flatMap(l => l.items.map(i => i.id))
    const taught = new Set(earlierItems)
    assert.ok(lesson.items.every(item => taught.has(item.id)), lesson.id + ' 超前出題')
  }
}
assert.equal(coverage.core, 4808)
assert.equal(coverage.covered, 4808)
assert.equal(commonFrequency.size, 4808)
assert.equal(coverageInPractice.length, 4808)
assert.deepEqual(new Set(coverageInPractice), new Set(commonFrequency.keys()))
assert.deepEqual(coverage.noSharedCodeWithRime, [])
assert.deepEqual([...commonFrequency].slice(0, 2).map(row => row[0]), ['的', '是'])
assert.ok(commonFrequency.has('汨') && !commonFrequency.has('汩'))
assert.equal(Object.keys(dictionary).length, coverage.dictionary)
assert.equal([...commonFrequency.keys()].filter(g => dictionary[g].length > 1).length, coverage.multipleCodes)
assert.deepEqual([...commonFrequency].filter(([, count]) => count === null).map(([glyph]) => glyph), coverage.noFrequency)
assert.deepEqual(new Set(lessons.filter(l => l.stage === 1).flatMap(l => l.items.filter(i => i.id.startsWith('root:')).map(i => i.codes[0]))),
  new Set('abcdefghijklmnopqrstuvwxy'))
// Lesson counts follow the four-stage plan: 31, 133, 30, then 110 core lessons plus extensions.
const counts = [1, 2, 3].map(stage => lessons.filter(l => l.stage === stage).length)
assert.deepEqual(counts, [31, 133, 30])
assert.equal(lessons.filter(l => l.stage === 4 && !l.id.startsWith('extend-')).length, 110)
assert.equal(lessons.filter(l => /^aux-[a-y]-exam$/.test(l.id)).length, 24)
// Printed rows, counted in the 1999 manual pp. 34–41. R has no auxiliary row.
const familyKeys = 'abcdefghijklmnopqrstuvwy'
const printedCounts = [1,6,3,2,4,5,1,2,3,1,3,3,4,6,7,7,4,0,5,7,4,6,2,4]
const located = [...new Map(lessons.filter(l => l.stage === 2 && !l.exam).flatMap(l => l.items)
  .filter(i => i.id.startsWith('aux:handbook:')).map(i => [i.id, i])).values()]
assert.deepEqual(Object.keys(handbook).sort(), [...familyKeys])
assert.deepEqual([...familyKeys].map(key => handbook[key].length), printedCounts)
assert.equal(located.length, 90)
for (const key of familyKeys) {
  for (const [i, [page, glyph, marked, prompt]] of handbook[key].entries()) {
    const question = located.find(item => item.id === 'aux:handbook:' + key + (i + 1))
    assert.ok(question && question.note.includes('第 ' + page + ' 頁'))
    assert.equal(question.glyph, glyph)
    assert.equal(question.prompt, prompt)
    assert.deepEqual(question.codes, [key])
    assert.equal(marked.replace(/[a-z]/g, ''), key.toUpperCase())
    assert.ok(dictionary[glyph].includes(marked.toLowerCase()))
  }
}
// Coloured decompositions: every verified entry must map each code letter to strokes, cover
// every stroke once, use an accepted code and cite a listed rule source.
assert.deepEqual(checkDecompositions(decompositions, dictionary), [])
const reviewed = decompositions.entries.filter(entry => entry.status === 'verified').map(entry => entry.glyph)
const pending = decompositions.entries.filter(entry => entry.status === 'pending').map(entry => entry.glyph)
for (const glyph of reviewed) assert.ok(decompositionFor(glyph), glyph)
for (const glyph of pending) assert.equal(decompositionFor(glyph), undefined, glyph)
assert.ok(reviewed.includes('昌'))
// Composed characters: the split must build an accepted code, and every lesson example in the
// decomposition stage must have a figure that types the code the lesson teaches.
const composed = Object.keys(composedSplits)
for (const glyph of composed) {
  assert.deepEqual(checkComposed(glyph), [])
  assert.ok(!reviewed.includes(glyph), glyph + ' 重複收錄')
}
const splitItems = lessons.filter(l => l.id.startsWith('divide-')).flatMap(l => l.items)
for (const item of splitItems) assert.ok(decompositionFor(item.glyph, item.codes), '漢字分割例字缺少彩色拆字：' + item.glyph)
const frequent = [...commonFrequency.keys()]
const covered = limit => frequent.slice(0, limit).filter(glyph => decompositionFor(glyph)).length
const stages = [1, 2, 3, 4].map(stage => lessons.filter(l => l.stage === stage).length)
console.log(JSON.stringify({ lessons: lessons.length, stages, distinctItems: seenItems.size, handbookForms: located.length, decompositions: { reviewed, pending, composed: composed.length, frequent300: covered(300), frequent500: covered(500), frequent1000: covered(1000) }, ...coverage }))
