// Only call Google's pinned endpoints. No URL from a token is fetched.
const encoder = new TextEncoder()
const decoder = new TextDecoder()
const now = () => Math.floor(Date.now() / 1000)
export const b64 = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
const unb64 = (str) =>
  Uint8Array.from(atob(str.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
const jsonPart = (str) => JSON.parse(decoder.decode(unb64(str)))
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)))
const hmacKey = (env) =>
  crypto.subtle.importKey(
    'raw',
    encoder.encode(env.SESSION_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  )
export async function localKey(env, sub) {
  return b64(
    await crypto.subtle.sign('HMAC', await hmacKey(env), encoder.encode('local-corpus/v1/' + sub)),
  )
}
const sessionCookie = '__Host-cj-session'
const flowCookie = '__Host-cj-oidc'
const cookie = (name, value, seconds) =>
  name + '=' + value + '; Path=/; Max-Age=' + seconds + '; HttpOnly; Secure; SameSite=Lax'
export const clearSession = () => cookie(sessionCookie, '', 0)
const getCookie = (req, name) =>
  (req.headers.get('Cookie') || '')
    .split(/;\s*/)
    .find((s) => s.startsWith(name + '='))
    ?.slice(name.length + 1)
export function configured(env) {
  return Boolean(
    env.GOOGLE_CLIENT_ID &&
    env.GOOGLE_CLIENT_SECRET &&
    env.OWNER_GOOGLE_SUB &&
    env.SESSION_SECRET?.length >= 32 &&
    env.APP_ORIGIN,
  )
}
async function signed(env, purpose, fields, seconds) {
  const body = b64(encoder.encode(JSON.stringify({ purpose, ...fields, exp: now() + seconds })))
  const mac = await crypto.subtle.sign('HMAC', await hmacKey(env), encoder.encode(body))
  return body + '.' + b64(mac)
}
async function check(env, token, purpose) {
  try {
    if (!token || token.length > 4096) return null
    const [body, mac, extra] = token.split('.')
    if (
      extra !== undefined ||
      !(await crypto.subtle.verify('HMAC', await hmacKey(env), unb64(mac), encoder.encode(body)))
    )
      return null
    const value = jsonPart(body)
    return value.purpose === purpose && value.exp > now() ? value : null
  } catch {
    return null
  }
}
export async function session(req, env) {
  if (!configured(env)) return null
  const value = await check(env, getCookie(req, sessionCookie), 'session')
  return value?.sub === env.OWNER_GOOGLE_SUB ? value : null
}
const callback = (env) => env.APP_ORIGIN + '/api/auth/callback'
export async function startLogin(env) {
  const state = random(),
    nonce = random(),
    verifier = random()
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  url.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: callback(env),
    response_type: 'code',
    scope: 'openid',
    state,
    nonce,
    code_challenge_method: 'S256',
    code_challenge: b64(await crypto.subtle.digest('SHA-256', encoder.encode(verifier))),
  }).toString()
  return {
    location: url.href,
    cookies: [cookie(flowCookie, await signed(env, 'flow', { state, nonce, verifier }, 600), 600)],
  }
}
export async function verifyGoogle(token, env, nonce, request = fetch) {
  if (typeof token !== 'string' || token.length > 16384) throw Error('token')
  const parts = token.split('.')
  if (parts.length !== 3) throw Error('token')
  const [header, claims] = parts.slice(0, 2).map(jsonPart)
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') throw Error('algorithm')
  const result = await request('https://www.googleapis.com/oauth2/v3/certs', { redirect: 'error' })
  if (!result.ok) throw Error('keys')
  const { keys } = await result.json()
  const jwk = keys.find(
    (key) =>
      key.kid === header.kid &&
      key.kty === 'RSA' &&
      (!key.use || key.use === 'sig') &&
      (!key.alg || key.alg === 'RS256'),
  )
  if (!jwk) throw Error('key')
  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  )
  if (
    !(await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      unb64(parts[2]),
      encoder.encode(parts[0] + '.' + parts[1]),
    ))
  )
    throw Error('signature')
  if (
    !['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss) ||
    claims.aud !== env.GOOGLE_CLIENT_ID ||
    (claims.azp !== undefined && claims.azp !== env.GOOGLE_CLIENT_ID) ||
    !Number.isFinite(claims.exp) ||
    claims.exp <= now() ||
    !Number.isFinite(claims.iat) ||
    claims.iat > now() + 60 ||
    claims.nonce !== nonce ||
    !nonce ||
    claims.sub !== env.OWNER_GOOGLE_SUB
  )
    throw Error('claims')
  return claims.sub
}
export async function finishLogin(req, env, request = fetch) {
  const url = new URL(req.url)
  const flow = await check(env, getCookie(req, flowCookie), 'flow')
  if (!flow || url.searchParams.get('state') !== flow.state || !url.searchParams.get('code'))
    throw Error('state')
  const response = await request('https://oauth2.googleapis.com/token', {
    method: 'POST',
    redirect: 'error',
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code: url.searchParams.get('code'),
      redirect_uri: callback(env),
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      code_verifier: flow.verifier,
    }),
  })
  if (!response.ok) throw Error('exchange')
  const sub = await verifyGoogle((await response.json()).id_token, env, flow.nonce, request)
  return {
    location: env.APP_ORIGIN + '/#/owner',
    cookies: [
      cookie(flowCookie, '', 0),
      cookie(sessionCookie, await signed(env, 'session', { sub }, 3600), 3600),
    ],
  }
}
