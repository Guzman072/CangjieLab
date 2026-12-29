import assert from 'node:assert/strict'
import { test } from 'node:test'
import raw from '../data/decompositions.json' with { type: 'json' }
import { character, commonFrequency, dictionary } from '../src/curriculum.ts'
import {
  checkComposed,
  checkDecompositions,
  checkEntry,
  composedParts,
  composedSplits,
  decompositionFor,
  hintState,
} from '../src/decomposition.ts'
import { composeGlyph, parseSplit, partCode } from '../src/compose.ts'
import { validItem } from '../src/learning.ts'
import { splitPlan } from '../src/splits.ts'

const sources = Object.keys(raw.sources)
const chang = raw.entries.find((e) => e.glyph === '昌')!

test('拆字資料全部通過校對規則，昌、明、休、困、語、臼可著色，未收錄的字不著色', () => {
  assert.deepEqual(checkDecompositions(raw, dictionary), [])
  for (const glyph of '昌明休困語臼') assert.ok(decompositionFor(glyph), glyph)
  // 機 has no confirmed split; a glyph outside the tables is never coloured.
  assert.equal(decompositionFor('機'), undefined)
  assert.equal(decompositionFor('constructor'), undefined)
  // A part question such as 語's head only accepts YR, so the full-code figure must not appear.
  assert.equal(decompositionFor('語', ['yr']), undefined)
  assert.ok(decompositionFor('語', dictionary['語']))
})

test('昌 AA：第一個 A 突出第二碼，退格回到第一碼，錯誤前綴不移動提示', () => {
  const entry = decompositionFor('昌')!
  assert.deepEqual(
    entry.parts.map((p) => p.label + p.key),
    ['日a', '日a'],
  )
  assert.deepEqual(hintState(entry, '', ['aa']), { kind: 'progress', index: 0 })
  assert.deepEqual(hintState(entry, 'a', ['aa']), { kind: 'progress', index: 1 })
  assert.deepEqual(hintState(entry, 'a'.slice(0, -1), ['aa']), { kind: 'progress', index: 0 })
  assert.deepEqual(hintState(entry, 'aa', ['aa']), { kind: 'complete' })
  assert.deepEqual(hintState(entry, 'z', ['aa']), { kind: 'mismatch' })
  assert.deepEqual(hintState(entry, 'ab', ['aa']), { kind: 'mismatch' })
  assert.deepEqual(hintState(entry, 'aaa', ['aa']), { kind: 'mismatch' })
})

test('異碼前綴標為其他拆法，不跳到教學拆法的部位', () => {
  const kun = decompositionFor('困')!
  assert.deepEqual(dictionary['困'], ['wd', 'xwd'])
  assert.deepEqual(hintState(kun, 'w', dictionary['困']), { kind: 'progress', index: 1 })
  assert.deepEqual(hintState(kun, 'x', dictionary['困']), { kind: 'variant' })
  assert.deepEqual(hintState(kun, 'xw', dictionary['困']), { kind: 'variant' })
})

test('語的省略筆畫保持中性，五碼各自對應部位', () => {
  const entry = decompositionFor('語')!
  assert.equal(entry.parts.map((p) => p.key).join(''), 'yrmmr')
  assert.equal(entry.omitted.length, 2)
  const coloured = entry.parts.flatMap((p) => p.strokes)
  for (const part of entry.omitted) for (const s of part.strokes) assert.ok(!coloured.includes(s))
})

test('校對規則拒絕對應不完整、碼不符、來源不明或路徑不安全的資料', () => {
  const broken = (patch: Record<string, unknown>) =>
    checkEntry({ ...structuredClone(chang), ...patch }, dictionary, sources)
  assert.deepEqual(broken({}), [])
  assert.ok(broken({ code: 'ab' }).length, '碼表沒有的教學碼')
  assert.ok(broken({ sources: ['unknown'] }).length, '來源不在清單')
  assert.ok(broken({ parts: [chang.parts[0]] }).length, '缺一個部位')
  assert.ok(
    broken({ parts: [chang.parts[0], { ...chang.parts[1], strokes: [3, 4, 5, 6, 7] }] }).length,
    '同一筆畫屬於兩個部位',
  )
  assert.ok(
    broken({ parts: [chang.parts[0], { ...chang.parts[1], strokes: [4, 5, 6] }] }).length,
    '遺漏筆畫',
  )
  assert.ok(broken({ strokes: [...chang.strokes.slice(0, 7), 'javascript:alert(1)'] }).length)
  assert.ok(broken({ status: 'draft' }).length)
  assert.ok(checkEntry({ ...chang, status: 'pending', pending: '' }, dictionary, sources).length)
})

