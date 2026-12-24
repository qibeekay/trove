import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'
import { Archive, Flag, Share2, Star, Trash2 } from 'lucide-react'
import { getSenderLabel } from '../../data/catalog'
import { openProps } from '../../types/trove'
import type { TroveMessage } from '../../types/trove'
import { createSignal, FULL_SIGNAL } from '../../utils/sound'
import { LanternObject } from './LanternObject'

interface LanternRevealModalProps {
  message: TroveMessage | null
  hidden?: boolean
  reduced: boolean
  isOwner?: boolean
  favourite: boolean
  onToggleFavourite: () => void
  onRevealClue?: () => void
  onShareCard?: () => void
  onArchive?: () => void
  onDelete?: () => void
  onReport?: () => void
  onClose: () => void
}

/**
 * Wide-open 9-ribbed paper lantern reader (Folder A OpenLantern choreography).
 * Flies the clicked lantern from its sky slot to center stage, spreads its 9 glowing
 * ribs wide so the letter shines across the paper panels, and keeps the night river
 * and shimmering water reflections visible behind a soft night veil.
 */
export function LanternRevealModal({
  message,
  hidden = false,
  reduced,
  isOwner = false,
  favourite,
  onToggleFavourite,
  onRevealClue,
  onShareCard,
  onArchive,
  onDelete,
  onReport,
  onClose,
}: LanternRevealModalProps) {
  const boxRef = useRef<HTMLDivElement>(null)
  const veilRef = useRef<HTMLDivElement>(null)
  const controlsRef = useRef<HTMLDivElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const leavingRef = useRef(false)

  const spreadSignal = useMemo(
    () => createSignal(reduced ? 1 : 0),
    // Reset spread signal whenever a different lantern opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [message?.id, reduced]
  )

  const measureSlotDelta = useCallback(() => {
    const el = boxRef.current
    if (!el || !message) return { x: 0, y: 36, scale: 0.42 }
    const stage = el.closest<HTMLElement>('[data-motion]') ?? document.body
    const slot = stage.querySelector<HTMLElement>(`[data-slot="lanterns:${message.id}"]`)
    const anchor = slot?.closest('li') ?? slot
    if (!anchor) return { x: 0, y: 36, scale: 0.42 }

    const fromRect = anchor.getBoundingClientRect()
    const toRect = el.getBoundingClientRect()
    if (toRect.width === 0 || fromRect.width === 0) return { x: 0, y: 36, scale: 0.42 }

    const fromCx = fromRect.left + fromRect.width / 2
    const fromCy = fromRect.top + fromRect.height / 2
    const toCx = toRect.left + toRect.width / 2
    const toCy = toRect.top + toRect.height / 2

    return {
      x: fromCx - toCx,
      y: fromCy - toCy,
      scale: Math.max(0.18, Math.min(1, fromRect.width / toRect.width)),
    }
  }, [message])

  useLayoutEffect(() => {
    if (!message) return
    leavingRef.current = false
    closeBtnRef.current?.focus({ preventScroll: true })

    if (reduced || !boxRef.current) {
      spreadSignal.set(1)
      return
    }

    const el = boxRef.current
    gsap.set(el, { x: 0, y: 0, scale: 1 })
    const from = measureSlotDelta()
    const proxy = { spread: 0 }
    spreadSignal.set(0)

    const ctx = gsap.context(() => {
      gsap.fromTo(
        veilRef.current,
        { opacity: 0 },
        { opacity: 0.55, duration: 0.26, ease: 'power2.out' }
      )
      gsap.fromTo(
        el,
        { x: from.x, y: from.y, scale: from.scale },
        { x: 0, y: 0, scale: 1, duration: 0.34, ease: 'power3.out' }
      )
      gsap.to(proxy, {
        spread: 1,
        duration: 0.32,
        delay: 0.1,
        ease: 'power3.out',
        onUpdate: () => spreadSignal.set(proxy.spread),
      })
      gsap.fromTo(
        controlsRef.current,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.22, delay: 0.16, ease: 'power2.out' }
      )
    })

    return () => ctx.revert()
  }, [message, reduced, measureSlotDelta, spreadSignal])

  const driftBack = useCallback(() => {
    if (!message || leavingRef.current) return
    if (reduced || !boxRef.current) {
      onClose()
      return
    }
    leavingRef.current = true
    const to = measureSlotDelta()
    const proxy = { spread: spreadSignal.get() }

    gsap.to(veilRef.current, { opacity: 0, duration: 0.24, ease: 'power2.inOut' })
    gsap.to(controlsRef.current, { opacity: 0, duration: 0.16 })
    gsap.to(proxy, {
      spread: 0,
      duration: 0.24,
      ease: 'power2.inOut',
      onUpdate: () => spreadSignal.set(proxy.spread),
    })
    gsap.to(boxRef.current, {
      x: to.x,
      y: to.y,
      scale: to.scale,
      duration: 0.26,
      ease: 'power2.inOut',
      onComplete: () => {
        leavingRef.current = false
        onClose()
      },
    })
  }, [message, reduced, measureSlotDelta, spreadSignal, onClose])

  const latestDriftRef = useRef(driftBack)
  useEffect(() => {
    latestDriftRef.current = driftBack
  }, [driftBack])

  useEffect(() => {
    if (!message) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') latestDriftRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [message])

  if (!message) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Lantern from ${getSenderLabel(message, 'somebody wey hide face', !isOwner)}`}
      className="fixed inset-0 z-50 select-none font-ln"
      style={{ visibility: hidden ? 'hidden' : 'visible' }}
    >
      {/* Subtle night dim veil so water reflections and dimmed lanterns glow behind */}
      <div
        ref={veilRef}
        aria-hidden="true"
        onClick={driftBack}
        className="absolute inset-0 bg-ln-deep"
        style={{ opacity: reduced ? 0.55 : undefined }}
      />

      {/* Wide-open 9-ribbed paper lantern with illuminated letter across its ribs */}
      <div
        ref={boxRef}
        {...openProps('lanterns', message.id)}
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-x-0 top-[7.5%] mx-auto aspect-[100/126] h-[54%] max-w-[92%] lg:top-[6.5%] lg:h-[60%]"
      >
        <LanternObject
          message={message}
          u={FULL_SIGNAL}
          open
          spread={spreadSignal}
          isOwner={isOwner}
          onRevealClue={onRevealClue}
        />
      </div>

      {/* Tactile dark pill controls below the floating open lantern */}
      <div
        ref={controlsRef}
        onClick={(e) => e.stopPropagation()}
        className="pointer-events-none absolute inset-x-0 top-[64.5%] flex flex-col items-center gap-2.5 px-4 lg:top-[69%]"
      >
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            aria-pressed={favourite}
            onClick={onToggleFavourite}
            className={`flex h-12 cursor-pointer items-center gap-2 rounded-full border-2 border-ln-cream px-5 text-lg font-bold outline-offset-2 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-ln-cream ${
              favourite
                ? 'bg-ln-cream text-ln-ink'
                : 'bg-ln-deep text-ln-cream hover:bg-ln-sky-3'
            }`}
          >
            <Star className={`size-[18px] ${favourite ? 'fill-current' : ''}`} />
            {favourite ? 'Kept close' : 'Keep close'}
          </button>

          {isOwner && onShareCard && (
            <button
              type="button"
              onClick={onShareCard}
              className="flex h-12 cursor-pointer items-center gap-2 rounded-full border-2 border-ln-cream bg-ln-cream px-5 text-lg font-bold text-ln-ink outline-offset-2 transition-colors duration-150 hover:bg-white focus-visible:outline-2 focus-visible:outline-ln-cream"
            >
              <Share2 className="size-[18px]" />
              Share note
            </button>
          )}

          <button
            ref={closeBtnRef}
            type="button"
            onClick={driftBack}
            className="h-12 cursor-pointer rounded-full border-2 border-ln-cream bg-ln-deep px-5 text-lg font-bold text-ln-cream outline-offset-2 transition-colors duration-150 hover:bg-ln-sky-3 focus-visible:outline-2 focus-visible:outline-ln-cream"
          >
            Let it drift
          </button>
        </div>

        {isOwner && (onArchive || onReport || onDelete) && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 rounded-full bg-ln-deep/85 px-4 py-1.5 text-sm font-bold text-ln-mist backdrop-blur-xs">
            {onArchive && (
              <button
                type="button"
                onClick={onArchive}
                className="inline-flex cursor-pointer items-center gap-1 underline underline-offset-4 hover:text-ln-cream"
              >
                <Archive className="size-3.5" />
                Put away
              </button>
            )}
            {onReport && (
              <button
                type="button"
                onClick={onReport}
                className="inline-flex cursor-pointer items-center gap-1 underline underline-offset-4 hover:text-rose-300"
              >
                <Flag className="size-3.5" />
                Report
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="inline-flex cursor-pointer items-center gap-1 underline underline-offset-4 hover:text-rose-300"
              >
                <Trash2 className="size-3.5" />
                Delete
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
