import SueBubble from '@/components/SueBubble.tsx'

// The three dots shown while Sue is working on a reply. They hold still for people who ask
// their device for less motion.
export default function SueTyping() {
  return (
    <SueBubble from="sue">
      <span className="sr-only">typing…</span>
      <span aria-hidden="true" className="flex h-5 items-center gap-1">
        {['[animation-delay:-0.3s]', '[animation-delay:-0.15s]', ''].map((delay) => (
          <span
            key={delay}
            className={`size-1.5 rounded-full bg-muted-foreground motion-safe:animate-bounce ${delay}`}
          />
        ))}
      </span>
    </SueBubble>
  )
}