test('拆字資料不進入學習事件：題目格式拒絕夾帶拆字欄位', () => {
  const item = character('昌')
  assert.ok(validItem(item))
  assert.equal(validItem({ ...item, decomposition: decompositionFor('昌') }), false)
})

const compose = (text: string) => composeGlyph(text, composedParts)
const groups = (text: string) => {
  const { parts } = compose(text)
  const roles = [...new Set(parts.map((p) => p.role))]
  return roles.map(
    (role) =>
      role +
      parts
        .filter((p) => p.role === role)
        .map((p) => p.key)
        .join(''),
  )
}

test('組成的彩色拆字全部通過校對，且不與手繪資料重複', () => {
  const drawn = raw.entries.map((e) => e.glyph)
  for (const glyph of Object.keys(composedSplits)) {
    assert.deepEqual(checkComposed(glyph), [])
    assert.ok(!drawn.includes(glyph), glyph)
  }
})

test('漢字分割每個例字都有彩色拆字，教學碼與課文拆法相同', () => {
  for (const section of splitPlan)
    for (const lesson of section.lessons)
      for (const [glyph, , codes] of lesson.examples)
        assert.equal(decompositionFor(glyph)?.code, codes.replaceAll(' ', ''), glyph)
})

test('常用字涵蓋：前 100 字至少 95、前 500 字至少 450、前 1000 字至少 850', () => {
  const list = [...commonFrequency.keys()]
  const covered = (n: number) => list.slice(0, n).filter((g) => decompositionFor(g)).length
  assert.ok(covered(100) >= 95)
  assert.ok(covered(500) >= 450)
  assert.ok(covered(1000) >= 850)
})

test('取碼上限：字首取首尾，字身依次字首碼數分配', () => {
  assert.deepEqual(groups('言|(身|寸)'), ['字首yr', '次字首hh', '次字身i'])
  assert.deepEqual(groups('氵|(木|目)'), ['字首e', '次字首d', '次字身bu'])
  assert.deepEqual(groups('土|更'), ['字首g', '字身mlk'])
  assert.deepEqual(groups('乖'), ['整體字hjlp'])
  assert.equal(compose('土|更').omitted.length, 1)
})

test('包含省略：尾碼在框內時改取外框，碼數不足時取消', () => {
  assert.equal(compose('而|寸').code, 'mbdi')
  assert.equal(compose('雨/而').code, 'mbmbl')
  assert.equal(compose('酋/寸').code, 'twdi')
  assert.equal(compose('囗(口/(亠/囗(口)))').code, 'wryw')
})

test('錯誤的拆法不會通過', () => {
  for (const text of ['', '言|', '(言|口', '言|口/口', '言)口', '沒有的部件|口', '口(口)'])
    assert.throws(() => compose(text), undefined, text)
  assert.equal(parseSplit('木38|目').kind, 'pair')
  // 是 split with 疋 types a code outside the table, so the entry check refuses it.
  const wrong = compose('日/疋')
  assert.ok(!dictionary['是'].includes(wrong.code))
})

test('可獨立成字的部件，字碼與碼表相符；輔形與限碼部件另列', () => {
  // These parts take the key of an auxiliary form inside a character, or list more letters
  // than a whole character may type.
  const forms = '囗匕八儿士丱厂廾工匚七凵巠黃乖'
  const differs = Object.keys(composedParts).filter(
    (name) => dictionary[name] && !dictionary[name].includes(partCode(composedParts, name)),
  )
  assert.deepEqual([...differs].sort(), Array.from(forms).sort())
})

test('組成的筆畫都在畫格內', () => {
  for (const glyph of Object.keys(composedSplits))
    for (const path of decompositionFor(glyph)!.strokes)
      for (const value of path.match(/-?[\d.]+/g) ?? [])
        assert.ok(Number(value) >= 2 && Number(value) <= 98, glyph + ' ' + path)
})
