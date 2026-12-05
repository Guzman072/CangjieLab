import { clearSession, configured, finishLogin, localKey, session, startLogin } from './auth.mjs'
import { ApiError, pull, push, ready } from './notion.mjs'

const protection = {
  'Cache-Control': 'private, no-store, max-age=0',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  Vary: 'Cookie',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
}
function json(body, status = 200, extra = {}) {
  return Response.json(body, { status, headers: { ...protection, ...extra } })
}
function redirect(result) {
  const headers = new Headers({ ...protection, Location: result.location })
  for (const value of result.cookies) headers.append('Set-Cookie', value)
  return new Response(null, { status: 303, headers })
}
function failure(error) {
  if (error instanceof ApiError)
    return json(
      { error: error.message },
      error.status,
      error.retryAfter ? { 'Retry-After': String(error.retryAfter) } : {},
    )
  return json({ error: '同步服務暫時無法使用' }, 503)
}
async function parse(request) {
  if (!(request.headers.get('Content-Type') || '').startsWith('application/json'))
    throw new ApiError(415, '需要 JSON 資料')
  const limit = 650000
  if (Number(request.headers.get('Content-Length')) > limit) throw new ApiError(413, '資料過大')
  const reader = request.body?.getReader()
  if (!reader) throw new ApiError(400, '需要資料')
  let size = 0,
    text = ''
  const decoder = new TextDecoder()
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    size += value.length
    if (size > limit) {
      await reader.cancel()
      throw new ApiError(413, '資料過大')
    }
    text += decoder.decode(value, { stream: true })
  }
  try {
    return JSON.parse(text + decoder.decode())
  } catch {
    throw new ApiError(400, 'JSON 格式不符')
  }
}
export class SyncCoordinator {
  constructor(state, env) {
    this.storage = state.storage
    this.env = env
    this.pending = Promise.resolve()
  }
  async fetch(request) {
    // Serialize concurrent devices for the owner across query/create/recovery.
    const operation = this.pending.then(async () => {
      const url = new URL(request.url)
      const cooldown = (await this.storage.get('notion-retry-at')) || 0
      if (cooldown > Date.now())
        throw new ApiError(429, 'Notion 要求稍後重試', Math.ceil((cooldown - Date.now()) / 1000))
      try {
        if (request.method === 'GET')
          return json(
            await pull(
              this.env,
              url.searchParams.get('bucket'),
              url.searchParams.get('cursor'),
              fetch,
              url.searchParams.get('since'),
            ),
          )
        await push(this.env, this.storage, await parse(request))
        return json({ ok: true })
      } catch (error) {
        if (error instanceof ApiError && error.retryAfter)
          await this.storage.put('notion-retry-at', Date.now() + error.retryAfter * 1000)
        throw error
      }
    })
    this.pending = operation.catch(() => {})
    try {
      return await operation
    } catch (error) {
      return failure(error)
    }
  }
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url),
      path = url.pathname,
      method = request.method
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(request)
    if (path === '/api/auth/status' && method === 'GET') {
      const owner = await session(request, env)
      return json({
        configured: configured(env),
        owner: Boolean(owner),
        syncReady: Boolean(owner && ready(env)),
        expires: owner?.exp,
      })
    }
    if (path === '/api/auth/login' && method === 'GET') {
      if (!configured(env)) return json({ error: '擁有者登入尚未設定' }, 503)
      return redirect(await startLogin(env))
    }
    if (path === '/api/auth/callback' && method === 'GET') {
      try {
        if (!configured(env)) throw Error()
        return redirect(await finishLogin(request, env))
      } catch {
        return json({ error: '登入驗證未通過，請回到私人專區重新登入' }, 403)
      }
    }
    const owner = await session(request, env)
    if (!owner) return json({ error: '需要擁有者登入' }, 401)
    if (
      method !== 'GET' &&
      (request.headers.get('Origin') !== env.APP_ORIGIN ||
        request.headers.get('X-Cangjie-Request') !== '1')
    )
      return json({ error: '來源驗證失敗' }, 403)
    if (path === '/api/auth/logout' && method === 'POST')
      return json({ ok: true }, 200, { 'Set-Cookie': clearSession() })
    if (path === '/api/private/key' && method === 'POST')
      return json({ key: await localKey(env, owner.sub) })
    if (path === '/api/private/sync' && ['GET', 'POST'].includes(method)) {
      if (!ready(env) || !env.SYNC) return json({ error: 'Notion 私人資料來源尚未設定' }, 503)
      return env.SYNC.get(env.SYNC.idFromName(owner.sub)).fetch(request)
    }
    return json({ error: '找不到此端點' }, 404)
  },
}
