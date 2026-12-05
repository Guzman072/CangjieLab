import { validEvent, canonical } from '../src/learning.ts'
export const NOTION_VERSION = '2026-12-01'
export const sources = {
  progress: 'NOTION_PROGRESS',
  sessions: 'NOTION_SESSIONS',
  mistakes: 'NOTION_MISTAKES',
  articles: 'NOTION_ARTICLES',
  corpus: 'NOTION_CORPUS',
}
export const ready = (env) =>
  Boolean(env.NOTION_TOKEN && Object.values(sources).every((key) => env[key]))
export class ApiError extends Error {
  constructor(status, message, retryAfter = 0) {
    super(message)
    this.status = status
    this.retryAfter = retryAfter
  }
}
const invalid = () => {
  throw new ApiError(400, '資料格式或容量不符')
}
const plain = (value) => value && typeof value === 'object' && !Array.isArray(value)
const only = (obj, keys) => Object.keys(obj).every((k) => keys.includes(k))
const safeId = (v) => typeof v === 'string' && /^[a-zA-Z0-9_.:-]{1,140}$/.test(v)
const short = (s, n) => typeof s === 'string' && s.length <= n
const timestamp = (n) => Number.isSafeInteger(n) && n > 0 && n <= Date.now() + 86400000
export function validate(record) {
  if (
    !plain(record) ||
    !only(record, ['id', 'kind', 'at', 'payload']) ||
    !safeId(record.id) ||
    !timestamp(record.at) ||
    !plain(record.payload)
  )
    invalid()
  const p = record.payload
  if (record.kind === 'corpus') {
    if (
      !/^deck-[\da-f-]{36}$/i.test(record.id) ||
      typeof p.deleted !== 'boolean' ||
      !Array.isArray(p.entries) ||
      p.entries.length > 150 ||
      (p.deleted && p.entries.length)
    )
      invalid()
    if (
      p.entries.some(
        (e) =>
          !plain(e) ||
          !['字', '詞', '句', '段'].includes(e.type) ||
          !/^[\p{Script=Han}]{1,80}$/u.test(e.text) ||
          !Number.isSafeInteger(e.count) ||
          e.count < 1,
      )
    )
      invalid()
    if (
      Object.keys(p).some((k) => !['deleted', 'entries'].includes(k)) ||
      p.entries.some((e) => Object.keys(e).some((k) => !['type', 'text', 'count'].includes(k)))
    )
      invalid()
  } else if (
    !validEvent(record) ||
    (record.kind === 'session' && record.payload.lessonId.startsWith('custom-'))
  )
    invalid()
  if (JSON.stringify(record).length > 150000) throw new ApiError(413, '單筆紀錄過大')
  return record
}
async function call(env, path, method, body, request) {
  const serialized = body === undefined ? undefined : JSON.stringify(body)
  if (serialized && new TextEncoder().encode(serialized).length > 490000)
    throw new ApiError(413, '單筆紀錄超過 Notion 容量限制')
  const res = await request('https://api.notion.com/v1/' + path, {
    method,
    redirect: 'error',
    headers: {
      Authorization: 'Bearer ' + env.NOTION_TOKEN,
      'Notion-Version': NOTION_VERSION,
      'Content-Type': 'application/json',
    },
    body: serialized,
  })
  if (!res.ok) {
    const retry = Number(res.headers.get('Retry-After')) || 2
    if ([429, 529].includes(res.status)) {
      const details = await res.json().catch(() => ({}))
      if (details.additional_data?.rate_limit_reason === 'public_api_request_blocked')
        throw new ApiError(422, 'Notion 已封鎖此連線，請在連線設定中查看狀態')
      throw new ApiError(429, 'Notion 要求稍後重試', retry)
    }
    if (res.status === 503 && path === 'pages' && method === 'POST') {
      const details = await res.json().catch(() => ({}))
      const id = details.additional_data?.committed_resource_id
      if (typeof id === 'string' && /^[\da-f-]{32,36}$/i.test(id))
        return call(env, 'pages/' + id + '?filter_properties=Body', 'GET', undefined, request)
    }
    throw new ApiError(
      res.status >= 500 ? 503 : 422,
      'Notion 拒絕了這次同步，請確認憑證、資料來源及欄位設定',
      res.status >= 500 ? retry : 0,
    )
  }
  return res.json()
}
const entriesOf = (page) =>
  JSON.parse(page.properties.Body.rich_text.map((t) => t.plain_text ?? t.text.content).join(''))
