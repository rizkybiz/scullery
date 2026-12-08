import { useSyncExternalStore } from 'react'

// The step the person says they are on while cooking, kept in memory for this tab. Marking a
// step on the recipe page sets it; Sue is told it with each message. It belongs to one recipe,
// so it never carries over to another.
type Cooking = { recipeId: string; step: number } | null

let current: Cooking = null
const listeners = new Set<() => void>()

export function markStep(recipeId: string, step: number | null) {
  current = step === null ? null : { recipeId, step }
  listeners.forEach((listener) => listener())
}

export function stepOn(recipeId: string): number | undefined {
  return current?.recipeId === recipeId ? current.step : undefined
}

export function useCookingStep(recipeId: string): number | undefined {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => stepOn(recipeId),
    () => undefined,
  )
}
