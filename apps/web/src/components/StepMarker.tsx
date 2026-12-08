'use client'

import { markStep, useCookingStep } from '@/lib/sue/cookingStep.ts'
import { cn } from '@/lib/utils'

type Props = { recipeId: string; step: number }

// The number beside a step. Pressing it marks "I'm on this step", which Sue is told so she can
// answer "what's next?" or "how brown is brown?" about the right step. Pressing it again clears it.
export default function StepMarker({ recipeId, step }: Props) {
  const here = useCookingStep(recipeId) === step
  return (
    <button
      type="button"
      aria-pressed={here}
      aria-label={`Step ${step}${here ? ', you are here' : ''}`}
      title={here ? 'You are on this step' : 'Mark this as the step you are on'}
      onClick={() => markStep(recipeId, here ? null : step)}
      className={cn(
        'flex size-8 shrink-0 items-center justify-center rounded-full bg-primary font-display font-semibold text-primary-foreground',
        here && 'ring-2 ring-tomato ring-offset-2 ring-offset-background',
      )}
    >
      {step}
    </button>
  )
}
