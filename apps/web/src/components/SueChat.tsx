'use client'

import { useEveAgent } from 'eve/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useSueOpensRecipes } from '@/lib/useSueOpensRecipes.ts'

// The conversation with Sue (the agent in agent/). A bare spike version: text, one line per
// tool call and any error. The browser calls /eve/v1/... on this site, so the session cookie
// goes along. Closing the pane starts a new conversation.
export default function SueChat() {
  const agent = useEveAgent()
  useSueOpensRecipes(agent.messages)
  // A failure sets `error` but leaves the status as it was.
  const busy = agent.status !== 'idle' && !agent.error
  // eve completes a turn without complaint when the model returns nothing, so say so here.
  const last = agent.messages.at(-1)
  const lastPart = last?.parts.findLast((part) => part.type === 'text' || part.type === 'tool')
  const unanswered =
    !busy &&
    !agent.error &&
    last?.role === 'assistant' &&
    !(lastPart?.type === 'text' && lastPart.text.trim())

  function send(form: HTMLFormElement) {
    const message = String(new FormData(form).get('message') ?? '').trim()
    if (!message) return
    form.reset()
    // A failure shows through agent.error below.
    agent.send(message).catch(() => {})
  }

  return (
    <>
      <div aria-live="polite" className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm">
        {agent.messages.length === 0 && (
          <p className="text-muted-foreground">Ask about your saved recipes.</p>
        )}
        {agent.messages.map((message) => (
          <div
            key={message.id}
            className={message.role === 'user' ? 'ml-8 rounded-lg bg-secondary px-3 py-2' : 'mr-4'}
          >
            {message.parts.map((part, index) => {
              if (part.type === 'text') {
                return (
                  <p key={index} className="break-words whitespace-pre-wrap">
                    {part.text}
                  </p>
                )
              }
              if (part.type === 'tool') {
                return (
                  <p key={part.callId} className="text-xs text-muted-foreground">
                    {part.label}: {part.state}
                  </p>
                )
              }
              return null
            })}
          </div>
        ))}
        {busy && <p className="text-muted-foreground">Sue is working…</p>}
        {unanswered && (
          <p className="text-muted-foreground">Sue finished without answering. Try asking again.</p>
        )}
        {agent.error && (
          <div role="alert" className="space-y-2">
            <p className="text-destructive">{agent.error.message}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => agent.newSession()}>
              Start over
            </Button>
          </div>
        )}
      </div>
      <form
        className="flex gap-2 border-t p-3"
        onSubmit={(event) => {
          event.preventDefault()
          send(event.currentTarget)
        }}
      >
        <Input name="message" aria-label="Message to Sue" autoComplete="off" />
        <Button type="submit">Send</Button>
      </form>
    </>
  )
}
