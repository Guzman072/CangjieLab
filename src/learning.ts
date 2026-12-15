import type { Item, Lesson } from './curriculum'

export type Mode = 'practice' | 'exam' | 'article'
// Letter mode stores the Cangjie code in input. Article IME mode stores the committed character in typed and leaves input empty.
// hint is the highest hint level (0-4) shown while answering; raised marks a level the learner asked for.
export type Answer = {
  item: Item
  input: string
  correct: boolean
  typed?: string
  hint?: number
  raised?: boolean
}
export const hintLevels = ['只看字', '碼長', '部件', '鍵位', '完整拆解'] as const
// Independent: right, with no hint the learner asked for and no more than the parts shown.
export const independent = (a: Answer) => a.correct && !a.raised && (a.hint ?? 0) <= 2
export function typedAnswer(item: Item, typed: string): Answer {
  return { item, input: '', correct: typed === item.glyph, typed }
}
export type Session = {
  lessonId: string
  title: string
  mode: Mode
  answers: Answer[]
  elapsedMs: number
}
export type StudyEvent =
  | { id: string; at: number; kind: 'session'; payload: Session }
  | { id: string; at: number; kind: 'bookmark'; payload: { item: Item; active: boolean } }
export type Card = { item: Item; manual: boolean; active: boolean; errors: number; streak: number }
export const starThresholds = [70, 85, 95]
export function accuracy(answers: Answer[]) {
  return answers.length ? (100 * answers.filter((a) => a.correct).length) / answers.length : 0
}
export function stars(percent: number) {
  return starThresholds.filter((min) => percent >= min).length
}
export function ordered(events: StudyEvent[]) {
  return [...events].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id, 'en'))
}
export function getLessonStats(events: StudyEvent[]) {
  const stats: Record<string, { best: number; attempts: number }> = Object.create(null)
  for (const e of events)
    if (e.kind === 'session') {
      const stat = (stats[e.payload.lessonId] ??= { best: 0, attempts: 0 })
      stat.attempts++
      stat.best = Math.max(stat.best, accuracy(e.payload.answers))
    }
  return stats
}
export function getCards(events: StudyEvent[]) {
  const cards = new Map<string, Card>()
  function card(item: Item) {
    let c = cards.get(item.id)
    if (!c) {
      c = { item, manual: false, active: false, errors: 0, streak: 0 }
      cards.set(item.id, c)
    }
    return c
  }
  for (const e of ordered(events)) {
    if (e.kind === 'bookmark') {
      card(e.payload.item).manual = e.payload.active
      continue
    }
    const groups = new Map<string, { item: Item; errors: number }>()
    for (const a of e.payload.answers) {
      const g = groups.get(a.item.id) ?? { item: a.item, errors: 0 }
      if (!a.correct) g.errors++
      groups.set(a.item.id, g)
    }
    for (const { item, errors } of groups.values()) {
      if (!errors && !cards.has(item.id)) continue
      const c = card(item)
      c.errors += errors
      if (errors) {
        c.active = true
        c.streak = 0
      } else {
        c.streak = Math.min(3, c.streak + 1)
        if (c.streak === 3) c.active = false
      }
    }
  }
  return cards
}
function shuffle<T>(items: T[], random: () => number) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
export const minRound = 20
export const maxRound = 40
export function makeQueue(
  lesson: Lesson,
  mode: Mode,
  events: StudyEvent[],
  course: Lesson[],
  random = Math.random,
): Item[] {
  if (mode === 'article') return [...lesson.items]
  const current = course.findIndex((l) => l.id === lesson.id)
  if (mode === 'exam' || current < 0) return shuffle(lesson.items, random)
  const eligible = new Set(course.slice(0, current + 1).flatMap((l) => l.items.map((i) => i.id)))
  const review = shuffle(
    [...getCards(events).values()].filter((c) => c.active && eligible.has(c.item.id)),
    random,
  ).sort((a, b) => b.errors - a.errors)
  // Short lessons repeat their items so a round has at least minRound questions; long
  // extension lessons draw a random part of their list each time.
  let base =
    lesson.items.length > maxRound
      ? shuffle(lesson.items, random).slice(0, maxRound)
      : [...lesson.items]
  if (base.length) while (base.length < minRound) base = [...base, ...shuffle(lesson.items, random)]
  const extra = review.slice(0, Math.ceil(lesson.items.length / 4)).map((c) => c.item)
  return shuffle([...base, ...extra], random)
}
export function mastery(events: StudyEvent[]) {
  const counts = new Map<string, { right: number; wrong: number }>()
  for (const event of events)
    if (event.kind === 'session')
      for (const answer of event.payload.answers) {
        const tally = counts.get(answer.item.id) ?? { right: 0, wrong: 0 }
        if (answer.correct) tally.right++
        else tally.wrong++
        counts.set(answer.item.id, tally)
      }
  return counts
}
export function hintRecommended(stage: number, item: Item, counts: ReturnType<typeof mastery>) {
  const { right, wrong } = counts.get(item.id) ?? { right: 0, wrong: 0 }
  return (wrong > 0 && right < wrong + 3) || (stage <= 2 && right < 3)
}
// The system's starting rung: full decomposition the first time or after more misses than
// hits, the next key once, then only the parts, and nothing once the item is learnt.
export function hintLevel(stage: number, item: Item, counts: ReturnType<typeof mastery>) {
  if (!hintRecommended(stage, item, counts)) return 0
  const { right, wrong } = counts.get(item.id) ?? { right: 0, wrong: 0 }
  return right === 0 || wrong > right ? 4 : right === 1 ? 3 : 2
}
const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const str = (v: unknown, max: number): v is string =>
  typeof v === 'string' && v.length > 0 && v.length <= max
