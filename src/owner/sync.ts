import { readEvents } from '../store'
import type { Deck } from './corpus'
import {
  api,
  ServiceError,
  unlock,
  decks,
  saveDeck,
  saveRemoteStudies,
  receipts,
  acknowledge,
} from './vault'
import type { Status } from './vault'

type StudyEvent = Awaited<ReturnType<typeof readEvents>>[number]
const marker = 'cangjie-owner-sync'
let pending: Promise<void> | undefined
let controller: AbortController | undefined
let report = '尚未同步'
let retryTimer: ReturnType<typeof setTimeout> | undefined
let attempt = 0
export const syncMessage = () => report
export const autoEnabled = () => localStorage.getItem(marker) === 'yes'
export function setAuto(on: boolean) {
  if (on) localStorage.setItem(marker, 'yes')
  else {
    localStorage.removeItem(marker)
    clearTimeout(retryTimer)
  }
}
export function stopOwnerSync() {
  setAuto(false)
  controller?.abort()
  clearTimeout(retryTimer)
  attempt = 0
  tell('尚未同步')
}
function tell(message: string) {
  report = message
  window.dispatchEvent(new Event('cangjie:sync-status'))
}
const ticket = (r: StudyEvent | Deck) =>
  r.kind === 'corpus' ? r.id + (r.payload.deleted ? '/deleted' : '/approved') : r.id
const eligible = (r: StudyEvent) =>
  !(
    r.kind === 'session' &&
    String((r.payload as { lessonId?: string }).lessonId).startsWith('custom-')
  )
async function sync(signal: AbortSignal) {
  if (!navigator.onLine) {
    tell('離線中，已保留待同步紀錄')
    return
  }
  tell('正在同步…')
  const status = await api<Status>('auth/status', 'GET', undefined, signal)
  if (!status.owner) {
    setAuto(false)
    throw new ServiceError('請先登入擁有者帳號', 401, 0)
  }
  if (!status.syncReady) throw new ServiceError('尚未設定 Notion 資料來源', 422, 0)
  const vault = await unlock(status)
  const done = await receipts(vault.scope)
  const local: (StudyEvent | Deck)[] = [
    ...(await readEvents()).filter(eligible),
    ...(await decks(vault)).filter((d) => d.share).map((d) => d.record),
  ]
  let pushed = 0,
    pulled = 0
  for (const record of local) {
    const key = ticket(record)
    if (done.has(key)) continue
    await api('private/sync', 'POST', record, signal)
    await acknowledge(vault.scope, key)
    pushed++
  }
  for (const bucket of ['sessions', 'articles', 'mistakes', 'corpus']) {
    let cursor: string | null = null
    const watermark = 'cangjie-owner-watermark-v2/' + vault.scope + '/' + bucket
    const since = localStorage.getItem(watermark)
    do {
      const params: URLSearchParams = new URLSearchParams({ bucket })
      if (cursor) params.set('cursor', cursor)
      if (since) params.set('since', since)
      const page: { records: (StudyEvent | Deck)[]; next: string | null; through?: string } =
        await api('private/sync?' + params, 'GET', undefined, signal)
      const studies: StudyEvent[] = []
      for (const r of page.records) {
        if (r.kind === 'corpus') await saveDeck(vault, r, true)
        else studies.push(r)
      }
      await saveRemoteStudies(vault, studies)
      for (const r of page.records)
        if (!done.has(ticket(r))) {
          await acknowledge(vault.scope, ticket(r))
          done.add(ticket(r))
          pulled++
        }
      if (page.through) localStorage.setItem(watermark, new Date(page.through).toISOString())
      cursor = page.next
    } while (cursor)
  }
  attempt = 0
  tell(
    '同步完成，送出 ' +
      pushed +
      ' 筆、合併 ' +
      pulled +
      ' 筆。' +
      new Date().toLocaleTimeString('zh-TW'),
  )
}
export function synchronize(): Promise<void> {
  if (!pending) {
    controller = new AbortController()
    const signal = controller.signal
    pending = sync(signal)
      .catch((e: unknown) => {
        if (signal.aborted) return
        const message = e instanceof Error ? e.message : '同步中斷'
        tell(message + '；已保留本機紀錄。')
        const retry = !(e instanceof ServiceError) || [429, 503, 502, 504].includes(e.status)
        if (autoEnabled() && retry && attempt < 5) {
          const delay =
            Math.max(e instanceof ServiceError ? e.wait : 0, 2 ** ++attempt) * 1000 +
            Math.random() * 500
          clearTimeout(retryTimer)
          retryTimer = setTimeout(() => {
            if (autoEnabled()) void synchronize()
          }, delay)
        }
      })
      .finally(() => {
        pending = undefined
        controller = undefined
      })
  }
  return pending
}
export function startOwnerSync() {
  let timer: ReturnType<typeof setTimeout> | undefined
  const schedule = () => {
    if (autoEnabled()) {
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (autoEnabled()) void synchronize()
      }, 800)
    }
  }
  const logout = (event: StorageEvent) => {
    if (event.key === 'cangjie-owner-logout') stopOwnerSync()
  }
  window.addEventListener('storage', logout)
  window.addEventListener('online', schedule)
  window.addEventListener('cangjie:studied', schedule)
  schedule()
  return () => {
    clearTimeout(timer)
    clearTimeout(retryTimer)
    window.removeEventListener('storage', logout)
    window.removeEventListener('online', schedule)
    window.removeEventListener('cangjie:studied', schedule)
  }
}
