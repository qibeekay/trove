import { Heart, Pin } from 'lucide-react'
import { DoodleArt } from '../../components/DoodleArt'
import { formatRelativeTime, getSenderLabel, VARIANT_PALETTES } from '../../data/catalog'
import type { ObjectProps } from '../../types/trove'
import { useSignalNumber } from '../../utils/sound'

/**
 * Folder B's signature masking-taped, peeled-corner sticky note object.
 * Driven by `u` (0 -> 1) so notes smoothly unfold onto the desk when morphing from Lanterns, Receipt, or Mixtape.
 */
export function PaperObject({ message, u, favourite }: ObjectProps) {
  const val = useSignalNumber(u)
  const palette = VARIANT_PALETTES[message.variant] ?? VARIANT_PALETTES[3]
  const contentOpacity = val <= 0.3 ? 0 : Math.min(1, (val - 0.3) / 0.45)

  return (
    <div
      className="peel-card absolute inset-0 flex flex-col justify-between rounded-[4px] p-5 text-left shadow-[0_14px_30px_-14px_rgba(0,0,0,0.28)]"
      style={{
        backgroundColor: palette.bg,
        color: palette.ink,
      }}
    >
      <span
        className="masking-tape -top-2.5 left-1/2 h-5 w-20 -translate-x-1/2 -rotate-1"
        aria-hidden="true"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-8 right-3 h-20 w-24 opacity-[0.14]"
        style={{ opacity: contentOpacity * 0.14 }}
      >
        <DoodleArt doodle={message.doodle ?? 'arc'} stroke={palette.ink} />
      </div>

      <div
        style={{ opacity: contentOpacity }}
        className="relative z-10 flex items-center justify-between gap-2 text-[11px] font-semibold"
      >
        <span className="uppercase opacity-75">
          {message.kind} · {formatRelativeTime(message.createdAt)}
        </span>
        <span className="flex items-center gap-1">
          {message.pinned && <Pin className="size-3.5 fill-current" />}
          {!message.opened && (
            <span className="rounded bg-black/80 px-1.5 py-0.5 font-mono-tab text-[9px] font-bold text-white">
              NEW
            </span>
          )}
        </span>
      </div>

      <p
        style={{ opacity: contentOpacity }}
        className="relative z-10 my-2 line-clamp-4 break-words font-display text-[17px] font-medium leading-[1.34] tracking-[-0.015em]"
      >
        “{message.body}”
      </p>

      <div
        style={{ opacity: contentOpacity }}
        className="relative z-10 flex items-center justify-between gap-2 border-t border-black/15 pt-2 text-xs font-bold"
      >
        <span className="truncate">{getSenderLabel(message, 'Anonymous')}</span>
        {(favourite || message.keptClose) && (
          <Heart className="size-3.5 shrink-0 fill-current" aria-label="Kept close" />
        )}
      </div>
    </div>
  )
}
