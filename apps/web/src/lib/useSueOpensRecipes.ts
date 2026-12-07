import type { EveMessage } from 'eve/react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// When Sue's show_recipe tool completes, opens that recipe's page. Each call is acted on once,
// so a later message, or the pane being shown again, does not pull the person back to it. The
// address is built here from a checked id. `onOpened` runs after each one.
export function useSueOpensRecipes(messages: readonly EveMessage[], onOpened?: () => void) {
  const router = useRouter()
  const handled = useRef(new Set<string>())

  useEffect(() => {
    for (const part of messages.flatMap((message) => message.parts)) {
      if (part.type !== 'tool' || part.name !== 'show_recipe' || part.state !== 'completed')
        continue
      if (handled.current.has(part.callId)) continue
      handled.current.add(part.callId)
      const id = (part.output as { id?: unknown } | undefined)?.id
      if (typeof id === 'string' && UUID.test(id)) {
        router.push(`/recipes/${id}`)
        onOpened?.()
      }
    }
  }, [messages, router, onOpened])
}
