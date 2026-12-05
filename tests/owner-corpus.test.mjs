import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze, personalPractice, readBackup, readExport } from '../src/owner/corpus.ts'

const node = (role, text, parent) => ({
  parent,
  message: { author: { role }, content: { content_type: 'text', parts: [text] } },
})
const sample = [
  {
    id: 'fixture',
    title: '虛構對話',
    current_node: 'd',
    mapping: {
      a: node('system', '舊話'),
      b: node(
        'user',
        '春風春風，春風春風。\n密碼：秋葉\nhttps://example.test 秋葉\n\x60\x60\x60\n秋葉\n\x60\x60\x60',
        'a',
      ),
      c: node('assistant', '秋葉', 'b'),
      d: node('user', '春風', 'c'),
      other: node('user', '舊話', 'a'),
    },
  },
  { id: 'excluded', title: '排除', mapping: { a: node('user', '秋葉') } },
]
const dict = Object.fromEntries(
  [...new Set('春風秋葉舊話日月金木水火土山口田')].map((c) => [c, ['a']]),
)
test('import follows active ChatGPT branch and excludes other roles, opted-out conversations and sensitive lines', () => {
  const chats = readExport({ conversations: sample })
  const result = analyze(chats, new Set([chats[1].id]), dict)
  assert.equal(result.find((r) => r.type === '字' && r.text === '春').count, 5)
  assert.ok(result.some((r) => r.type === '詞'))
  assert.ok(result.some((r) => r.type === '句'))
  assert.ok(result.some((r) => r.type === '段'))
  assert.ok(result.every((e) => /^[春風]+$/.test(e.text)))
  assert.throws(() => readExport({ mapping: {} }))
  assert.throws(() => readExport([]))
})
test('personal practice mixes five approved, three personal errors and two ordinary characters', () => {
  const personal = [...'春風秋葉舊'].map((text) => ({ text, type: '字', count: 1 }))
  const words = personalPractice(personal, [...'日月金'], [...'木水火土山口田'], dict)
  assert.equal(words.length, 10)
  assert.equal(words.filter((w) => '春風秋葉舊'.includes(w)).length, 5)
  assert.equal(words.filter((w) => '日月金'.includes(w)).length, 3)
})
test('private backup review reimports only known dictionary entries and whitelisted fields', () => {
  const raw = {
    version: 1,
    decks: [
      {
        kind: 'corpus',
        payload: {
          deleted: false,
          entries: [{ type: '字', text: '山', count: 2, extra: 'discard' }],
        },
      },
    ],
  }
  assert.deepEqual(readBackup(raw, dict), [{ type: '字', text: '山', count: 2 }])
  raw.decks[0].payload.entries[0].text = 'unknown'
  assert.throws(() => readBackup(raw, dict))
})
