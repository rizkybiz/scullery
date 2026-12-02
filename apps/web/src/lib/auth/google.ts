// "Continue with Google": the OpenID Connect authorization-code flow with PKCE, by hand.
//
//   1. startGoogleLogin   builds the Google URL and the signed cookie that remembers this attempt
//   2. (Google signs the person in and sends the browser back with ?code=...&state=...)
//   3. finishGoogleLogin  checks the cookie, swaps the code for an ID token, verifies the token
//
// Whether the person may come in is not decided here: the caller asks the API's allowed list.
// Plain logic over fetch and jose, with the environment passed in, so it can be tested.
import { jwtVerify, createRemoteJWKSet, SignJWT } from 'jose'
import { keyFrom } from './session.ts'

type Env = Record<string, string | undefined>

const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const KEYS_URL = 'https://www.googleapis.com/oauth2/v3/certs'
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com']

export const GOOGLE_CALLBACK_PATH = '/login/google/callback'

// The Google OAuth client from the environment, or null when Google sign-in is not set up
// (the login page then hides the button). Both values or neither.
export function googleClient(env: Env = process.env) {
  const id = env['GOOGLE_CLIENT_ID']
  const secret = env['GOOGLE_CLIENT_SECRET']
  return id && secret ? { id, secret } : null
}

function random(bytes = 32): string {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(bytes))).toString('base64url')
}

// What the cookie carries between the two steps. `verifier` is the PKCE secret: Google gets
// only its hash at the start, so a stolen code is useless without it.
type Attempt = { state: string; nonce: string; verifier: string; next: string }

// Step 1. Returns where to send the browser, and the signed token for the cookie.
export async function startGoogleLogin(
  env: Env,
  origin: string,
  next: string,
  secret: string,
): Promise<{ url: string; cookie: string }> {
  const client = googleClient(env)
  if (!client) throw new Error('Google sign-in is not configured.')
  const attempt: Attempt = { state: random(), nonce: random(), verifier: random(), next }
  const challenge = Buffer.from(
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(attempt.verifier)),
  ).toString('base64url')

  const url = new URL(AUTHORIZE_URL)
  url.search = new URLSearchParams({
    client_id: client.id,
    redirect_uri: origin + GOOGLE_CALLBACK_PATH,
    response_type: 'code',
    scope: 'openid email',
    state: attempt.state,
    nonce: attempt.nonce,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  }).toString()

  const cookie = await new SignJWT({ ...attempt })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('10m')
    .sign(keyFrom(secret))
  return { url: url.toString(), cookie }
}

export type GoogleIdentity = { email: string; sub: string; next: string }

// Step 3. Returns who Google says the person is, or null for anything wrong: a missing,
// expired or tampered cookie, a state that does not match, a refused code, an ID token that
// does not verify, or an email Google has not verified. Never throws on bad input.
export async function finishGoogleLogin(
  env: Env,
  origin: string,
  secret: string,
  cookie: string | undefined,
  params: { code: string | null; state: string | null },
): Promise<GoogleIdentity | null> {
  const client = googleClient(env)
  if (!client || !cookie || !params.code || !params.state) return null
  try {
    const { payload } = await jwtVerify(cookie, keyFrom(secret), { algorithms: ['HS256'] })
    const attempt = payload as unknown as Attempt
    if (attempt.state !== params.state) return null

    const response = await fetch(TOKEN_URL, {
      method: 'POST',
      body: new URLSearchParams({
        client_id: client.id,
        client_secret: client.secret,
        code: params.code,
        code_verifier: attempt.verifier,
        grant_type: 'authorization_code',
        redirect_uri: origin + GOOGLE_CALLBACK_PATH,
      }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) return null
    const { id_token } = (await response.json()) as { id_token?: string }
    if (!id_token) return null

    const { payload: claims } = await jwtVerify(id_token, googleKeys(), {
      issuer: ISSUERS,
      audience: client.id,
    })
    if (claims.nonce !== attempt.nonce || claims.email_verified !== true) return null
    if (typeof claims.email !== 'string' || typeof claims.sub !== 'string') return null
    return { email: claims.email.toLowerCase(), sub: claims.sub, next: attempt.next }
  } catch {
    return null
  }
}

// Google's public keys, fetched on first use and cached by jose (it refetches when Google
// rotates them).
let keys: ReturnType<typeof createRemoteJWKSet> | undefined
function googleKeys() {
  return (keys ??= createRemoteJWKSet(new URL(KEYS_URL)))
}
