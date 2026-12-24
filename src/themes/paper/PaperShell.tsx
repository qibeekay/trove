import { useEffect, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { Archive, Eye, Flag, Heart, Pin, Share2, Trash2, Volume2, VolumeX, X } from 'lucide-react'
import { DoodleArt } from '../../components/DoodleArt'
import { formatRelativeTime, getSenderLabel, VARIANT_PALETTES } from '../../data/catalog'
import { WorldMark } from '../../stage/WorldMark'
import { openProps } from '../../types/trove'
import type { Phase, StageProps, TroveMessage } from '../../types/trove'

export function PaperBackdrop({ phase }: { phase: Phase }) {
  return (
    <div
      aria-hidden="true"
      className="paper-desk-bg editorial-rails pointer-events-none fixed inset-0 z-0 overflow-hidden transition-opacity duration-200"
      style={{ opacity: phase !== 'in' ? 0 : 1 }}
    >
      {/* Subtle ink-wash plum blossom sprig bottom-left */}
      <svg
        viewBox="0 0 380 420"
        className="absolute -left-8 bottom-0 hidden w-[290px] opacity-[0.42] lg:block"
        fill="none"
      >
        <path d="M0 360 Q120 270 250 320 T380 340 L380 420 L0 420 Z" fill="#E6DAC6" opacity="0.65" />
        <path
          d="M-10 380 C45 315 72 250 112 205 C148 164 176 138 228 110 M84 242 C122 222 152 214 196 208 M124 188 C118 148 134 114 164 90"
          stroke="#4D3E32"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {[
          [110, 200, 10],
          [158, 128, 11],
          [220, 112, 9],
          [194, 206, 10],
          [142, 160, 8],
          [168, 92, 10],
        ].map(([cx, cy, r], idx) => (
          <g key={idx}>
            <circle cx={cx} cy={cy} r={r} fill="#F29DB1" opacity="0.82" />
            <circle cx={cx} cy={cy} r={r * 0.34} fill="#F9E076" />
          </g>
        ))}
      </svg>
    </div>
  )
}

export function PaperTopBar({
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
    <header
      className="sticky top-0 z-30 backdrop-blur-md"
      style={{
        backgroundColor: 'rgba(245, 240, 230, 0.88)',
        borderBottom: '1px solid var(--t-border)',
      }}
    >
      <div className="mx-auto flex flex-wrap items-center justify-between gap-3 px-5 py-3 md:h-16 md:max-w-6xl md:flex-nowrap md:px-8 md:py-0">
        {onHome ? (
          <button
            type="button"
            onClick={onHome}
            className="cursor-pointer font-display text-xl font-bold tracking-tight text-[#161310]"
          >
            Trove
          </button>
        ) : (
          <span className="font-display text-xl font-bold tracking-tight text-[#161310]">
            Trove
          </span>
        )}

        <div
          className="no-scrollbar order-3 flex w-full items-center gap-1 overflow-x-auto rounded-lg border border-black/10 bg-[#fffdf8] p-1 md:order-2 md:w-auto"
          role="group"
          aria-label="Ritual theme morph"
        >
          {worlds.map((w) => {
            const active = w.id === 'paper'
            return (
              <button
                key={w.id}
                type="button"
                data-switch={w.id}
                aria-current={active}
                onMouseEnter={() => onPreloadWorld(w.id)}
                onFocus={() => onPreloadWorld(w.id)}
                onClick={() => onSwitch(w.id)}
                className={`inline-flex flex-1 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors md:flex-none ${
                  active ? 'bg-[#161310] text-[#fffdf8]' : 'text-[#5c5347] hover:text-[#161310]'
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
            aria-label={sound ? 'Mute sound' : 'Enable sound'}
            onClick={onToggleSound}
            className="cursor-pointer rounded-lg border border-black/15 bg-[#fffdf8] p-2 text-[#161310]"
          >
            {sound ? <Volume2 className="size-4" /> : <VolumeX className="size-4 opacity-60" />}
          </button>
        </div>
      </div>
    </header>
  )
}

export function PaperRevealModal({
  message,
  reduced,
  isOwner = false,
  favourite,
  onToggleFavourite,
  onTogglePin,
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
  onTogglePin?: () => void
  onRevealClue?: () => void
  onShareCard?: () => void
  onArchive?: () => void
  onReport?: () => void
  onDelete?: () => void
  onClose: () => void
}) {
  const cardRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!message || reduced || !cardRef.current) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        cardRef.current,
        { scale: 0.72, rotate: -6, y: 36, opacity: 0 },
        { scale: 1, rotate: -1, y: 0, opacity: 1, duration: 0.38, ease: 'back.out(1.5)' }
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
  const palette = VARIANT_PALETTES[message.variant] ?? VARIANT_PALETTES[3]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sticky note reader"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-5 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        ref={cardRef}
        {...openProps('paper', message.id)}
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-md flex-col items-center"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close note"
          className="mb-3 self-end cursor-pointer rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
        >
          <X className="size-5" />
        </button>

        <div
          className="peel-card relative w-full rounded-xl p-8 text-center shadow-2xl sm:p-10"
          style={{
            backgroundColor: palette.bg,
            color: palette.ink,
            boxShadow: `0 24px 70px ${palette.glow}`,
          }}
        >
          <span className="masking-tape -top-3 left-1/2 h-6 w-24 -translate-x-1/2 -rotate-1" />
          <div className="pointer-events-none absolute bottom-6 right-4 h-24 w-28 opacity-15">
            <DoodleArt doodle={message.doodle} stroke={palette.ink} />
          </div>

          <p className="text-xs font-bold uppercase tracking-wider opacity-70">
            {message.kind} · {formatRelativeTime(message.createdAt)}
          </p>

          <p className="relative z-10 my-5 break-words font-display text-2xl font-medium leading-[1.3] tracking-[-0.02em]">
            “{message.body}”
          </p>

          {message.songTitle && (
            <p className="mb-3 font-mono-tab text-xs font-bold">♪ {message.songTitle}</p>
          )}

          {message.senderMode === 'clue' && message.clueText && (
            <div className="mt-3 border-t border-black/15 pt-3">
              {message.clueRevealed || !isOwner ? (
                <p className="text-xs font-bold">
                  Clue ({message.cluePrompt || 'Hint'}): {message.clueText}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={onRevealClue}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black/85 px-4 py-1.5 text-xs font-bold text-white"
                >
                  <Eye className="size-3.5" />
                  Peel tape to reveal sender clue
                </button>
              )}
            </div>
          )}

          <p className="mt-4 text-sm font-bold">
            — {getSenderLabel(message, 'Somebody wey hide face', !isOwner)}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onToggleFavourite}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-neutral-900 shadow-lg hover:scale-[1.02]"
          >
            <Heart
              className="size-4"
              fill={favourite ? '#E04F5F' : 'none'}
              stroke={favourite ? '#E04F5F' : 'currentColor'}
            />
            {favourite ? 'Kept close' : 'Keep close'}
          </button>

          {isOwner && onTogglePin && (
            <button
              type="button"
              onClick={onTogglePin}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/25"
            >
              <Pin className={`size-3.5 ${message.pinned ? 'fill-current' : ''}`} />
              {message.pinned ? 'Pinned' : 'Pin'}
            </button>
          )}

          {isOwner && onShareCard && (
            <button
              type="button"
              onClick={onShareCard}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/25"
            >
              <Share2 className="size-3.5" />
              Share card
            </button>
          )}
        </div>

        {isOwner && (
          <div className="mt-3 flex items-center gap-4 text-xs font-semibold text-white/80">
            {onArchive && (
              <button
                type="button"
                onClick={onArchive}
                className="inline-flex cursor-pointer items-center gap-1 underline"
              >
                <Archive className="size-3.5" />
                Put away
              </button>
            )}
            {onReport && (
              <button
                type="button"
                onClick={onReport}
                className="inline-flex cursor-pointer items-center gap-1 underline hover:text-rose-300"
              >
                <Flag className="size-3.5" />
                Report
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="inline-flex cursor-pointer items-center gap-1 underline hover:text-rose-300"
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
