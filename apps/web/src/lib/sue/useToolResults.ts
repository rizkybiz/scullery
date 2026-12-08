import type { EveMessage } from 'eve/react'
import { useEffect, useRef } from 'react'

// What the page does when one of Sue's tools finishes: the tool's name, and a function that
// gets its output. The output is whatever the model's tool returned, so each function checks
// what it uses.
export type SueActions = Record<string, (output: unknown) => void>

// Acts on Sue's tool results in the browser (open a recipe, start a timer, open the import
// form). Each call is acted on once, so a later message, or the pane being shown again, does
// not repeat it.
export function useSueToolResults(messages: readonly EveMessage[], actions: SueActions) {
  const handled = useRef(new Set<string>())
  const latest = useRef(actions)
  useEffect(() => {
    latest.current = actions
  })

  useEffect(() => {
    for (const part of messages.flatMap((message) => message.parts)) {
      if (part.type !== 'tool' || part.state !== 'completed') continue
      if (handled.current.has(part.callId)) continue
      handled.current.add(part.callId)
      latest.current[part.name]?.(part.output)
    }
  }, [messages])
}
