import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'
import { authSecret, googleLoginCookie } from '@/lib/auth/cookie.ts'
import { googleClient, startGoogleLogin } from '@/lib/auth/google.ts'
import { safeNext } from '@/lib/auth/redirect.ts'

// "Continue with Google" lands here. It remembers the attempt in a short-lived cookie, then
// sends the browser to Google. Everything that happens after is in ./callback/route.ts.
export async function GET(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url)
  if (!googleClient()) return NextResponse.redirect(new URL('/login', origin))

  const { url, cookie } = await startGoogleLogin(
    process.env,
    origin,
    safeNext(searchParams.get('next')),
    authSecret(),
  )
  const attempt = googleLoginCookie()
  ;(await cookies()).set(attempt.name, cookie, attempt.options)
  return NextResponse.redirect(url)
}
