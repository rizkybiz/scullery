import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Props = { from: 'you' | 'sue'; children: ReactNode }

// One message in the chat with Sue, laid out like texting: yours on the right, hers on the left.
export default function SueBubble({ from, children }: Props) {
  const you = from === 'you'
  return (
    <div
      className={cn(
        'w-fit max-w-[85%] rounded-2xl px-3.5 py-2 break-words whitespace-pre-wrap',
        you ? 'ml-auto rounded-br-sm bg-secondary' : 'rounded-bl-sm border bg-card',
      )}
    >
      {/* Sides and colors say who is talking; a screen reader needs it in words. */}
      <span className="sr-only">{you ? 'You: ' : 'Sue: '}</span>
      {children}
    </div>
  )
}
