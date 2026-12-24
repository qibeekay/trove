import { useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown, Eye } from 'lucide-react'
import type { SignalValue, TroveMessage } from '../../types/trove'
import { useSignalNumber } from '../../utils/sound'

/**
 * The illuminated writing across the 9 paper panels of an opened lantern.
 * Long notes scroll smoothly within a soft vertical ink mask.
 */
export function OpenLetter({
  message,
  u,
  isOwner = false,
  onRevealClue,
}: {
  message: TroveMessage
  u: SignalValue
  isOwner?: boolean
  onRevealClue?: () => void
}) {
  const val = useSignalNumber(u)
  const inkOpacity = val <= 0.55 ? 0 : Math.min(1, (val - 0.55) / 0.45)

  const paperRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const wordsRef = useRef<HTMLDivElement>(null)
  const [long, setLong] = useState(false)
  const [above, setAbove] = useState(false)
  const [below, setBelow] = useState(false)

  const measure = () => {
    const view = scrollerRef.current
    if (!paperRef.current || !view || !wordsRef.current) return
    setLong(wordsRef.current.offsetHeight > paperRef.current.offsetHeight + 1)
    setAbove(view.scrollTop > 2)
    setBelow(view.scrollTop + view.clientHeight < view.scrollHeight - 2)
  }

  useLayoutEffect(() => {
    measure()
    const watch = new ResizeObserver(measure)
    for (const el of [paperRef.current, scrollerRef.current, wordsRef.current]) {
      if (el) watch.observe(el)
    }
    return () => watch.disconnect()
  }, [message.body, message.clueRevealed])

  const readOn = () => {
    const view = scrollerRef.current
    if (!view) return
    const still = view.closest('[data-motion="reduced"]')
    view.scrollBy({ top: view.clientHeight * 0.7, behavior: still ? 'auto' : 'smooth' })
  }

  const fade = `linear-gradient(to bottom, ${above ? 'transparent' : 'black'}, black 40px, black calc(100% - 40px), ${below ? 'transparent' : 'black'})`

  const showClueButton =
    message.senderMode === 'clue' &&
    Boolean(message.clueText) &&
    isOwner &&
    !message.clueRevealed &&
    Boolean(onRevealClue)

  return (
    <div
      ref={paperRef}
      style={{ opacity: inkOpacity }}
      className="absolute inset-x-[11%] bottom-[19%] top-[12%] text-center font-ln text-ln-ink"
    >
      <div
        ref={scrollerRef}
        onScroll={measure}
        tabIndex={long ? 0 : undefined}
        role={long ? 'region' : undefined}
        aria-label={long ? 'Full lantern note' : undefined}
        style={long ? { maskImage: fade, WebkitMaskImage: fade } : undefined}
        className={`no-scrollbar absolute inset-x-0 top-0 flex overflow-y-auto outline-offset-2 focus-visible:outline-2 focus-visible:outline-ln-ink ${
          long ? 'bottom-9' : 'bottom-0'
        }`}
      >
        <div ref={wordsRef} className="m-auto px-1 py-2">
          <p className="break-words text-pretty text-[20px] leading-[1.38] sm:text-[22px] lg:text-2xl lg:leading-[1.4]">
            {message.body}
          </p>

          {message.songTitle && (
            <p className="mt-2.5 text-base font-bold opacity-75">♪ {message.songTitle}</p>
          )}

          {showClueButton ? (
            <div className="mt-4">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onRevealClue?.()
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-ln-ink px-4 py-1.5 text-sm font-bold text-ln-cream transition-transform hover:scale-[1.02]"
              >
                <Eye className="size-3.5" />
                Hold up to flame to reveal clue
              </button>
            </div>
          ) : (
            <p className="mt-4 text-base italic leading-snug sm:text-lg">
              {formatLanternSignature(message, !isOwner)}
            </p>
          )}
        </div>
      </div>

      {long && below && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            readOn()
          }}
          className="absolute -bottom-1 left-1/2 flex h-10 -translate-x-1/2 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-4 text-base font-bold focus-visible:outline-2 focus-visible:outline-ln-ink"
        >
          Read on
          <ChevronDown aria-hidden="true" className="size-4" />
        </button>
      )}
    </div>
  )
}

function formatLanternSignature(message: TroveMessage, revealUnmasked: boolean): string {
  if (message.senderMode === 'signed' && message.senderName) {
    return `with full chest, ${message.senderName}`
  }
  if (message.senderMode === 'clue' && message.clueText && (message.clueRevealed || revealUnmasked)) {
    return `no name, just small clue: “${message.clueText}”`
  }
  return 'somebody wey hide face (no name)'
}
