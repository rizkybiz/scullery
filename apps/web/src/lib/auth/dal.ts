import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { cache } from 'react'
import { currentUser } from '@/lib/api/allowedUsers.ts'
import { authSecret, sessionCookie } from './cookie.ts'
import { allows, type Role } from './roles.ts'
import { verifySession, type Session } from './session.ts'

// The data access layer for sign-in: the one place server code asks "who is this?".
//
// The proxy also checks the cookie, but only as a quick first gate. It is not a security
// boundary: a Server Action can be called directly, so every action and every component that
// touches data asks here, itself. Nothing in this file trusts anything but the signed cookie.

// getSession reads and verifies the cookie. `cache` makes it run once per request however
// many components ask. It reads request data, so callers sit inside <Suspense>.
//
// Checking expiry reads the clock. With Cache Components, Next can prerender with cookies
// available (a runtime prefetch) but still refuses the current time there, and logged
// "unstable value `new Date()`" on every page. connection() says this needs a real
// request, so the clock is read only then.
export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(sessionCookie().name)?.value
  if (!token) return null
  await connection()
  return verifySession(token, authSecret())
})

// requireSession is for code that must not run without someone signed in. redirect()
// works by throwing, so a caller never continues without a session, and it must not be
// called inside a try/catch.
export async function requireSession(): Promise<Session> {
  const session = await getSession()
  if (!session) redirect('/login')
  return session
}

// requireWriter is for pages that exist only to change something (new, edit). Like other page
// views it goes by the role in the cookie; the actions behind them check again.
export async function requireWriter(): Promise<Session> {
  const session = await requireSession()
  if (!allows(session.role, 'write')) redirect('/recipes')
  return session
}

// mayNow asks whether someone may do something as things stand, for anything that changes data
// or manages users: a revoke or a demotion then applies at once, not when the cookie expires.
// A Google sign-in is looked up on the API's list; the password accounts have fixed roles. If
// the list cannot be read, the answer is no.
export async function mayNow(session: Session, needed: Role): Promise<boolean> {
  if (session.provider === 'password') return allows(session.role, needed)
  try {
    const user = await currentUser(session.name)
    return user !== null && allows(user.role, needed)
  } catch (error) {
    console.error('Could not check access', error)
    return false
  }
}

// requireAdmin is requireSession for managing users. Someone signed in without the right is
// sent to their recipes; like requireSession, it must not be inside a try/catch.
export async function requireAdmin(): Promise<Session> {
  const session = await requireSession()
  if (!(await mayNow(session, 'admin'))) redirect('/recipes')
  return session
}
