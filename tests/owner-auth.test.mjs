import test from 'node:test'
import assert from 'node:assert/strict'
import { b64, finishLogin, localKey, session, startLogin, verifyGoogle } from '../worker/auth.mjs'
import worker from '../worker/index.mjs'

const origin = 'https://cangjie.example'
function env() {
  return {
    APP_ORIGIN: origin,
    GOOGLE_CLIENT_ID: 'test-client',
    GOOGLE_CLIENT_SECRET: crypto.randomUUID(),
    SESSION_SECRET: crypto.randomUUID(),
    OWNER_GOOGLE_SUB: 'synthetic-owner',
  }
}
const bytes = (s) => new TextEncoder().encode(s)
const pair = await crypto.subtle.generateKey(
  {
    name: 'RSASSA-PKCS1-v1_5',
    modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]),
    hash: 'SHA-256',
  },
  true,
  ['verify', 'sign'],
)
const jwk = {
  ...(await crypto.subtle.exportKey('jwk', pair.publicKey)),
  kid: 'fixture',
  alg: 'RS256',
  use: 'sig',
}
const jwks = async () => Response.json({ keys: [jwk] })
async function token(claims) {
  const input =
    b64(bytes(JSON.stringify({ alg: 'RS256', kid: 'fixture' }))) +
    '.' +
    b64(bytes(JSON.stringify(claims)))
  return (
    input + '.' + b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, bytes(input)))
  )
}
function claims(e, nonce) {
  const now = Math.floor(Date.now() / 1000)
  return {
    iss: 'https://accounts.google.com',
    aud: e.GOOGLE_CLIENT_ID,
    sub: e.OWNER_GOOGLE_SUB,
    exp: now + 600,
    iat: now,
    nonce,
  }
}
async function login(e) {
  const step = await startLogin(e),
    params = new URL(step.location).searchParams
  const req = new Request(origin + '/api/auth/callback?code=test&state=' + params.get('state'), {
    headers: { Cookie: step.cookies[0].split(';')[0] },
  })
  const result = await finishLogin(req, e, async (url, init) => {
    if (url.includes('/certs')) return jwks()
    assert.equal(url, 'https://oauth2.googleapis.com/token')
    const actual = b64(await crypto.subtle.digest('SHA-256', bytes(init.body.get('code_verifier'))))
    assert.equal(actual, params.get('code_challenge'))
    return Response.json({ id_token: await token(claims(e, params.get('nonce'))) })
  })
  assert.equal(result.location, origin + '/#/owner')
  assert.match(result.cookies[1], /HttpOnly; Secure; SameSite=Lax/)
  return result.cookies[1].split(';')[0]
}
test('OIDC callback binds signed state, nonce, PKCE, verified RS256, owner and expiring session', async () => {
  const e = env(),
    cookie = await login(e)
  assert.equal(
    (await session(new Request(origin, { headers: { Cookie: cookie } }), e)).sub,
    e.OWNER_GOOGLE_SUB,
  )
  assert.equal(
    await session(new Request(origin, { headers: { Cookie: cookie } }), {
      ...e,
      OWNER_GOOGLE_SUB: 'different',
    }),
    null,
  )
  await assert.rejects(() =>
    finishLogin(new Request(origin + '/api/auth/callback?code=test'), e, jwks),
  )
  assert.notEqual(await localKey(e, 'one'), await localKey(e, 'two'))
})
test('owner token rejects mismatched issuer, audience, azp, expiry, nonce, subject and signature', async () => {
  const e = env(),
    base = claims(e, 'bound')
  for (const diff of [
    { iss: 'different' },
    { aud: 'different' },
    { azp: 'different' },
    { exp: 1 },
    { exp: null },
    { nonce: 'different' },
    { sub: 'different' },
    { iat: base.iat + 601 },
  ]) {
    const jwt = await token({ ...base, ...diff })
    await assert.rejects(() => verifyGoogle(jwt, e, 'bound', jwks))
  }
  const valid = await token(base)
  await assert.rejects(() =>
    verifyGoogle(valid.split('.').slice(0, 2).join('.') + '.AA', e, 'bound', jwks),
  )
})
test('all private resources require a valid session and private write requests require a matching origin', async () => {
  const e = env(),
    cookie = await login(e)
  for (const path of ['/api/private/key', '/api/private/sync', '/api/auth/logout']) {
    const res = await worker.fetch(new Request(origin + path, { method: 'POST' }), e)
    assert.equal(res.status, 401)
    assert.match(res.headers.get('Cache-Control'), /no-store/)
    assert.equal(
      (
        await worker.fetch(
          new Request(origin + path, { method: 'POST', headers: { Cookie: cookie } }),
          e,
        )
      ).status,
      403,
    )
  }
  const req = new Request(origin + '/api/private/key', {
    method: 'POST',
    headers: { Cookie: cookie, Origin: origin, 'X-Cangjie-Request': '1' },
  })
  const response = await worker.fetch(req, e)
  assert.equal(response.status, 200)
  assert.equal((await response.json()).key.length, 43)
  assert.equal(
    (
      await worker.fetch(
        new Request(origin + '/api/private/sync', { headers: { Cookie: cookie } }),
        e,
      )
    ).status,
    503,
  )
  assert.equal((await worker.fetch(new Request(origin + '/api/auth/login'), {})).status, 503)
})
