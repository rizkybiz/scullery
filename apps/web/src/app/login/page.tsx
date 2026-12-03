import { ChevronDown } from 'lucide-react'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { Card } from '@/components/ui/card'
import GoogleButton from '@/components/GoogleButton.tsx'
import LoginForm from '@/components/LoginForm.tsx'
import { getSession } from '@/lib/auth/dal.ts'
import { googleClient } from '@/lib/auth/google.ts'
import { safeNext } from '@/lib/auth/redirect.ts'

// The sign-in page. The heading is part of the static shell; the form streams in behind
// <Suspense> because it depends on the URL (?next=) and on whether you are already in.
export default function LoginPage(props: PageProps<'/login'>) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <Card className="w-full max-w-sm gap-6 p-6 sm:p-8">
        <div className="space-y-1 text-center">
          <h1>Scullery</h1>
          <p className="text-sm text-muted-foreground">Sign in to your recipes.</p>
        </div>
        <Suspense fallback={<p className="text-center text-muted-foreground">Loading…</p>}>
          <LoginContent searchParams={props.searchParams} />
        </Suspense>
      </Card>
    </main>
  )
}

async function LoginContent({
  searchParams,
}: {
  searchParams: PageProps<'/login'>['searchParams']
}) {
  const params = await searchParams
  const requested = Array.isArray(params.next) ? params.next[0] : params.next
  const next = safeNext(requested)

  // Already signed in: nothing to do here.
  if (await getSession()) redirect(next)

  const problem = Array.isArray(params.error) ? params.error[0] : params.error
  return (
    <div className="grid gap-4">
      {problem && Object.hasOwn(PROBLEMS, problem) && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {PROBLEMS[problem]}
        </p>
      )}
      {googleClient() ? (
        <>
          <GoogleButton next={next} />
          <hr />
          {/* A native <details>, so folding needs no state or JavaScript. */}
          <details className="group">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
              Sign in with a local account
              <ChevronDown
                aria-hidden="true"
                className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <div className="pt-2">
              <LoginForm next={next} />
            </div>
          </details>
        </>
      ) : (
        <LoginForm next={next} />
      )}
    </div>
  )
}

// What ?error= may say, by the code the Google callback sends. Anything else shows nothing.
const PROBLEMS: Record<string, string> = {
  'not-allowed': 'That Google account is not on the list. Ask the admin to add it.',
  google: 'Google sign-in did not work. Try again.',
}
