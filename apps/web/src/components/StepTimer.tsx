'use client'

import { Timer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { startTimer } from '@/lib/timers.ts'
import { formatTimer } from '@/lib/utils.ts'

type Props = { seconds: number; label: string }

// A recipe step's timer: one tap starts it, and it keeps counting in the timers bar
// (TimersBar) while the person moves on.
export default function StepTimer({ seconds, label }: Props) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => startTimer(label, seconds)}
      className="gap-1.5 rounded-full font-normal"
    >
      <Timer aria-hidden="true" className="size-3.5" />
      Start {formatTimer(seconds)} timer
    </Button>
  )
}
