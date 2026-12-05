'use client'

import { ChefHat, X } from 'lucide-react'
import { useSyncExternalStore, type CSSProperties, type KeyboardEvent } from 'react'
import { Button } from '@/components/ui/button'

// Sue, the sous chef: a pane on the right of every signed-in page. This is the empty shell;
// the chat will go where the placeholder is.
//
// On a wide screen it sits beside the page, which gets narrower, and its left edge can be
// dragged (or moved with the arrow keys) to resize it. On a narrow screen it covers the page.
// It is written by hand, without a panel library, so that the page keeps scrolling normally and
// the sticky tab bar and Save bar keep working.

const MIN_WIDTH = 280
const KEY_STEP = 24

// Whether the pane is open, and how wide, remembered in this browser. A tiny store rather than
// React state, because the header's button and the pane are separate parts of the server layout.
type State = { open: boolean; width: number }
const CLOSED: State = { open: false, width: 360 }
const STORAGE_KEY = 'scullery-sue'

let state: State | undefined
const listeners = new Set<() => void>()

function read(): State {
  if (state) return state
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<State>
    state = {
      open: saved.open === true,
      width: typeof saved.width === 'number' ? saved.width : CLOSED.width,
    }
  } catch {
    state = CLOSED // storage blocked or garbled: start closed
  }
  return state
}

function write(patch: Partial<State>) {
  state = { ...read(), ...patch }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Not remembered, but it still works for this visit.
  }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Closed on the server and until the page is hydrated, so the two always match.
const useSue = () => useSyncExternalStore(subscribe, read, () => CLOSED)

const maxWidth = () => Math.max(MIN_WIDTH, Math.floor(window.innerWidth / 2))
const setWidth = (width: number) =>
  write({ width: Math.round(Math.min(maxWidth(), Math.max(MIN_WIDTH, width))) })

function setOpen(open: boolean) {
  write({ open })
  // Focus follows: into the pane when it opens, back to its button when it closes. There are
  // two buttons and the screen's width shows one; offsetParent is null for the hidden one.
  requestAnimationFrame(() => {
    const target = open
      ? document.getElementById('sue-close')
      : [...document.querySelectorAll<HTMLElement>('[data-sue-button]')].find(
          (button) => button.offsetParent,
        )
    target?.focus()
  })
}

// Opens and closes the pane. It sits in the header on a wide screen, and in the bottom tab bar
// on a narrow one, where the header has no room and a thumb can reach it.
export function SueButton({ placement }: { placement: 'header' | 'tabbar' }) {
  const { open } = useSue()
  const shared = {
    type: 'button' as const,
    'data-sue-button': true,
    'aria-expanded': open,
    'aria-controls': 'sue-pane',
    onClick: () => setOpen(!open),
  }
  if (placement === 'tabbar') {
    return (
      <button
        {...shared}
        className="flex flex-1 flex-col items-center justify-center gap-0.5 border-t-2 border-transparent text-xs font-medium text-muted-foreground hover:text-foreground md:hidden"
      >
        <ChefHat aria-hidden="true" className="size-5" />
        Sue
      </button>
    )
  }
  return (
    <Button
      {...shared}
      variant="ghost"
      size="sm"
      className="hidden rounded-full border border-header-foreground/60 hover:bg-header-tab hover:text-header-foreground md:inline-flex dark:hover:bg-header-tab"
    >
      <ChefHat aria-hidden="true" />
      Sue
    </Button>
  )
}

export default function SuePane() {
  const { open, width } = useSue()
  if (!open) return null

  function onHandleKey(event: KeyboardEvent) {
    // The pane is on the right, so moving its edge left makes it wider.
    const next = {
      ArrowLeft: width + KEY_STEP,
      ArrowRight: width - KEY_STEP,
      Home: maxWidth(),
      End: MIN_WIDTH,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    setWidth(next)
  }

  return (
    <aside
      id="sue-pane"
      aria-label="Sue, your sous chef"
      onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
      style={{ '--sue-width': `clamp(${MIN_WIDTH}px, ${width}px, 50vw)` } as CSSProperties}
      className="fixed inset-0 z-50 flex bg-background md:sticky md:inset-auto md:top-0 md:z-auto md:h-dvh md:w-(--sue-width) md:shrink-0 md:self-start"
    >
      <div
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label="Resize Sue's pane"
        aria-valuemin={MIN_WIDTH}
        aria-valuemax={maxWidth()}
        aria-valuenow={width}
        onKeyDown={onHandleKey}
        onPointerDown={(event) => {
          event.preventDefault() // no text selection while dragging
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            setWidth(document.documentElement.clientWidth - event.clientX)
          }
        }}
        className="group hidden w-3 shrink-0 cursor-col-resize touch-none items-center justify-center border-l md:flex"
      >
        <span className="h-10 w-1 rounded-full bg-border group-hover:bg-primary group-focus-visible:bg-primary" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center gap-2 border-b px-4 py-1">
          <ChefHat aria-hidden="true" className="size-5 text-primary" />
          <h2 className="font-display text-lg font-semibold">Sue</h2>
          <Button
            id="sue-close"
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Close Sue"
            onClick={() => setOpen(false)}
            className="ml-auto"
          >
            <X aria-hidden="true" />
          </Button>
        </div>
        <div className="flex flex-1 items-center justify-center overflow-y-auto px-6 text-center">
          <p className="text-sm text-muted-foreground">
            Sue, your sous chef, isn&apos;t in the kitchen yet. Soon you can ask for recipes,
            changes, bigger batches and timers here.
          </p>
        </div>
      </div>
    </aside>
  )
}
