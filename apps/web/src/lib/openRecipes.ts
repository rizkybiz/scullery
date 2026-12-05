import { useSyncExternalStore } from 'react'

// The recipes a person has open, shown as a strip of tabs under the header: for a meal with
// several recipes, or one that needs another made first. The list lives in this browser only
// (localStorage). Nothing about it is sent to the server.
export type OpenRecipe = { id: string; title: string; seenAt: number }

export const MAX_OPEN = 6

const KEY = 'scullery.openRecipes'
const NONE: OpenRecipe[] = []

// Adds a recipe at the end, or refreshes the one already there without moving it: tabs that
// jump around are hard to find. Past MAX_OPEN, the one looked at longest ago makes room.
export function withRecipe(
  list: OpenRecipe[],
  id: string,
  title: string,
  now: number,
): OpenRecipe[] {
  const entry = { id, title, seenAt: now }
  if (list.some((recipe) => recipe.id === id)) {
    return list.map((recipe) => (recipe.id === id ? entry : recipe))
  }
  const next = [...list, entry]
  if (next.length <= MAX_OPEN) return next
  const stalest = next.reduce((a, b) => (b.seenAt < a.seenAt ? b : a))
  return next.filter((recipe) => recipe !== stalest)
}

// What was saved, or nothing. Anyone can edit localStorage, so only well-formed entries count.
export function parseOpenRecipes(raw: string | null): OpenRecipe[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(value)) return NONE
    return value.filter(isOpenRecipe).slice(0, MAX_OPEN)
  } catch {
    return NONE
  }
}

function isOpenRecipe(value: unknown): value is OpenRecipe {
  const recipe = value as Partial<OpenRecipe> | null
  return (
    typeof recipe?.id === 'string' &&
    /^[\w-]+$/.test(recipe.id) &&
    typeof recipe.title === 'string' &&
    typeof recipe.seenAt === 'number'
  )
}

// The store behind useOpenRecipes. `list` is kept so that React gets the same array back until
// something changes. Where the browser refuses storage, the list still works until a reload.
let list = NONE
let savedAs: string | null = null
const listeners = new Set<() => void>()

function read(): OpenRecipe[] {
  let raw: string | null
  try {
    raw = localStorage.getItem(KEY)
  } catch {
    return list
  }
  if (raw !== savedAs) {
    savedAs = raw
    list = parseOpenRecipes(raw)
  }
  return list
}

function write(next: OpenRecipe[]) {
  list = next
  try {
    const raw = JSON.stringify(next)
    localStorage.setItem(KEY, raw)
    savedAs = raw
  } catch {
    // Storage is full or blocked: `list` above still holds the change.
  }
  listeners.forEach((listener) => listener())
}

// The 'storage' event is another browser tab changing the list.
function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

// The server has no list, so it renders none; the browser fills it in after loading.
export function useOpenRecipes(): OpenRecipe[] {
  return useSyncExternalStore(subscribe, read, () => NONE)
}

export function openRecipe(id: string, title: string) {
  write(withRecipe(read(), id, title, Date.now()))
}

export function closeRecipe(id: string) {
  write(read().filter((recipe) => recipe.id !== id))
}

export function closeAllRecipes() {
  write(NONE)
}
