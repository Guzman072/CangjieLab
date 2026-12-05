import type { Deck } from './corpus'
import { validEvent, ordered, type StudyEvent } from '../learning'
import { readEvents } from '../store'

type Sealed = {
  id: string
  deleted: boolean
  share: boolean
  iv: Uint8Array<ArrayBuffer>
  bytes: ArrayBuffer
}
type Message = { error?: string }
export class ServiceError extends Error {
  status: number
  wait: number
  constructor(message: string, status: number, wait: number) {
    super(message)
    this.status = status
    this.wait = wait
  }
}
export async function api<T>(
  path: string,
  method = 'GET',
  value?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch('/api/' + path, {
    method,
    signal,
    credentials: 'same-origin',
    cache: 'no-store',
    headers:
      method === 'POST' ? { 'Content-Type': 'application/json', 'X-Cangjie-Request': '1' } : {},
    body: value === undefined ? undefined : JSON.stringify(value),
  })
  if (!res.ok) {
    const msg: Message = await res.json().catch(() => ({}))
    throw new ServiceError(
      msg.error || '無法連線到私人服務',
      res.status,
      Number(res.headers.get('Retry-After') || 0),
    )
  }
  return res.json() as Promise<T>
}
export type Status = { configured: boolean; owner: boolean; syncReady: boolean; expires?: number }
export type Vault = { key: CryptoKey; scope: string; expires: number }
let openDB: Promise<IDBDatabase> | undefined
function db() {
  if (!openDB)
    openDB = new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('cangjielab-owner-v1', 2)
      req.onupgradeneeded = () => {
        for (const name of ['decks', 'studies'])
          if (!req.result.objectStoreNames.contains(name))
            req.result.createObjectStore(name, { keyPath: 'id' })
        if (!req.result.objectStoreNames.contains('receipts'))
          req.result.createObjectStore('receipts')
      }
      req.onerror = () => {
        openDB = undefined
        reject(req.error)
      }
      req.onsuccess = () => {
        req.result.onversionchange = () => {
          req.result.close()
          openDB = undefined
        }
        resolve(req.result)
      }
    })
  return openDB
}
async function transaction<T>(
  storeName: string,
  mode: IDBTransactionMode,
  action: (s: IDBObjectStore, set: (v: T) => void) => void,
) {
  const database = await db()
  return new Promise<T>((resolve, reject) => {
    const tx = database.transaction(storeName, mode)
    let result: T
    tx.oncomplete = () => resolve(result)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
    action(tx.objectStore(storeName), (v) => {
      result = v
    })
  })
}
export async function unlock(status: Status): Promise<Vault> {
  if (!status.owner || !status.expires) throw Error('請重新登入')
  const { key } = await api<{ key: string }>('private/key', 'POST')
  const bytes = Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
    c.charCodeAt(0),
  )
  const scope = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('')
  return {
    scope,
    key: await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']),
    expires: status.expires,
  }
}
function active(v: Vault) {
  if (Date.now() >= v.expires * 1000) throw Error('登入已到期，請重新登入')
}
type Ciphertext = Pick<Sealed, 'id' | 'iv' | 'bytes'>
async function encrypt(v: Vault, id: string, record: StudyEvent | Deck): Promise<Ciphertext> {
  active(v)
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const bytes = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(id) },
    v.key,
    new TextEncoder().encode(JSON.stringify(record)),
  )
  return { id, iv, bytes }
}
async function decrypt<T>(v: Vault, row: Ciphertext): Promise<T> {
  active(v)
  const value = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: row.iv, additionalData: new TextEncoder().encode(row.id) },
    v.key,
    row.bytes,
  )
  return JSON.parse(new TextDecoder().decode(value)) as T
}
export async function saveRemoteStudies(v: Vault, events: StudyEvent[]) {
  if (!events.length) return
  if (!events.every(validEvent)) throw Error('遠端紀錄格式不符')
  const rows = await Promise.all(events.map((e) => encrypt(v, v.scope + '/study/' + e.id, e)))
  await transaction<void>('studies', 'readwrite', (s) => {
    for (const row of rows) s.put(row)
  })
}
export async function ownerStudies(v: Vault): Promise<StudyEvent[]> {
  const [local, remote] = await Promise.all([
    readEvents(),
    transaction<Ciphertext[]>('studies', 'readonly', (s, set) => {
      const req = s.getAll(IDBKeyRange.bound(v.scope + '/study/', v.scope + '/study/\uffff'))
      req.onsuccess = () => set(req.result)
    }),
  ])
  const union = new Map(local.map((e) => [e.id, e]))
  for (const event of await Promise.all(remote.map((row) => decrypt<StudyEvent>(v, row))))
    if (!union.has(event.id)) union.set(event.id, event)
  return ordered([...union.values()])
}
export async function decks(v: Vault): Promise<{ record: Deck; share: boolean }[]> {
  active(v)
  const rows = await transaction<Sealed[]>('decks', 'readonly', (s, set) => {
    const req = s.getAll(IDBKeyRange.bound(v.scope + '/', v.scope + '/\uffff'))
    req.onsuccess = () => set(req.result)
  })
  return Promise.all(
    rows.map(async (row) => {
      return { record: await decrypt<Deck>(v, row), share: row.share }
    }),
  )
}
export async function saveDeck(v: Vault, record: Deck, share: boolean) {
  active(v)
  const sealed = await encrypt(v, v.scope + '/' + record.id, record)
  await transaction<void>('decks', 'readwrite', (s) => {
    const old = s.get(sealed.id)
    old.onsuccess = () => {
      const previous = old.result as Sealed | undefined
      if (
        !previous ||
        (!previous.deleted && (record.payload.deleted || (share && !previous.share)))
      )
        s.put({
          ...sealed,
          share: share || Boolean(previous?.share),
          deleted: record.payload.deleted,
        })
    }
  })
}
export async function receipts(scope: string): Promise<Set<string>> {
  const result = await transaction<IDBValidKey[]>('receipts', 'readonly', (s, set) => {
    const req = s.getAllKeys(IDBKeyRange.bound(scope + '/', scope + '/\uffff'))
    req.onsuccess = () => set(req.result)
  })
  return new Set(result.map((key) => String(key).slice(scope.length + 1)))
}
export async function acknowledge(scope: string, id: string) {
  await transaction<void>('receipts', 'readwrite', (s) => {
    s.put(true, scope + '/' + id)
  })
}
