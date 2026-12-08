import Link from 'next/link'
import { Suspense, type ReactNode } from 'react'
import ApiStatus from '@/components/ApiStatus.tsx'
import OpenRecipesStrip from '@/components/OpenRecipesStrip.tsx'
import SuePane, { SueButton } from '@/components/SuePane.tsx'
import TimersBar from '@/components/TimersBar.tsx'
import UserMenu from '@/components/UserMenu.tsx'
import { isSueEnabled } from '@/lib/utils.ts'

// The frame around every signed-in page: a header, the strip of open recipes and the current
// page. The wordmark leads back to the recipes, and the list there starts a new one.
//
// This is a Server Component: it runs on the server and ships no JavaScript of its own.
// `children` is the slot where Next renders whichever page matches the URL. The pieces that
// depend on the request (the API status and who is signed in) each
// sit in their own <Suspense>, so the frame itself stays part of the static shell.
export default function AppLayout({ children }: { children: ReactNode }) {
  const sue = isSueEnabled()
  const frame = (
    <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
      {/* --ring: the cobalt focus ring would not show on the cobalt rim. */}
      <header className="flex items-center gap-3 bg-header px-4 py-1 text-header-foreground [--ring:var(--header-foreground)]">
        <Link
          href="/recipes"
          className="inline-flex min-h-11 items-center font-display text-xl font-extrabold text-header-foreground lowercase no-underline hover:no-underline"
        >
          Scullery
        </Link>
        <div className="ml-auto flex items-center gap-2">
          {sue && <SueButton />}
          {/* The fallback holds the initial's place, so the header does not shift. */}
          <Suspense fallback={<span className="size-11" />}>
            <UserMenu />
          </Suspense>
        </div>
      </header>

      <OpenRecipesStrip />
      <TimersBar />

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">{children}</main>

      {/* Out of the way, at the end of every page: which API and which web build is running. */}
      <footer className="mx-auto w-full max-w-2xl px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <Suspense fallback={null}>
          <ApiStatus />
        </Suspense>
      </footer>
    </div>
  )
  if (!sue) return frame
  // The page and Sue's pane, side by side. The page's column takes whatever width is left.
  return (
    <div className="flex">
      {frame}
      <SuePane />
    </div>
  )
}
