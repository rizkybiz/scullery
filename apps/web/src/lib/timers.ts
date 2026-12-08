import { useEffect, useState, useSyncExternalStore } from 'react'

// Kitchen timers, kept in this browser only (localStorage), so they keep running when the page
// changes or reloads. A person starts one from a step; Sue can start one too.
export type KitchenTimer = { id: string; label: string; endsAt: number }

export const MAX_TIMERS = 8
const KEY = 'scullery.timers'
const NONE: KitchenTimer[] = []

// Whole seconds left, never below zero. Rounded up so "0:01" shows until it really is done.
export function secondsLeft(timer: KitchenTimer, now: number): number {
  return Math.max(0, Math.ceil((timer.endsAt - now) / 1000))
}

// 75 -> "1:15", 3725 -> "1:02:05"
export function clock(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const pad = (value: number) => String(value).padStart(2, '0')
  const rest = pad(seconds % 60)
  return hours > 0 ? `${hours}:${pad(minutes)}:${rest}` : `${minutes}:${rest}`
}

// What was saved, or nothing. Anyone can edit localStorage, so only well-formed entries count.
export function parseTimers(raw: string | null): KitchenTimer[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(value)) return NONE
    return value.filter(isTimer).slice(0, MAX_TIMERS)
  } catch {
    return NONE
  }
}

function isTimer(value: unknown): value is KitchenTimer {
  const timer = value as Partial<KitchenTimer> | null
  return (
    typeof timer?.id === 'string' &&
    typeof timer.label === 'string' &&
    typeof timer.endsAt === 'number'
  )
}

// The store behind useTimers, the same shape as the open recipes' (see openRecipes.ts).
let list = NONE
let savedAs: string | null = null
const listeners = new Set<() => void>()

function read(): KitchenTimer[] {
  let raw: string | null
  try {
    raw = localStorage.getItem(KEY)
  } catch {
    return list
  }
  if (raw !== savedAs) {
    savedAs = raw
    list = parseTimers(raw)
  }
  return list
}

function write(next: KitchenTimer[]) {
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

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export function useTimers(): KitchenTimer[] {
  return useSyncExternalStore(subscribe, read, () => NONE)
}

// The current time, refreshed every second while `active`, for the countdowns.
export function useNow(active: boolean): number {
  const [now, setNow] = useState(0) // set after mount: reading the clock while rendering is not allowed
  useEffect(() => {
    if (!active) return
    const tick = () => setNow(Date.now())
    tick()
    const interval = setInterval(tick, 1000)
    return () => clearInterval(interval)
  }, [active])
  return now
}

export function startTimer(label: string, seconds: number) {
  const timer = { id: crypto.randomUUID(), label, endsAt: Date.now() + seconds * 1000 }
  write([...read(), timer].slice(-MAX_TIMERS))
}

export function dismissTimer(id: string) {
  write(read().filter((timer) => timer.id !== id))
}
