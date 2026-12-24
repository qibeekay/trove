import { Star } from 'lucide-react'
import { formatRelativeTime, getSenderLabel } from '../../data/catalog'
import type { ObjectProps, TroveMessage } from '../../types/trove'
import { useSignalNumber } from '../../utils/sound'

export function receiptPrice(msg: TroveMessage): string {
  if (msg.keptClose || msg.pinned) return 'PRICELESS'
  if (msg.kind === 'memory') return 'NO REFUNDS'
  if (msg.kind === 'wish') return '0.00 FREE'
  return '0.00 ODDLY'
}

export function receiptTag(msg: TroveMessage): string {
  if (msg.kind === 'memory') return 'CORE MEMORY'
  if (msg.kind === 'wish') return 'GOOD WISH'
  return 'GIST / NOTE'
}

const TREATMENTS: Record<number, string> = {
  1: 'bg-rc-ink px-1.5 text-rc-paper',
  2: 'px-1.5 outline outline-[1.5px] -outline-offset-1 outline-rc-ink',
  3: 'underline decoration-double decoration-[1.5px] underline-offset-2',
  4: 'font-extrabold',
  5: 'bg-rc-go px-1.5 text-rc-ink',
  6: 'border-b-2 border-rc-ink',
}

export function ReceiptObject({ message, u, open = false, favourite }: ObjectProps) {
  const val = useSignalNumber(u)
  const inkOpacity = val <= 0.25 ? 0 : Math.min(1, (val - 0.25) / 0.4)
  const treatment = TREATMENTS[message.variant] ?? TREATMENTS[1]
  const tag = receiptTag(message)

  return (
    <div className="absolute inset-0 overflow-hidden bg-rc-paper text-left font-rc text-rc-ink">
      <div style={{ opacity: inkOpacity }} className="flex h-[62px] items-center gap-3 px-4">
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-sm font-bold uppercase leading-5">
            <span className="truncate">{getSenderLabel(message, 'NO NAME (GHOST)')}</span>
            {(favourite || message.keptClose) && (
              <Star aria-label="Starred" className="size-3.5 shrink-0 fill-current" />
            )}
            {!message.opened && (
              <span className="bg-rc-go px-1 text-[10px] font-extrabold text-rc-ink">NEW</span>
            )}
          </span>
          <span className={`mt-0.5 inline-block text-[11px] font-bold uppercase leading-4 ${treatment}`}>
            {message.variant === 4 ? `** ${tag} **` : tag}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-xs font-bold uppercase leading-5 sm:text-sm">
            {receiptPrice(message)}
          </span>
          <span className="block text-[11px] uppercase leading-4 text-rc-faint">
            {open ? 'Roll up −' : 'Unroll +'}
          </span>
        </span>
      </div>
    </div>
  )
}

export function PrintedReceiptBody({
  message,
  isOwner = false,
  onRevealClue,
}: {
  message: TroveMessage
  isOwner?: boolean
  onRevealClue?: () => void
}) {
  return (
    <div className="space-y-2 px-4 pb-3 pt-1 font-rc text-rc-ink">
      <p className="break-words text-pretty text-sm font-medium leading-relaxed sm:text-[15px]">
        “{message.body}”
      </p>
      {message.songTitle && (
        <p className="text-xs font-bold uppercase">♪ IN-STORE AUDIO: {message.songTitle}</p>
      )}
      {message.senderMode === 'clue' && message.clueText && (
        <div className="border-t border-dashed border-rc-faint pt-2 text-xs">
          {message.clueRevealed || !isOwner ? (
            <p className="font-bold uppercase">
              CLUE ({message.cluePrompt || 'HINT'}): “{message.clueText}”
            </p>
          ) : (
            <button
              type="button"
              onClick={onRevealClue}
              className="cursor-pointer bg-rc-go px-2.5 py-1 text-xs font-extrabold uppercase text-rc-ink"
            >
              [PRINT REDACTED CLUE]
            </button>
          )}
        </div>
      )}
      <p className="text-[11px] uppercase text-rc-faint">
        {message.senderMode === 'signed' && message.senderName
          ? `FULL CHEST: ${message.senderName} · ${formatRelativeTime(message.createdAt)}`
          : message.senderMode === 'clue'
            ? `CUSTOMER DROPPED CLUE · ${formatRelativeTime(message.createdAt)}`
            : `HID FACE (NO NAME) · ${formatRelativeTime(message.createdAt)}`}
      </p>
    </div>
  )
}