const textValue = (content) => ({ type: 'text', text: { content } })
function properties(id, at, record) {
  // Split by code point while keeping each rich-text field within 2,000 UTF-16 units.
  const chunks = []
  let chunk = ''
  for (const ch of JSON.stringify(record)) {
    if (chunk.length + ch.length > 1800) {
      chunks.push(textValue(chunk))
      chunk = ''
    }
    chunk += ch
  }
  chunks.push(textValue(chunk))
  return { Name: { title: [textValue(id)] }, At: { number: at }, Body: { rich_text: chunks } }
}
function projections(r) {
  if (r.kind === 'corpus') return [['corpus', r.id, r]]
  if (r.kind === 'bookmark') return [['mistakes', r.id, r]]
  const p = r.payload,
    wrong = p.answers.filter((a) => !a.correct)
  const result = [[p.mode === 'article' ? 'articles' : 'sessions', r.id, r]]
  if (p.mode !== 'article')
    result.push([
      'progress',
      r.id,
      {
        lessonId: p.lessonId,
        title: p.title,
        total: p.answers.length,
        correct: p.answers.length - wrong.length,
      },
    ])
  if (wrong.length)
    result.push(['mistakes', 'wrong-' + r.id, { id: r.id, misses: wrong.map((a) => a.item.id) }])
  return result
}
// A deck id names one immutable, reviewed import. Deletion wins on every device.
export function winner(old, next) {
  if (!old) return next
  if (old.kind === 'corpus' && next.kind === 'corpus') {
    if (old.payload.deleted) return old
    if (next.payload.deleted) return next
  }
  if (canonical(old) !== canonical(next))
    throw new ApiError(409, '同一識別碼已有不同內容，請檢查匯入備份')
  return old
}
export async function push(env, storage, value, request = fetch) {
  const record = validate(value)
  for (const [bucket, id, body] of projections(record)) {
    const cacheKey = env[sources[bucket]] + '/' + id
    let cached = await storage.get(cacheKey)
    // Save only page ids and redaction flags in Cloudflare. Notion holds the private material.
    if (!cached) {
      const found = await call(
        env,
        'data_sources/' + env[sources[bucket]] + '/query?filter_properties=Body',
        'POST',
        { page_size: 2, filter: { property: 'Name', title: { equals: id } } },
        request,
      )
      if (found.results.length > 1) throw new ApiError(409, 'Notion 出現重複識別碼')
      if (found.results[0]) {
        const page = found.results[0],
          existing = entriesOf(page)
        if (body.kind) winner(existing, body)
        cached = {
          id: page.id,
          deleted: existing.payload?.deleted === true,
          hash: await fingerprint(existing),
        }
        await storage.put(cacheKey, cached)
      }
    }
    const hash = await fingerprint(body)
    if (cached) {
      if (cached.deleted || cached.hash === hash) continue
      if (!(bucket === 'corpus' && body.payload.deleted))
        throw new ApiError(409, '同一識別碼已有不同內容')
    }
    const props = properties(id, record.at, body)
    const page = cached
      ? await call(env, 'pages/' + cached.id, 'PATCH', { properties: props }, request)
      : await call(
          env,
          'pages',
          'POST',
          {
            parent: { type: 'data_source_id', data_source_id: env[sources[bucket]] },
            properties: props,
          },
          request,
        )
    await storage.put(cacheKey, {
      id: page.id,
      deleted: bucket === 'corpus' && body.payload.deleted,
      hash,
    })
  }
}
async function fingerprint(value) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical(value)))
  return Array.from(new Uint8Array(bytes), (v) => v.toString(16).padStart(2, '0')).join('')
}
export async function pull(env, bucket, cursor, request = fetch, since = null) {
  if (
    !['sessions', 'articles', 'mistakes', 'corpus'].includes(bucket) ||
    (cursor && !short(cursor, 2048))
  )
    invalid()
  if (
    since &&
    (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(since) || !Number.isFinite(Date.parse(since)))
  )
    invalid()
  const body = {
    page_size: 10,
    sorts: [{ timestamp: 'last_edited_time', direction: 'ascending' }],
    ...(since
      ? { filter: { timestamp: 'last_edited_time', last_edited_time: { on_or_after: since } } }
      : {}),
    ...(cursor ? { start_cursor: cursor } : {}),
  }
  const page = await call(
    env,
    'data_sources/' + env[sources[bucket]] + '/query?filter_properties=Body',
    'POST',
    body,
    request,
  )
  return {
    records: page.results
      .map(entriesOf)
      .filter((r) => r.kind)
      .map(validate),
    next: page.has_more ? page.next_cursor : null,
    through: page.results.at(-1)?.last_edited_time || null,
  }
}