const only = (value: Record<string, unknown>, keys: string[]) =>
  Object.keys(value).every((key) => keys.includes(key))
export function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, child) =>
    record(child)
      ? Object.fromEntries(
          Object.keys(child)
            .sort()
            .map((key) => [key, child[key]]),
        )
      : child,
  )
}
export function validItem(v: unknown): v is Item {
  return (
    record(v) &&
    only(v, ['id', 'glyph', 'codes', 'note', 'prompt']) &&
    str(v.id, 180) &&
    str(v.glyph, 40) &&
    Array.isArray(v.codes) &&
    v.codes.length > 0 &&
    v.codes.length <= 128 &&
    v.codes.every((c) => typeof c === 'string' && /^[a-z]{1,6}$/.test(c)) &&
    (v.note === undefined || str(v.note, 2048)) &&
    (v.prompt === undefined || str(v.prompt, 240))
  )
}
export function validEvent(v: unknown): v is StudyEvent {
  if (
    !record(v) ||
    !only(v, ['id', 'at', 'kind', 'payload']) ||
    !str(v.id, 140) ||
    !/^[a-zA-Z0-9_.:-]+$/.test(v.id) ||
    !Number.isSafeInteger(v.at) ||
    Number(v.at) <= 0 ||
    !record(v.payload)
  )
    return false
  const p = v.payload
  if (v.kind === 'bookmark')
    return only(p, ['item', 'active']) && typeof p.active === 'boolean' && validItem(p.item)
  return (
    v.kind === 'session' &&
    only(p, ['lessonId', 'title', 'mode', 'elapsedMs', 'answers']) &&
    str(p.lessonId, 180) &&
    str(p.title, 300) &&
    ['practice', 'exam', 'article'].includes(String(p.mode)) &&
    Number.isSafeInteger(p.elapsedMs) &&
    Number(p.elapsedMs) >= 0 &&
    Array.isArray(p.answers) &&
    p.answers.length > 0 &&
    p.answers.length <= 20000 &&
    p.answers.every(
      (a) =>
        record(a) &&
        only(a, ['item', 'input', 'correct', 'typed', 'hint', 'raised']) &&
        validItem(a.item) &&
        (a.hint === undefined ||
          (Number.isInteger(a.hint) && Number(a.hint) >= 0 && Number(a.hint) <= 4)) &&
        (a.raised === undefined || typeof a.raised === 'boolean') &&
        typeof a.input === 'string' &&
        (a.typed === undefined
          ? /^[a-z]{1,12}$/.test(a.input) && a.correct === a.item.codes.includes(a.input)
          : p.mode === 'article' &&
            a.input === '' &&
            typeof a.typed === 'string' &&
            Array.from(a.typed).length === 1 &&
            a.correct === (a.typed === a.item.glyph)),
    )
  )
}
