import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ApiError,
  NOTION_VERSION,
  pull,
  push,
  sources,
  validate,
  winner,
} from '../worker/notion.mjs'
import { SyncCoordinator } from '../worker/index.mjs'
const env = {
  ...Object.fromEntries(Object.entries(sources).map(([bucket, key]) => [key, bucket])),
  NOTION_TOKEN: crypto.randomUUID(),
}
function fixture() {
  const pages = new Map(),
    cache = new Map()
  const storage = { get: (k) => cache.get(k), put: (k, v) => cache.set(k, v) }
  async function request(url, opt) {
    assert.equal(opt.headers['Notion-Version'], NOTION_VERSION)
    assert.equal(new URL(url).hostname, 'api.notion.com')
    const data = JSON.parse(opt.body)
    if (new URL(url).pathname.endsWith('/query')) {
      assert.equal(new URL(url).searchParams.get('filter_properties'), 'Body')
      const bucket = url.split('/').at(-2),
        id = data.filter?.title?.equals
      const candidates = [...pages.values()].filter(
        (p) => p.bucket === bucket && (!id || p.properties.Name.title[0].text.content === id),
      )
      return Response.json({ results: candidates, has_more: false, next_cursor: null })
    }
    if (opt.method === 'PATCH') {
      const page = pages.get(url.split('/').at(-1))
      page.properties = data.properties
      return Response.json(page)
    }
    const id = crypto.randomUUID(),
      page = { id, bucket: data.parent.data_source_id, properties: data.properties }
    pages.set(id, page)
    return Response.json(page)
  }
  return { pages, storage, request }
}
const sample = {
  id: crypto.randomUUID(),
  at: Date.now(),
  kind: 'session',
  payload: {
    lessonId: 'root',
    title: '虛構課程',
    mode: 'practice',
    elapsedMs: 1200,
    answers: [{ item: { id: 'root-a', glyph: '日', codes: ['a'] }, input: 'b', correct: false }],
  },
}
test('Notion session survives interrupted write acknowledgments; retry restores projections without duplicates', async () => {
  const { pages, storage, request } = fixture()
  let interrupted = false
  await assert.rejects(() =>
    push(env, storage, sample, async (url, opt) => {
      const res = await request(url, opt)
      if (url.endsWith('/pages') && !interrupted) {
        interrupted = true
        throw Error('lost response')
      }
      return res
    }),
  )
  await push(env, storage, sample, request)
  await push(env, storage, sample, request)
  assert.deepEqual(
    [...pages.values()].map((p) => p.bucket),
    ['sessions', 'progress', 'mistakes'],
  )
  assert.deepEqual((await pull(env, 'sessions', null, request)).records, [sample])
  assert.deepEqual((await pull(env, 'mistakes', null, request)).records, [])
  await assert.rejects(
    () =>
      push(env, storage, { ...sample, payload: { ...sample.payload, title: 'changed' } }, request),
    { status: 409 },
  )
})
test('article and manual bookmark have separate location; reviewed corpus deletion wins over offline stale copies', async () => {
  const { pages, storage, request } = fixture()
  const article = {
    ...sample,
    id: crypto.randomUUID(),
    payload: { ...sample.payload, mode: 'article' },
  }
  const bookmark = {
    id: crypto.randomUUID(),
    at: Date.now(),
    kind: 'bookmark',
    payload: { item: sample.payload.answers[0].item, active: true },
  }
  const deck = {
    id: 'deck-' + crypto.randomUUID(),
    kind: 'corpus',
    at: Date.now(),
    payload: { deleted: false, entries: [{ type: '字', text: '山', count: 1 }] },
  }
  await push(env, storage, article, request)
  await push(env, storage, bookmark, request)
  await push(env, storage, deck, request)
  const tomb = { ...deck, at: deck.at + 1, payload: { deleted: true, entries: [] } }
  await push(env, storage, tomb, request)
  await push(env, storage, deck, request)
  assert.deepEqual((await pull(env, 'articles', null, request)).records, [article])
  assert.deepEqual((await pull(env, 'mistakes', null, request)).records, [bookmark])
  assert.deepEqual((await pull(env, 'corpus', null, request)).records, [tomb])
  assert.equal(winner(tomb, deck), tomb)
  assert.equal(pages.size, 4)
  assert.throws(() => validate({ ...deck, payload: { ...deck.payload, raw: 'discard' } }), ApiError)
})
test('server relays Notion Retry-After and serializes competing device writes', async (t) => {
  const { request, storage, pages } = fixture()
  await assert.rejects(
    () =>
      push(
        env,
        storage,
        sample,
        async () => new Response(null, { status: 429, headers: { 'Retry-After': '7' } }),
      ),
    { status: 429, retryAfter: 7 },
  )
  t.mock.method(globalThis, 'fetch', request)
  const queue = new SyncCoordinator({ storage }, env)
  function incoming() {
    return new Request('https://example.test/api/private/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sample),
    })
  }
  const responses = await Promise.all([queue.fetch(incoming()), queue.fetch(incoming())])
  assert.deepEqual(
    responses.map((r) => r.status),
    [200, 200],
  )
  assert.equal(pages.size, 3)
})

test('incremental pull passes the cursor verbatim and checkpoints only a returned Notion edit time', async () => {
  const since = '2026-01-01T00:00:00.000Z',
    through = '2026-01-02T00:00:00.000Z',
    cursor = 'test-cursor+2/'
  const page = {
    last_edited_time: through,
    properties: { Body: { rich_text: [{ plain_text: JSON.stringify(sample) }] } },
  }
  const first = await pull(
    env,
    'sessions',
    null,
    async (url, opt) => {
      assert.equal(new URL(url).searchParams.get('filter_properties'), 'Body')
      const params = JSON.parse(opt.body)
      assert.deepEqual(params.filter, {
        timestamp: 'last_edited_time',
        last_edited_time: { on_or_after: since },
      })
      assert.deepEqual(params.sorts, [{ timestamp: 'last_edited_time', direction: 'ascending' }])
      return Response.json({ results: [page], has_more: true, next_cursor: cursor })
    },
    since,
  )
  assert.equal(first.next, cursor)
  assert.equal(first.through, through)
  const last = await pull(
    env,
    'sessions',
    first.next,
    async (_url, opt) => {
      assert.equal(JSON.parse(opt.body).start_cursor, cursor)
      return Response.json({ results: [], has_more: false, next_cursor: null })
    },
    since,
  )
  assert.deepEqual(last, { records: [], next: null, through: null })
})

test('private API validates custom-article exclusion, unknown payload, score consistency and oversized records', () => {
  assert.throws(
    () => validate({ ...sample, payload: { ...sample.payload, lessonId: 'custom-local-only' } }),
    { status: 400 },
  )
  assert.throws(
    () => validate({ ...sample, payload: { ...sample.payload, unknown: 'private raw' } }),
    { status: 400 },
  )
  const answer = sample.payload.answers[0]
  assert.throws(
    () =>
      validate({
        ...sample,
        payload: { ...sample.payload, answers: [{ ...answer, correct: true }] },
      }),
    { status: 400 },
  )
  assert.throws(
    () =>
      validate({ ...sample, payload: { ...sample.payload, answers: Array(4000).fill(answer) } }),
    { status: 413 },
  )
})
