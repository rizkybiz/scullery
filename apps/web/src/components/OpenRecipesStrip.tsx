'use client'

import { X } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Suspense, useEffect, useRef, type MouseEvent } from 'react'
import { closeRecipe, useOpenRecipes } from '@/lib/openRecipes.ts'
import { cn } from '@/lib/utils'

// The open recipes, as tabs under the header: tap one to switch to it, × to close it. It sticks
// to the top of the screen, so switching does not mean scrolling back up a long recipe. With
// nothing open it takes no room.
//
// Reading the path (usePathname) is request-time data, so with Cache Components it needs
// <Suspense>.
export default function OpenRecipesStrip() {
  return (
    <Suspense fallback={null}>
      <Strip />
    </Suspense>
  )
}

function Strip() {
  const open = useOpenRecipes()
  const pathname = usePathname()
  const router = useRouter()
  const current = useRef<HTMLLIElement>(null)

  // On a narrow screen the strip scrolls sideways: keep the current recipe's tab in sight.
  useEffect(() => {
    current.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [pathname, open.length])

  if (open.length === 0) return null

  function close(index: number, event: MouseEvent<HTMLButtonElement>) {
    const { id } = open[index]!
    const neighbour = open[index + 1] ?? open[index - 1]
    // From the keyboard (a click with no pointer presses), move to the neighbouring tab, so
    // focus is not lost with the button that is about to go.
    if (event.detail === 0) {
      const item = event.currentTarget.closest('li')
      const beside = item?.nextElementSibling ?? item?.previousElementSibling
      beside?.querySelector('a')?.focus()
    }
    closeRecipe(id)
    // Closing the recipe on screen shows its neighbour. Elsewhere (including while editing it)
    // only the tab goes.
    if (pathname === `/recipes/${id}`) {
      router.push(neighbour ? `/recipes/${neighbour.id}` : '/recipes')
    }
  }

  return (
    <nav
      aria-label="Open recipes"
      className="sticky top-0 z-10 bg-header text-header-foreground [--ring:var(--header-foreground)]"
    >
      <ul className="flex gap-1.5 overflow-x-auto px-4 pt-1">
        {open.map((recipe, index) => {
          const href = `/recipes/${recipe.id}`
          const here = pathname === href || pathname.startsWith(`${href}/`)
          return (
            <li
              key={recipe.id}
              ref={here ? current : undefined}
              className={cn(
                // The current tab is cut from the page below it; the others sit back on the rim.
                'flex shrink-0 items-center rounded-t-lg bg-header-tab',
                here && 'bg-background text-foreground [--ring:var(--foreground)]',
              )}
            >
              <Link
                href={href}
                aria-current={here ? 'page' : undefined}
                className="flex min-h-11 max-w-48 items-center rounded-tl-lg pl-3 text-sm font-medium text-inherit no-underline hover:no-underline focus-visible:-outline-offset-2"
              >
                <span className="truncate">{recipe.title}</span>
              </Link>
              <button
                type="button"
                aria-label={`Close ${recipe.title}`}
                onClick={(event) => close(index, event)}
                className="inline-flex size-11 cursor-pointer items-center justify-center rounded-tr-lg opacity-80 hover:opacity-100 focus-visible:-outline-offset-2"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
