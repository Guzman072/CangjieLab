import type { Item } from './curriculum'
import { ordered, canonical, validEvent, type StudyEvent, type Answer } from './learning'
export { getCards, getLessonStats, type StudyEvent } from './learning'
let connection: Promise<IDBDatabase> | undefined
function open() {
  if (!connection)
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('cangjielab-public', 2)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains('events'))
          req.result.createObjectStore('events', { keyPath: 'id' })
        req.result.createObjectStore('queues')
        req.result.createObjectStore('responses')
        if (!req.result.objectStoreNames.contains('drafts'))
          req.result.createObjectStore('drafts', { keyPath: 'key' })
      }
      req.onsuccess = () => {
        req.result.onversionchange = () => {
          req.result.close()
          connection = undefined
        }
        resolve(req.result)
      }
      req.onerror = () => {
        connection = undefined
        reject(req.error)
      }
    })
  return connection
}
function done(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = tx.onabort = () => reject(tx.error ?? new Error('無法完成儲存'))
  })
}
async function read<T>(table: string, key?: string) {
  const tx = (await open()).transaction(table, 'readonly')
  const store = tx.objectStore(table)
  const req = key === undefined ? store.getAll() : store.get(key)
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
export async function readEvents() {
  return ordered(await read<StudyEvent[]>('events'))
}
export async function mergeEvents(events: StudyEvent[]) {
  if (!Array.isArray(events) || !events.every(validEvent))
    throw new Error('學習紀錄格式不符，請確認備份檔。')
  if (!events.length) return
  const unique = new Map<string, StudyEvent>()
  const conflict = () => new Error('相同識別碼有不同的學習內容，本次匯入已取消。')
  for (const event of events) {
    const earlier = unique.get(event.id)
    if (earlier && canonical(earlier) !== canonical(event)) throw conflict()
    unique.set(event.id, event)
  }
  const tx = (await open()).transaction('events', 'readwrite')
  const store = tx.objectStore('events')
  let changed = false,
    mismatch = false
  for (const event of unique.values()) {
    const req = store.get(event.id)
    req.onsuccess = () => {
      if (req.result === undefined) {
        store.add(event)
        changed = true
      } else if (!mismatch && canonical(req.result) !== canonical(event)) {
        mismatch = true
        tx.abort()
      }
    }
  }
  try {
    await done(tx)
  } catch (error) {
    throw mismatch ? conflict() : error
  }
  if (changed) notify()
}
function notify() {
  window.dispatchEvent(new Event('cangjie:studied'))
  if (typeof BroadcastChannel !== 'undefined') {
    const ch = new BroadcastChannel('cangjielab-changes')
    ch.postMessage('updated')
    ch.close()
  }
}
if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
  const channel = new BroadcastChannel('cangjielab-changes')
  channel.onmessage = () => window.dispatchEvent(new Event('cangjie:studied'))
}
export async function setBookmark(item: Item, active: boolean) {
  await mergeEvents([
    { id: crypto.randomUUID(), at: Date.now(), kind: 'bookmark', payload: { item, active } },
  ])
}
export type Preferences = {
  theme: 'light' | 'dark' | 'paper'
  hints: 'auto' | 'on' | 'off'
  keyboard: 'auto' | 'on' | 'off'
  articleInput: 'code' | 'ime'
}
const defaults: Preferences = {
  theme: 'light',
  hints: 'auto',
  keyboard: 'auto',
  articleInput: 'code',
}
export function preferences(): Preferences {
  try {
    const p = JSON.parse(localStorage.getItem('cangjielab-settings') ?? '{}')
    return {
      theme: ['light', 'dark', 'paper'].includes(p.theme) ? p.theme : defaults.theme,
      hints: ['auto', 'on', 'off'].includes(p.hints) ? p.hints : defaults.hints,
      keyboard: ['auto', 'on', 'off'].includes(p.keyboard) ? p.keyboard : defaults.keyboard,
      articleInput: ['code', 'ime'].includes(p.articleInput)
        ? p.articleInput
        : defaults.articleInput,
    }
  } catch {
    return { ...defaults }
  }
}
export function savePreferences(p: Preferences) {
  localStorage.setItem('cangjielab-settings', JSON.stringify(p))
  document.documentElement.dataset.theme = p.theme
}
export type Draft = {
  id: string
  queue: Item[]
  answers: Answer[]
  elapsedMs: number
  buffer: string
}
type DraftPointer = {
  key: string
  id: string
  at?: number
  buffer: string
  elapsedMs: number
  value?: Draft
}
export async function readDraft(key: string): Promise<Draft | undefined> {
  const db = await open()
  const tx = db.transaction(['drafts', 'queues', 'responses'], 'readonly')
  const pointers = tx.objectStore('drafts'),
    queues = tx.objectStore('queues'),
    responses = tx.objectStore('responses')
  return new Promise((resolve, reject) => {
    tx.onerror = () => reject(tx.error)
    const req = pointers.get(key)
    req.onsuccess = () => {
      const p = req.result as DraftPointer | undefined
      if (!p || p.value) {
        resolve(p?.value)
        return
      }
      const queue = queues.get(p.id)
      const entries = responses.getAll(IDBKeyRange.bound([p.id, 0], [p.id, Infinity]))
      entries.onsuccess = () =>
        resolve(
          queue.result
            ? {
                id: p.id,
                queue: queue.result,
                answers: entries.result,
                buffer: p.buffer,
                elapsedMs: p.elapsedMs,
              }
            : undefined,
        )
    }
  })
}
// Draft mistakes appear immediately in review. Only completed sessions enter statistics, backups and synchronization.
export async function readDraftMistakes(exceptKey?: string): Promise<StudyEvent[]> {
  const tx = (await open()).transaction(['drafts', 'responses'], 'readonly')
  const result: StudyEvent[] = []
  const completion = done(tx)
  const pointers = tx.objectStore('drafts').getAll()
  pointers.onsuccess = () => {
    for (const p of pointers.result as DraftPointer[]) {
      if (p.key === exceptKey) continue
      const id = p.value?.id ?? p.id
      const add = (answers: Answer[]) => {
        const errors = answers.filter((a) => !a.correct)
        if (errors.length)
          result.push({
            kind: 'session',
            at: p.at ?? 1,
            id,
            payload: {
              lessonId: p.key,
              title: '進行中的練習',
              mode: 'practice',
              answers: errors,
              elapsedMs: 0,
            },
          })
      }
      if (p.value) add(p.value.answers)
      else {
        const rows = tx.objectStore('responses').getAll(IDBKeyRange.bound([id, 0], [id, Infinity]))
        rows.onsuccess = () => add(rows.result)
      }
    }
  }
  await completion
  return result
}
export async function saveDraft(key: string, r: Draft) {
  const tx = (await open()).transaction(['drafts', 'queues', 'responses', 'events'], 'readwrite')
  const completed = tx.objectStore('events').getKey(r.id)
  completed.onsuccess = () => {
    if (completed.result !== undefined) return
    const queues = tx.objectStore('queues'),
      responses = tx.objectStore('responses')
    const exists = queues.getKey(r.id)
    exists.onsuccess = () => {
      // Store the potentially long article queue once. Subsequent keypresses update only a small pointer and last answer.
      if (exists.result === undefined) {
        queues.put(r.queue, r.id)
        r.answers.forEach((answer, index) => responses.put(answer, [r.id, index]))
      } else if (r.answers.length) responses.put(r.answers.at(-1), [r.id, r.answers.length - 1])
      tx.objectStore('drafts').put({
        key,
        id: r.id,
        at: Date.now(),
        elapsedMs: r.elapsedMs,
        buffer: r.buffer,
      })
    }
  }
  await done(tx)
}
export async function finishDraft(key: string, event: StudyEvent) {
  if (!validEvent(event)) throw new Error('答題資料無法儲存')
  const tx = (await open()).transaction(['drafts', 'events', 'queues', 'responses'], 'readwrite')
  const drafts = tx.objectStore('drafts'),
    events = tx.objectStore('events')
  const p = drafts.get(key)
  p.onsuccess = () => {
    if (p.result?.id === event.id || p.result?.value?.id === event.id) drafts.delete(key)
  }
  tx.objectStore('queues').delete(event.id)
  tx.objectStore('responses').delete(IDBKeyRange.bound([event.id, 0], [event.id, Infinity]))
  const e = events.getKey(event.id)
  e.onsuccess = () => {
    if (e.result === undefined) events.add(event)
  }
  await done(tx)
  notify()
}
