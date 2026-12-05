import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'
import { audit } from '@/lib/audit.ts'
import { authSecret, googleLoginCookie, sessionCookie } from '@/lib/auth/cookie.ts'
import { finishGoogleLogin } from '@/lib/auth/google.ts'
import { safeNext } from '@/lib/auth/redirect.ts'
import { signSession } from '@/lib/auth/session.ts'
import { recordSignIn } from '@/lib/api/allowedUsers.ts'

// Where Google sends the browser back to. Three things must hold before a session is set:
// Google vouches for the person (finishGoogleLogin), the admin has put their email on the
// allowed list, and the list's pinned Google id for that email is this one (recordSignIn).
// Every failure goes back to the login page with a reason code that says no more than needed.
export async function GET(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url)
  const store = await cookies()
  const attempt = googleLoginCookie()
  const back = (error: 'google' | 'not-allowed') =>
    NextResponse.redirect(new URL(`/login?error=${error}`, origin))

  const identity = await finishGoogleLogin(
    process.env,
    origin,
    authSecret(),
    store.get(attempt.name)?.value,
    { code: searchParams.get('code'), state: searchParams.get('state') },
  )
  // One use only, whatever happened.
  store.delete({ name: attempt.name, path: attempt.options.path })
  if (!identity) {
    audit('login.failed', { provider: 'google', reason: 'google-check-failed' })
    return back('google')
  }

  let allowed
  try {
    allowed = await recordSignIn(identity.email, identity.sub)
  } catch {
    audit('login.failed', { provider: 'google', reason: 'api-unavailable' })
    return back('google')
  }
  if (!allowed) {
    audit('login.failed', { provider: 'google', reason: 'not-allowed', user: identity.email })
    return back('not-allowed')
  }

  const session = sessionCookie()
  const token = await signSession(
    { name: allowed.email, provider: 'google', role: allowed.role },
    authSecret(),
  )
  store.set(session.name, token, session.options)
  audit('login.succeeded', { provider: 'google', user: allowed.email })
  return NextResponse.redirect(new URL(safeNext(identity.next), origin))
}
