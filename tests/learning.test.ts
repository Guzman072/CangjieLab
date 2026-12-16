import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  accuracy,
  mastery,
  stars,
  getCards,
  getLessonStats,
  hintRecommended,
  hintLevel,
  independent,
  validEvent,
  typedAnswer,
  makeQueue,
  minRound,
  type StudyEvent,
} from '../src/learning.ts'
import type { Item, Lesson } from '../src/curriculum.ts'
const root: Item = { id: 'root:a', glyph: '日', codes: ['a'] }
const later: Item = { id: 'char:明', glyph: '明', codes: ['ab'] }
const lesson = (id: string, items: Item[]): Lesson => ({
  id,
  title: id,
  stage: 1,
  objective: 'test',
  body: [],
  items,
})
function run(n: number, right: boolean, item = root): StudyEvent {
  return {
    id: String(n),
    at: n,
    kind: 'session',
    payload: {
      lessonId: 'one',
      title: '第一課',
      mode: 'practice',
      elapsedMs: 100,
      answers: [{ item, correct: right, input: right ? item.codes[0] : 'z' }],
    },
  }
}
test('星等在門檻計算，保留原始精度', () => {
  assert.deepEqual([69.99, 70, 84.99, 85, 94.99, 95, 100].map(stars), [0, 1, 1, 2, 2, 3, 3])
  assert.equal(accuracy([]), 0)
  assert.deepEqual(getLessonStats([run(1, false), run(2, true)]).one, { best: 100, attempts: 2 })
})
test('同次錯誤累計，三次不同練習答對退休，再錯重新入列，手動收藏獨立', () => {
  const bad = run(1, false)
  assert.ok(bad.kind === 'session')
  bad.payload.answers.push(...bad.payload.answers)
  const events: StudyEvent[] = [run(3, true), bad, run(2, true)]
  assert.equal(getCards(events).get(root.id)?.errors, 2)
  assert.equal(getCards(events).get(root.id)?.active, true)
  events.push(run(4, true), {
    kind: 'bookmark',
    id: 'bookmark',
    at: 5,
    payload: { item: root, active: true },
  })
  assert.deepEqual(getCards(events).get(root.id), {
    item: root,
    manual: true,
    active: false,
    streak: 3,
    errors: 2,
  })
  assert.equal(getCards([...events, run(6, false)]).get(root.id)?.active, true)
})
test('錯題插入只限已到達教材，考試不混題，文章保留順序', () => {
  const first = lesson('first', [root]),
    second = lesson('later', [later])
  const events = [run(1, false), run(2, false, later)]
  // A one-item lesson is repeated up to the minimum round, plus the one eligible review card.
  const practice = makeQueue(first, 'practice', events, [first, second])
  assert.equal(practice.length, minRound + 1)
  assert.ok(practice.every((item) => item === root))
  assert.deepEqual(makeQueue(first, 'exam', events, [first, second]), [root])
  assert.deepEqual(makeQueue(second, 'article', events, [first, second]), [later])
})
test('提示隨熟練與錯題再現調整', () => {
  assert.equal(hintRecommended(1, root, mastery([])), true)
  assert.equal(hintRecommended(1, root, mastery([1, 2, 3].map((n) => run(n, true)))), false)
  assert.equal(hintRecommended(4, later, mastery([run(1, false, later)])), true)
})
test('驗證備份的實際字碼與結果一致', () => {
  const e = run(1, false)
  assert.ok(validEvent(e))
  assert.ok(e.kind === 'session')
  e.payload.answers[0].correct = true
  assert.equal(validEvent(e), false)
  assert.equal(validEvent({ kind: 'session', payload: {} }), false)
})
test('文章中文輸入法作答只記錄送出的字，並與正誤一致', () => {
  const answer = typedAnswer(later, '明')
  const session = (mode: 'article' | 'practice', answers: unknown[]) => ({
    id: 'ime-' + mode,
    at: 1,
    kind: 'session',
    payload: { lessonId: 'custom-x', title: '自訂文章', mode, answers, elapsedMs: 10 },
  })
  assert.deepEqual(answer, { item: later, input: '', correct: true, typed: '明' })
  assert.equal(typedAnswer(later, '朋').correct, false)
  assert.ok(validEvent(session('article', [answer, typedAnswer(later, '朋')])))
  // Letter answers and IME answers may share one article session after a mode switch.
  assert.ok(validEvent(session('article', [answer, { item: later, input: 'ab', correct: true }])))
  assert.equal(validEvent(session('practice', [answer])), false)
  assert.equal(validEvent(session('article', [{ ...answer, input: 'ab' }])), false)
  assert.equal(validEvent(session('article', [{ ...answer, correct: false }])), false)
  assert.equal(validEvent(session('article', [{ ...answer, typed: '明天' }])), false)
  assert.equal(validEvent(session('article', [{ ...answer, typed: '' }])), false)
})

test('提示階梯依熟練度逐步降低，獨立答對只計自己沒加提示且不超過部件', () => {
  const none = mastery([])
  assert.equal(hintLevel(1, root, none), 4)
  assert.equal(hintLevel(1, root, mastery([run(1, true)])), 3)
  assert.equal(hintLevel(1, root, mastery([run(1, true), run(2, true)])), 2)
  assert.equal(hintLevel(1, root, mastery([run(1, true), run(2, true), run(3, true)])), 0)
  assert.equal(hintLevel(3, later, none), 0)
  assert.equal(hintLevel(3, later, mastery([run(1, false, later)])), 4)
  assert.equal(independent({ item: root, input: 'a', correct: true }), true)
  assert.equal(independent({ item: root, input: 'a', correct: true, hint: 2 }), true)
  assert.equal(independent({ item: root, input: 'a', correct: true, hint: 3 }), false)
  assert.equal(independent({ item: root, input: 'a', correct: true, hint: 1, raised: true }), false)
  assert.equal(independent({ item: root, input: 'b', correct: false }), false)
})
test('學習紀錄接受提示階層欄位並拒絕越界值', () => {
  const base = run(9, true)
  const withHint = (a: object) => ({
    ...base,
    payload: { ...base.payload, answers: [{ ...base.payload.answers[0], ...a }] },
  })
  assert.equal(validEvent(withHint({ hint: 4, raised: true })), true)
  assert.equal(validEvent(withHint({ hint: 5 })), false)
  assert.equal(validEvent(withHint({ hint: 1.5 })), false)
  assert.equal(validEvent(withHint({ raised: 'yes' })), false)
})
