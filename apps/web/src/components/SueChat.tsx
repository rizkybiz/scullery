'use client'

import { useEveAgent } from 'eve/react'
import { ArrowUp } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import SueBubble from '@/components/SueBubble.tsx'
import SueTyping from '@/components/SueTyping.tsx'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useOpenRecipes } from '@/lib/openRecipes.ts'
import { pageContext } from '@/lib/sueContext.ts'
import { startTimer } from '@/lib/timers.ts'
import { useSueToolResults } from '@/lib/useSueToolResults.ts'
import { webAddress } from '@/lib/utils.ts'

// The conversation with Sue (the agent in agent/). It reads like texting: only what each side
// said. Tool calls and error details stay out of sight; Agent Runs on Vercel has them. The
// browser calls /eve/v1/... on this site, so the session cookie goes along. Closing the pane
// starts a new conversation.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default function SueChat({ onRecipeOpened }: { onRecipeOpened?: () => void }) {
  const agent = useEveAgent()
  const router = useRouter()
  const openRecipes = useOpenRecipes()
  // What Sue's tools do on the page. The addresses are built here from checked values, so
  // nothing the model writes becomes a link.
  useSueToolResults(agent.messages, {
    show_recipe: (output) => {
      const id = (output as { id?: unknown } | undefined)?.id
      if (typeof id !== 'string' || !UUID.test(id)) return
      router.push(`/recipes/${id}`)
      onRecipeOpened?.()
    },
    set_timer: (output) => {
      const { seconds, label } = (output ?? {}) as { seconds?: unknown; label?: unknown }
      if (typeof seconds !== 'number' || seconds <= 0 || seconds > 86400) return
      const name = typeof label === 'string' && label.trim() ? label.trim().slice(0, 60) : 'Timer'
      startTimer(name, seconds)
    },
    prepare_import: (output) => {
      const link = webAddress(String((output as { link?: unknown } | undefined)?.link ?? ''))
      if (!link) return
      router.push(`/recipes/new?import=${encodeURIComponent(link)}`)
      onRecipeOpened?.()
    },
  })
  // A failure sets `error` but leaves the status as it was.
  const busy = agent.status !== 'idle' && !agent.error

  // Where Sue's reply stands: the last thing in it that was either words or a tool call.
  const last = agent.messages.at(-1)
  const reply = last?.role === 'assistant' ? last : undefined
  const lastPart = reply?.parts.findLast((part) => part.type === 'text' || part.type === 'tool')
  const endsInWords = lastPart?.type === 'text' && lastPart.text.trim() !== ''
  const typing = busy && !endsInWords
  // eve completes a turn without complaint when the model returns nothing, so say so here.
  const unanswered = !busy && !agent.error && reply !== undefined && !endsInWords

  useEffect(() => {
    if (agent.error) console.error('Sue could not reply', agent.error)
  }, [agent.error])

  // As in any messaging app, the newest message stays in view.
  const log = useRef<HTMLDivElement>(null)
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [agent.messages, agent.error, busy])

  function send(form: HTMLFormElement) {
    const message = String(new FormData(form).get('message') ?? '').trim()
    if (!message) return
    form.reset()
    // A failure shows through agent.error below.
    // Where the person is, read when they send, not when the pane was opened.
    const titles = new Map(openRecipes.map((recipe) => [recipe.id.toLowerCase(), recipe.title]))
    const clientContext = pageContext(window.location.pathname, titles)
    agent.send(message, { clientContext }).catch(() => {})
  }

  return (
    <>
      <div ref={log} role="log" className="flex-1 space-y-2 overflow-y-auto px-4 py-3 text-sm">
        <SueBubble from="sue">Hi, I&apos;m Sue. What are we cooking?</SueBubble>
        {agent.messages.flatMap((message) =>
          message.parts.map((part, index) =>
            part.type === 'text' && part.text.trim() ? (
              <SueBubble
                key={`${message.id}-${index}`}
                from={message.role === 'user' ? 'you' : 'sue'}
              >
                {part.text.trim()}
              </SueBubble>
            ) : null,
          ),
        )}
        {typing && <SueTyping />}
        {unanswered && (
          <SueBubble from="sue">Sorry, I lost my train of thought. Say again?</SueBubble>
        )}
        {agent.error && (
          <>
            <SueBubble from="sue">Sorry, something went wrong on my end.</SueBubble>
            <Button type="button" variant="outline" size="sm" onClick={() => agent.newSession()}>
              Start over
            </Button>
          </>
        )}
      </div>
      <form
        className="flex gap-2 border-t p-3"
        onSubmit={(event) => {
          event.preventDefault()
          send(event.currentTarget)
        }}
      >
        <Input
          name="message"
          aria-label="Message to Sue"
          placeholder="Message Sue"
          autoComplete="off"
          enterKeyHint="send"
          className="rounded-full px-4"
        />
        <Button type="submit" size="icon" aria-label="Send" className="shrink-0 rounded-full">
          <ArrowUp aria-hidden="true" />
        </Button>
      </form>
    </>
  )
}
