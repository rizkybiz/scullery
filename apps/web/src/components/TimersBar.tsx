'use client'

import { Bell, X } from 'lucide-react'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { clock, dismissTimer, secondsLeft, useNow, useTimers } from '@/lib/timers.ts'

// Timers already announced in this tab, so each rings once.
const rung = new Set<string>()

// A short beep, if the browser lets this page make sound. The screen and the vibration are the
// fallback.
function ring() {
  try {
    const audio = new AudioContext()
    const oscillator = audio.createOscillator()
    oscillator.connect(audio.destination)
    oscillator.frequency.value = 880
    oscillator.start()
    oscillator.stop(audio.currentTime + 0.6)
    navigator.vibrate?.([300, 150, 300])
  } catch {
    // No sound; the bar still shows the timer as done.
  }
}

// The running timers, at the bottom left of every signed-in page. A finished one stays until it
// is dismissed.
export default function TimersBar() {
  const timers = useTimers()
  const now = useNow(timers.length > 0)

  const finished = timers.filter((timer) => secondsLeft(timer, now) === 0)
  useEffect(() => {
    for (const timer of finished) {
      if (rung.has(timer.id)) continue
      rung.add(timer.id)
      ring()
    }
  }, [finished])

  if (timers.length === 0) return null
  return (
    <ul
      aria-label="Timers"
      className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-4 z-40 space-y-2"
    >
      {timers.map((timer) => {
        const left = secondsLeft(timer, now)
        return (
          <li
            key={timer.id}
            className="flex items-center gap-3 rounded-full border bg-card py-1 pr-1 pl-4 text-sm shadow-md"
          >
            {left === 0 && <Bell aria-hidden="true" className="size-4 text-primary" />}
            <span className="max-w-40 truncate">{timer.label}</span>
            {/* role=timer is not announced every second; the done text is. */}
            <span className="font-mono font-semibold tabular-nums" role="timer">
              {left === 0 ? <span role="alert">Done</span> : clock(left)}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`${left === 0 ? 'Dismiss' : 'Cancel'} timer: ${timer.label}`}
              onClick={() => dismissTimer(timer.id)}
              className="size-8 rounded-full"
            >
              <X aria-hidden="true" />
            </Button>
          </li>
        )
      })}
    </ul>
  )
}
