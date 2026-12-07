import type { EveMessage } from 'eve/react'
import { useEffect, useRef } from 'react'
import { startTimer } from '@/lib/timers.ts'

// When Sue's set_timer tool completes, starts that timer. Each call is acted on once, so a
// later message does not start it again. The values are checked here, not trusted.
export function useSueSetsTimers(messages: readonly EveMessage[]) {
  const handled = useRef(new Set<string>())

  useEffect(() => {
    for (const part of messages.flatMap((message) => message.parts)) {
      if (part.type !== 'tool' || part.name !== 'set_timer' || part.state !== 'completed') continue
      if (handled.current.has(part.callId)) continue
      handled.current.add(part.callId)
      const { seconds, label } = (part.output ?? {}) as { seconds?: unknown; label?: unknown }
      if (typeof seconds === 'number' && seconds > 0 && seconds <= 86400) {
        startTimer(
          typeof label === 'string' && label.trim() ? label.trim().slice(0, 60) : 'Timer',
          seconds,
        )
      }
    }
  }, [messages])
}
