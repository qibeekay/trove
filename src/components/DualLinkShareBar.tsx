import { Check, Copy, Disc3, MessageSquareHeart, Share2 } from 'lucide-react'
import { publicLinkDisplay } from '../data/catalog'

interface DualLinkShareBarProps {
  handle: string
  copiedKind: 'message' | 'mixtape' | null
  onCopyMessageLink: () => void
  onCopyMixtapeLink: () => void
  onNativeShareLink: (kind: 'message' | 'mixtape') => void
  onShareMessageInvite: () => void
  onShareMixtapeInvite: () => void
}

/**
 * Displays the owner's two distinct shareable links side-by-side:
 * 1. Message Link (/:handle) — dedicated to wishes, memories & clues
 * 2. Mixtape Link (/:handle/mixtape) — dedicated to Spotify song & playlist drops
 * Each produces its own distinct Open Graph / X social preview card when pasted!
 */
export function DualLinkShareBar({
  handle,
  copiedKind,
  onCopyMessageLink,
  onCopyMixtapeLink,
  onNativeShareLink,
  onShareMessageInvite,
  onShareMixtapeInvite,
}: DualLinkShareBarProps) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {/* 1. Message / Wish Link */}
      <div
        className="flex flex-col justify-between gap-3 rounded-2xl p-4"
        style={{
          backgroundColor: 'var(--t-surface)',
          color: 'var(--t-ink)',
          border: '1px solid var(--t-border-strong)',
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 font-mono-tab text-[11px] font-bold uppercase tracking-wider opacity-75">
              <MessageSquareHeart className="size-3.5" />
              1. Link for Wishes & Messages
            </p>
            <p className="mt-1 truncate font-mono-tab text-xs font-bold sm:text-sm">
              {publicLinkDisplay(handle, 'message')}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCopyMessageLink}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold"
            style={{ backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-ink)' }}
          >
            {copiedKind === 'message' ? (
              <Check className="size-3.5" />
            ) : (
              <Copy className="size-3.5" />
            )}
            {copiedKind === 'message' ? 'Message link copied!' : 'Copy message link'}
          </button>
          <button
            type="button"
            onClick={() => onNativeShareLink('message')}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold"
            style={{ border: '1px solid var(--t-border-strong)' }}
          >
            <Share2 className="size-3.5" />
            Share
          </button>
          <button
            type="button"
            onClick={onShareMessageInvite}
            className="cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold underline underline-offset-4 opacity-85 hover:opacity-100"
          >
            Status card
          </button>
        </div>
      </div>

      {/* 2. Spotify Mixtape / Playlist Link */}
      <div
        className="flex flex-col justify-between gap-3 rounded-2xl p-4"
        style={{
          backgroundColor: 'var(--t-surface)',
          color: 'var(--t-ink)',
          border: '1px solid var(--t-border-strong)',
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 font-mono-tab text-[11px] font-bold uppercase tracking-wider text-[#1DB954]">
              <Disc3 className="size-3.5" />
              2. Link for Spotify Mixtape Drops
            </p>
            <p className="mt-1 truncate font-mono-tab text-xs font-bold sm:text-sm">
              {publicLinkDisplay(handle, 'mixtape')}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCopyMixtapeLink}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1DB954] px-3.5 py-2 text-xs font-bold text-[#051A0C]"
          >
            {copiedKind === 'mixtape' ? (
              <Check className="size-3.5" />
            ) : (
              <Copy className="size-3.5" />
            )}
            {copiedKind === 'mixtape' ? 'Playlist link copied!' : 'Copy playlist link'}
          </button>
          <button
            type="button"
            onClick={() => onNativeShareLink('mixtape')}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold"
            style={{ border: '1px solid var(--t-border-strong)' }}
          >
            <Share2 className="size-3.5" />
            Share
          </button>
          <button
            type="button"
            onClick={onShareMixtapeInvite}
            className="cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold underline underline-offset-4 opacity-85 hover:opacity-100"
          >
            Mixtape card
          </button>
        </div>
      </div>
    </div>
  )
}
