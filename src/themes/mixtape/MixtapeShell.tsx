import { useEffect, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { Archive, Disc3, Eye, Flag, Heart, Share2, Trash2, Volume2, VolumeX, X } from 'lucide-react'
import { formatRelativeTime, getSenderLabel, VARIANT_PALETTES } from '../../data/catalog'
import { WorldMark } from '../../stage/WorldMark'
import { openProps } from '../../types/trove'
import type { Phase, StageProps, TroveMessage } from '../../types/trove'

export function MixtapeBackdrop({ phase }: { phase: Phase }) {
  return (
    <div
      aria-hidden="true"
      className="mixtape-room-bg editorial-rails pointer-events-none fixed inset-0 z-0 overflow-hidden transition-opacity duration-200"
      style={{ opacity: phase !== 'in' ? 0 : 1 }}
    >
      {/* Concentric diagonal groove arcs */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full opacity-[0.16]"
        fill="none"
      >
        {Array.from({ length: 20 }, (_, i) => (
          <circle
            key={i}
            cx="1120"
            cy="360"
            r={200 + i * 48}
            stroke={i % 5 === 0 ? '#EC6CA6' : '#F4F0E8'}
            strokeOpacity={i % 5 === 0 ? '0.3' : '0.16'}
            strokeWidth="0.9"
          />
        ))}
      </svg>

      {/* Sculptural rotating vinyl disc peeking from top-right */}
      <svg
        viewBox="0 0 600 600"
        className="animate-reel absolute -right-56 top-[6%] w-[480px] opacity-75 md:w-[620px]"
        fill="none"
      >
        <circle cx="300" cy="300" r="286" fill="#131215" stroke="#F4F0E8" strokeOpacity="0.14" strokeWidth="1.2" />
        {[262, 244, 226, 208, 190, 172, 154, 136].map((r, i) => (
          <circle
            key={r}
            cx="300"
            cy="300"
            r={r}
            stroke={i % 3 === 0 ? 'rgba(201,149,91,0.45)' : 'rgba(244,240,232,0.08)'}
            strokeWidth="1"
          />
        ))}
        <circle cx="300" cy="300" r="90" fill="#EC6CA6" fillOpacity="0.86" />
        <circle cx="300" cy="300" r="20" fill="#F4F0E8" />
        <circle cx="300" cy="300" r="8" fill="#111012" />
      </svg>

      {/* Sinusoidal rose soundwave hairline bottom-left */}
      <svg
        viewBox="0 0 600 40"
        className="
          absolute bottom-8 left-10 hidden w-96 opacity-30 md:block"
        fill="none"
      >
        <path
          d="M0 20 Q15 6 30 20 T60 20 T90 20 T120 20 T150 20 T180 20 T210 20 T240 20 T270 20 T300 20 T330 20 T360 20 T390 20 T420 20 T450 20 T480 20 T510 20 T540 20 T570 20 T600 20"
          stroke="#EC6CA6"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </div>
  )
}

export function MixtapeTopDeck({
  worlds,
  onSwitch,
  onPreloadWorld,
  sound,
  onToggleSound,
  onHome,
  rightCta,
}: Pick<StageProps, 'worlds' | 'onSwitch' | 'onPreloadWorld' | 'sound' | 'onToggleSound'> & {
  onHome?: () => void
  rightCta?: React.ReactNode
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#111012]/88 backdrop-blur-md">
      <div className="mx-auto flex flex-wrap items-center justify-between gap-3 px-5 py-3 md:h-16 md:max-w-6xl md:flex-nowrap md:px-8 md:py-0">
        {onHome ? (
          <button
            type="button"
            onClick={onHome}
            className="inline-flex cursor-pointer items-center gap-2 font-display text-xl font-bold text-[#f4f0e8]"
          >
            <Disc3 className="animate-reel size-5 text-[#ec6ca6]" />
            Trove
          </button>
        ) : (
          <span className="inline-flex items-center gap-2 font-display text-xl font-bold text-[#f4f0e8]">
            <Disc3 className="animate-reel size-5 text-[#ec6ca6]" />
            Trove
          </span>
        )}

        <div
          className="no-scrollbar order-3 flex w-full items-center gap-1 overflow-x-auto rounded-xl border border-white/12 bg-[#1a181b] p-1 md:order-2 md:w-auto"
          role="group"
          aria-label="Deck theme morph"
        >
          {worlds.map((w) => {
            const active = w.id === 'mixtape'
            return (
              <button
                key={w.id}
                type="button"
                data-switch={w.id}
                aria-current={active}
                onMouseEnter={() => onPreloadWorld(w.id)}
                onFocus={() => onPreloadWorld(w.id)}
                onClick={() => onSwitch(w.id)}
                className={`inline-flex flex-1 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors md:flex-none ${
                  active
                    ? 'bg-[#ec6ca6] text-[#160a10]'
                    : 'text-[#a9a299] hover:text-[#f4f0e8]'
                }`}
              >
                <WorldMark id={w.id} className="size-3.5" />
                {w.name}
              </button>
            )
          })}
        </div>

        <div className="order-2 flex items-center gap-2 md:order-3">
          {rightCta}
          <button
            type="button"
            aria-label={sound ? 'Mute deck audio' : 'Enable deck audio'}
            onClick={onToggleSound}
            className="cursor-pointer rounded-lg border border-white/15 bg-[#1a181b] p-2 text-[#f4f0e8]"
          >
            {sound ? <Volume2 className="size-4 text-[#ec6ca6]" /> : <VolumeX className="size-4 opacity-55" />}
          </button>
        </div>
      </div>
    </header>
  )
}

export function MixtapeRevealModal({
  message,
  reduced,
  isOwner = false,
  favourite,
  onToggleFavourite,
  onRevealClue,
  onShareCard,
  onArchive,
  onReport,
  onDelete,
  onClose,
}: {
  message: TroveMessage | null
  reduced: boolean
  isOwner?: boolean
  favourite: boolean
  onToggleFavourite: () => void
  onRevealClue?: () => void
  onShareCard?: () => void
  onArchive?: () => void
  onReport?: () => void
  onDelete?: () => void
  onClose: () => void
}) {
  const caseRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!message || reduced || !caseRef.current) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        caseRef.current,
        { rotateX: -32, scale: 0.84, y: 30, opacity: 0 },
        { rotateX: 0, scale: 1, y: 0, opacity: 1, duration: 0.4, ease: 'power3.out' }
      )
    })
    return () => ctx.revert()
  }, [message, reduced])

  useEffect(() => {
    if (!message) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [message, onClose])

  if (!message) return null
  const palette = VARIANT_PALETTES[message.variant] ?? VARIANT_PALETTES[4]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Unfolded cassette J-card liner notes"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        ref={caseRef}
        {...openProps('mixtape', message.id)}
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-md flex-col items-center [perspective:900px]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close cassette case"
          className="mb-3 self-end cursor-pointer rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
        >
          <X className="size-5" />
        </button>

        {/* Unfolded J-Card Sleeve */}
        <div
          className="w-full overflow-hidden rounded-2xl border bg-[#1a181d] text-[#f4f0e8] shadow-2xl"
          style={{
            borderColor: palette.bg,
            boxShadow: `0 24px 80px ${palette.glow}`,
          }}
        >
          <div
            className="flex items-center justify-between px-6 py-3 font-mono-tab text-xs font-bold uppercase"
            style={{ backgroundColor: palette.bg, color: palette.ink }}
          >
            <span>{message.kind === 'memory' ? 'SIDE A · SWEET MEMORY' : 'SIDE B · WISH & GIST'}</span>
            <span>{formatRelativeTime(message.createdAt)}</span>
          </div>

          <div className="space-y-5 p-7 text-center sm:p-8">
            <div className="mx-auto flex max-w-[220px] items-center justify-between rounded-xl border border-white/10 bg-[#111012] px-5 py-2.5">
              <Disc3 className="animate-reel size-7" style={{ color: palette.bg }} />
              <span className="font-mono-tab text-[10px] uppercase tracking-widest text-[#c9955b]">
                PLAYING LINER
              </span>
              <Disc3 className="animate-reel size-7 text-[#c9955b]" />
            </div>

            <p className="break-words font-display text-2xl font-medium leading-[1.32] text-[#f4f0e8]">
              “{message.body}”
            </p>

            {message.songTitle && (
              <p className="font-mono-tab text-xs font-bold" style={{ color: palette.bg }}>
                ♪ TRACK PAIRED: {message.songTitle}
              </p>
            )}

            {message.senderMode === 'clue' && message.clueText && (
              <div className="border-t border-white/12 pt-4">
                {message.clueRevealed || !isOwner ? (
                  <p className="text-xs font-bold text-[#c9955b]">
                    Liner Clue ({message.cluePrompt || 'Hint'}): {message.clueText}
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={onRevealClue}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold"
                    style={{ backgroundColor: palette.bg, color: palette.ink }}
                  >
                    <Eye className="size-3.5" />
                    Flip J-card to reveal sender clue
                  </button>
                )}
              </div>
            )}

            <p className="text-sm font-bold" style={{ color: palette.bg }}>
              — {getSenderLabel(message, 'Somebody wey hide face', !isOwner)}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onToggleFavourite}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#ec6ca6] px-5 py-2.5 text-xs font-bold text-[#160a10] shadow-lg"
          >
            <Heart className={`size-4 ${favourite ? 'fill-current' : ''}`} />
            {favourite ? 'Saved to Heavy Rotation' : 'Add to Heavy Rotation'}
          </button>

          {isOwner && onShareCard && (
            <button
              type="button"
              onClick={onShareCard}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20"
            >
              <Share2 className="size-3.5" />
              Sleeve card
            </button>
          )}
        </div>

        {isOwner && (
          <div className="mt-3 flex items-center gap-4 text-xs font-semibold text-[#a9a299]">
            {onArchive && (
              <button
                type="button"
                onClick={onArchive}
                className="inline-flex cursor-pointer items-center gap-1 underline hover:text-white"
              >
                <Archive className="size-3.5" />
                Shelf
              </button>
            )}
            {onReport && (
              <button
                type="button"
                onClick={onReport}
                className="inline-flex cursor-pointer items-center gap-1 underline hover:text-rose-400"
              >
                <Flag className="size-3.5" />
                Report
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="inline-flex cursor-pointer items-center gap-1 underline hover:text-rose-400"
              >
                <Trash2 className="size-3.5" />
                Erase
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
