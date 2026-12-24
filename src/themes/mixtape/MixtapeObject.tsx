import { Disc3, Heart } from 'lucide-react'
import { formatRelativeTime, getSenderLabel, VARIANT_PALETTES } from '../../data/catalog'
import type { ObjectProps } from '../../types/trove'
import { useSignalNumber } from '../../utils/sound'

/**
 * Tactile C-90 cassette & pressing shell object:
 * Side A = Sweet Memories, Side B = Wishes, Gist & Clues.
 * Driven smoothly by `u` (0 -> 1) during WorldStage flight morphs.
 */
export function MixtapeObject({ message, u, open = false, favourite }: ObjectProps) {
  const val = useSignalNumber(u)
  const palette = VARIANT_PALETTES[message.variant] ?? VARIANT_PALETTES[4]
  const detailsOpacity = val <= 0.28 ? 0 : Math.min(1, (val - 0.28) / 0.45)
  const sideLabel = message.kind === 'memory' ? 'SIDE A · MEMORY' : 'SIDE B · WISH & GIST'

  return (
    <div
      className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-xl border p-4 text-left shadow-[0_18px_36px_-14px_rgba(0,0,0,0.75)]"
      style={{
        backgroundColor: '#1a181d',
        borderColor: open ? palette.bg : 'rgba(244, 240, 232, 0.16)',
        color: '#f4f0e8',
      }}
    >
      {/* Colored top J-card label band */}
      <div
        style={{ opacity: detailsOpacity, backgroundColor: palette.bg, color: palette.ink }}
        className="flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 font-mono-tab text-[10px] font-bold uppercase"
      >
        <span>{sideLabel}</span>
        <span className="flex items-center gap-1">
          {!message.opened && (
            <span className="rounded bg-black/80 px-1.5 py-0.2 text-[9px] text-white">UNPLAYED</span>
          )}
          {(favourite || message.keptClose) && <Heart className="size-3 fill-current" />}
        </span>
      </div>

      {/* Dual spoked cassette reel window */}
      <div
        style={{ opacity: detailsOpacity }}
        className="my-2 flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#111012] px-4 py-2"
        aria-hidden="true"
      >
        <Disc3
          className={`size-6 shrink-0 ${open ? 'animate-reel' : ''}`}
          style={{ color: palette.bg }}
        />
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full"
            style={{
              width: message.opened ? '72%' : '38%',
              backgroundColor: palette.bg,
            }}
          />
        </div>
        <Disc3
          className={`size-6 shrink-0 ${open ? 'animate-reel' : ''}`}
          style={{ color: '#c9955b' }}
        />
      </div>

      {/* Liner quote preview */}
      <p
        style={{ opacity: detailsOpacity }}
        className="line-clamp-2 break-words font-display text-sm font-medium leading-snug text-[#f4f0e8]"
      >
        “{message.body}”
      </p>

      {/* Bottom trapezoid screw bar */}
      <div
        style={{ opacity: detailsOpacity }}
        className="mt-2 flex items-center justify-between gap-2 border-t border-white/10 pt-2 text-[11px]"
      >
        <span className="truncate font-bold" style={{ color: palette.bg }}>
          {getSenderLabel(message, 'No name (Mystery DJ)')}
        </span>
        <span className="shrink-0 font-mono-tab text-[10px] text-[#a9a299]">
          {formatRelativeTime(message.createdAt)}
        </span>
      </div>
    </div>
  )
}
