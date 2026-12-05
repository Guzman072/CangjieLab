import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lessons, dictionary } from '../src/curriculum.ts'
import { validEvent } from '../src/learning.ts'
test('全部教材均可建立可還原的答題事件，字首、字身、字根及異碼保留', () => {
  for (const lesson of lessons) {
    const answers = lesson.items.map((item) => ({ item, input: item.codes.at(-1), correct: true }))
    assert.ok(
      validEvent({
        id: 'check',
        at: 1,
        kind: 'session',
        payload: {
          lessonId: lesson.id,
          title: lesson.title,
          mode: lesson.exam ? 'exam' : 'practice',
          elapsedMs: 5,
          answers,
        },
      }),
      lesson.id,
    )
  }
  assert.ok(Object.values(dictionary).some((codes) => codes.length > 1))
})
