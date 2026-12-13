import assert from 'node:assert/strict'
import { test } from 'node:test'
import raw from '../data/decompositions.json' with { type: 'json' }
import { character, dictionary } from '../src/curriculum.ts'
import {
  checkDecompositions,
  checkEntry,
  decompositionFor,
  hintState,
} from '../src/decomposition.ts'
import { validItem } from '../src/learning.ts'

const sources = Object.keys(raw.sources)
const chang = raw.entries.find((e) => e.glyph === '昌')!

test('拆字資料全部通過校對規則，昌、明、休、困、語、臼可著色，埂待校對', () => {
  assert.deepEqual(checkDecompositions(raw, dictionary), [])
  for (const glyph of '昌明休困語臼') assert.ok(decompositionFor(glyph), glyph)
  assert.equal(decompositionFor('埂'), undefined)
  assert.equal(decompositionFor('林'), undefined)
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
