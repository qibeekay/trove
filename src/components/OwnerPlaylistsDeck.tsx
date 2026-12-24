import { useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Disc3,
  ExternalLink,
  Flag,
  Heart,
  Music2,
  Pause,
  Play,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react'
import { useSpotifyResolveQuery } from '../api/queries'
import {
  DEFAULT_PLAYLIST_DRAFT,
  formatRelativeTime,
  getPlaylistSenderLabel,
  publicLinkDisplay,
  VARIANT_PALETTES,
} from '../data/catalog'
import type { CueName, PlaylistDraft, PlaylistDrop } from '../types/trove'
import { VisitorSpotifySection } from './VisitorSpotifySection'

const FEATURED_WAVE = [35, 68, 46, 92, 58, 84, 38, 72, 95, 52, 66, 40]

/** Tactile concentric-grooved vinyl pressing disc with optional pivoting turntable tonearm */
function PressingDisc({
  color,
  grooveFill,
  labelTitle,
  labelSub,
  spinning,
  showArm,
}: {
  color: string
  grooveFill: number
  labelTitle: string
  labelSub: string
  spinning: boolean
  showArm?: boolean
}) {
  const rings = 9
  const activeRings = Math.max(1, Math.round(rings * Math.min(1, Math.max(0.18, grooveFill))))

  return (
    <div className="relative size-44 shrink-0 select-none">
      <svg
        viewBox="0 0 240 240"
        className={`size-full drop-shadow-[0_18px_28px_rgba(0,0,0,0.42)] ${
          spinning ? 'animate-reel' : ''
        }`}
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx="120"
          cy="120"
          r="112"
          fill="#141315"
          stroke="rgba(244,240,232,0.14)"
          strokeWidth="1.2"
        />
        {Array.from({ length: rings }, (_, i) => {
          const r = 104 - i * 7
          const isLit = i >= rings - activeRings
          return (
            <circle
              key={r}
              cx="120"
              cy="120"
              r={r}
              stroke={isLit ? color : 'rgba(244,240,232,0.14)'}
              strokeOpacity={isLit ? 0.78 : 0.85}
              strokeWidth={isLit ? '1.4' : '0.9'}
            />
          )
        })}
        {/* Specular vinyl highlight arc */}
        <path
          d="M64 74 A76 76 0 0 1 112 46"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Colored center record label */}
        <circle cx="120" cy="120" r="37" fill={color} />
        <circle
          cx="120"
          cy="120"
          r="31"
          fill="none"
          stroke="rgba(16,12,14,0.22)"
          strokeWidth="0.9"
          strokeDasharray="3 3"
        />
        <text
          x="120"
          y="114"
          textAnchor="middle"
          fill="#150C10"
          fontSize="7.5"
          fontWeight="700"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {labelTitle.slice(0, 14)}
        </text>
        <text
          x="120"
          y="134"
          textAnchor="middle"
          fill="rgba(21,12,16,0.72)"
          fontSize="6"
          fontFamily="Martian Mono, monospace"
        >
          {labelSub.slice(0, 14)}
        </text>
        <circle cx="120" cy="120" r="5" fill="#141315" />
      </svg>

      {showArm && (
        <svg
          viewBox="0 0 120 150"
          className="pointer-events-none absolute -right-4 -top-3 h-28 w-24 origin-[88px_22px] transition-transform duration-300"
          style={{ transform: `rotate(${spinning ? 20 : -4}deg)` }}
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="88"
            cy="22"
            r="14"
            fill="#2A272C"
            stroke="rgba(244,240,232,0.35)"
            strokeWidth="1.5"
          />
          <circle cx="88" cy="22" r="5" fill="#D5CFC7" />
          <path
            d="M86 30 L74 108 L64 128"
            stroke="#E7E1D7"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x="55"
            y="122"
            width="13"
            height="19"
            rx="2.5"
            transform="rotate(20 61 131)"
            fill="#F4F0E8"
            stroke="#161417"
            strokeWidth="1"
          />
        </svg>
      )}
    </div>
  )
}

interface OwnerPlaylistsDeckProps {
  ownerName: string
  ownerHandle?: string
  playlists: PlaylistDrop[]
  readOnly?: boolean
  onAddPlaylist?: (draft: PlaylistDraft) => void
  addingPlaylist?: boolean
  onLike?: (id: string) => void
  onDelete?: (id: string) => void
  onReport?: (id: string) => void
  onShareCard?: (pl: PlaylistDrop) => void
  play: (cue: CueName) => void
}

export function OwnerPlaylistsDeck({
  ownerName,
  ownerHandle = 'amara',
  playlists,
  readOnly = false,
  onAddPlaylist,
  addingPlaylist = false,
  onLike,
  onDelete,
  onReport,
  onShareCard,
  play,
}: OwnerPlaylistsDeckProps) {
  const [showForm, setShowForm] = useState(false)
  const [featuredIdx, setFeaturedIdx] = useState(0)
  const [needleDropped, setNeedleDropped] = useState(false)
  const [showLinerSlip, setShowLinerSlip] = useState(false)
  const [localDraft, setLocalDraft] = useState<PlaylistDraft>(DEFAULT_PLAYLIST_DRAFT)

  const spotifyQuery = useSpotifyResolveQuery(showForm ? localDraft.spotifyUrl : '')

  const safeIdx = playlists.length > 0 ? featuredIdx % playlists.length : 0
  const featured = playlists[safeIdx] ?? null
  const featuredPalette = featured
    ? (VARIANT_PALETTES[featured.variant] ?? VARIANT_PALETTES[1])
    : VARIANT_PALETTES[1]
  const maxLikes = Math.max(12, ...playlists.map((p) => p.likes))
  const pad = (n: number) => String(n).padStart(2, '0')

  const toggleNeedle = () => {
    const next = !needleDropped
    setNeedleDropped(next)
    play(next ? 'needle' : 'tap')
  }

  const cueTrack = (idx: number, autoDrop = true) => {
    setFeaturedIdx(idx)
    setShowLinerSlip(false)
    if (autoDrop) {
      setNeedleDropped(true)
      play('needle')
    } else {
      play('tap')
    }
  }

  return (
    <div className="space-y-10">
      {/* Header Row matching Screenshot 2 */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium sm:text-sm" style={{ color: 'var(--t-ink-muted)' }}>
            Dedicated Spotify mixtape · Separate from wishes
          </p>
          <h3
            className="mt-1 font-display font-medium leading-[1.04] tracking-[-0.03em]"
            style={{ fontSize: 'clamp(1.85rem, 3.6vw, 2.9rem)', color: 'var(--t-ink)' }}
          >
            Spin what friends queued for {ownerName}.
          </h3>
        </div>

        {!readOnly && onAddPlaylist && (
          <button
            type="button"
            onClick={() => {
              play('tap')
              setShowForm((s) => !s)
            }}
            className="inline-flex cursor-pointer items-center gap-2 self-start whitespace-nowrap rounded-lg px-5 py-2.5 text-xs font-semibold transition-transform hover:scale-[1.02] active:scale-[0.98] sm:text-sm md:self-auto"
            style={{ backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-ink)' }}
          >
            <Plus className="size-4" />
            {showForm ? 'Close drop form' : 'Drop a Spotify link'}
          </button>
        )}
      </div>

      {/* Inline 3-Step Vinyl Pressing Studio Drawer */}
      {showForm && onAddPlaylist && (
        <VisitorSpotifySection
          embeddedInDeck
          recipientName={ownerName}
          signedOnly={false}
          draft={localDraft}
          onUpdate={(patch) => setLocalDraft((prev) => ({ ...prev, ...patch }))}
          resolvedSpotify={spotifyQuery.data ?? null}
          resolvingSpotify={spotifyQuery.isFetching}
          sending={addingPlaylist}
          error={null}
          justSubmitted={null}
          onResetSubmitted={() => {}}
          onSubmit={() => {
            onAddPlaylist({
              ...localDraft,
              title: localDraft.title.trim() || spotifyQuery.data?.title || '',
              thumbnailUrl: spotifyQuery.data?.thumbnailUrl || '',
            })
            setLocalDraft(DEFAULT_PLAYLIST_DRAFT)
            setFeaturedIdx(0)
            setNeedleDropped(true)
            setShowForm(false)
          }}
          play={play}
        />
      )}

      {playlists.length === 0 ? (
        <div
          className="rounded-3xl p-10 text-center"
          style={{
            backgroundColor: 'var(--t-surface)',
            border: '1px dashed var(--t-border-strong)',
          }}
        >
          <Disc3 className="mx-auto size-10 opacity-40" />
          <p className="mt-3 font-display text-lg font-semibold">
            No Spotify songs or playlists pressed for {ownerName} yet.
          </p>
          <p className="mt-1 text-xs" style={{ color: 'var(--t-ink-muted)' }}>
            Copy your Mixtape link above to invite friends to drop a song or playlist for 2027.
          </p>
        </div>
      ) : (
        <>
          {/* Featured Interactive Turntable Stage + Cream Polaroid Sleeve (Screenshot 3) */}
          {featured && (
            <div
              className="relative overflow-hidden rounded-3xl p-6 shadow-xl sm:p-8 md:p-10"
              style={{
                backgroundColor: 'var(--t-surface)',
                color: 'var(--t-ink)',
                border: '1px solid var(--t-border)',
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full opacity-20 blur-3xl transition-colors duration-500"
                style={{ backgroundColor: featuredPalette.bg }}
              />

              <div className="relative z-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                {/* Left Column: Track Controls & Spotify Embed */}
                <div className="space-y-6 lg:col-span-6">
                  <div className="space-y-3">
                    <p
                      className="font-mono-tab text-xs uppercase tracking-wider"
                      style={{ color: 'var(--t-ink-muted)' }}
                    >
                      Side A · No. {pad(safeIdx + 1)} of {pad(playlists.length)}
                    </p>
                    <h4
                      className="font-display font-semibold leading-[1.06] tracking-[-0.03em]"
                      style={{ fontSize: 'clamp(1.75rem, 3vw, 2.45rem)', color: 'var(--t-ink)' }}
                    >
                      {featured.title}
                    </h4>
                    <p
                      className="max-w-[44ch] text-sm leading-relaxed"
                      style={{ color: 'var(--t-ink-muted)' }}
                    >
                      “{featured.note}”
                    </p>
                  </div>

                  {/* Pill Controls: Drop/Lift the needle · Liner notes slip · Share */}
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={toggleNeedle}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-transform hover:scale-[1.02] active:scale-[0.97]"
                      style={{
                        backgroundColor: needleDropped ? '#1DB954' : 'var(--t-accent)',
                        color: needleDropped ? '#061A0D' : 'var(--t-accent-ink)',
                      }}
                    >
                      {needleDropped ? (
                        <>
                          <Pause className="size-4 fill-current" />
                          Lift the needle
                        </>
                      ) : (
                        <>
                          <Play className="size-4 fill-current" />
                          Drop the needle
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        play('tap')
                        setShowLinerSlip((r) => !r)
                      }}
                      className="cursor-pointer rounded-full px-4 py-2.5 text-xs font-semibold transition-colors"
                      style={{
                        border: '1px solid var(--t-border-strong)',
                        color: 'var(--t-ink)',
                        backgroundColor: showLinerSlip ? 'var(--t-surface-alt)' : 'transparent',
                      }}
                    >
                      {showLinerSlip ? 'Show sleeve' : 'Liner notes slip'}
                    </button>

                    {!readOnly && onShareCard && (
                      <button
                        type="button"
                        onClick={() => onShareCard(featured)}
                        aria-label="Share playlist as card"
                        title="Share as card"
                        className="cursor-pointer rounded-full p-2.5 transition-colors"
                        style={{
                          border: '1px solid var(--t-border)',
                          color: 'var(--t-ink)',
                        }}
                      >
                        <Share2 className="size-4" />
                      </button>
                    )}
                  </div>

                  {/* Playable Spotify Embed reveals on needle drop */}
                  {needleDropped && featured.embedUrl && (
                    <div className="pt-1">
                      <iframe
                        title={`Spotify player for ${featured.title}`}
                        src={featured.embedUrl}
                        width="100%"
                        height="152"
                        loading="lazy"
                        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                        className="rounded-xl border-0 shadow-lg"
                      />
                    </div>
                  )}

                  {/* Segmented Scrubber (< 01 ━━━ ─── ─── 03 >) */}
                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        cueTrack((safeIdx - 1 + playlists.length) % playlists.length, needleDropped)
                      }
                      aria-label="Previous pressing"
                      className="cursor-pointer rounded-full p-1.5 opacity-75 hover:opacity-100"
                    >
                      <ChevronLeft className="size-4" />
                    </button>
                    <span className="font-mono-tab text-xs opacity-75">{pad(safeIdx + 1)}</span>
                    <div className="flex max-w-[240px] flex-1 items-center gap-1.5">
                      {playlists.map((p, idx) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => cueTrack(idx, needleDropped)}
                          aria-label={`Select ${p.title}`}
                          className="h-1 flex-1 cursor-pointer rounded-full transition-all"
                          style={{
                            backgroundColor:
                              idx === safeIdx ? 'var(--t-accent)' : 'var(--t-border-strong)',
                            opacity: idx === safeIdx ? 1 : 0.45,
                          }}
                        />
                      ))}
                    </div>
                    <span className="font-mono-tab text-xs opacity-55">
                      {pad(playlists.length)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        cueTrack((safeIdx + 1) % playlists.length, needleDropped)
                      }
                      aria-label="Next pressing"
                      className="cursor-pointer rounded-full p-1.5 opacity-75 hover:opacity-100"
                    >
                      <ChevronRight className="size-4" />
                    </button>
                  </div>
                </div>

                {/* Right Column: Tilted Cream Polaroid Sleeve + Peeking Vinyl OR Thermal Slip */}
                <div className="flex min-h-[290px] items-center justify-center py-2 sm:min-h-[320px] lg:col-span-6">
                  {showLinerSlip ? (
                    <div className="w-full max-w-[300px] rotate-2 bg-[#F5F1E7] text-[#171512] shadow-[0_24px_50px_-18px_rgba(0,0,0,0.55)]">
                      <div className="ticket-edge-top" />
                      <div className="font-mono-tab space-y-3 px-6 py-5">
                        <div className="flex items-center justify-between text-[11px] opacity-65">
                          <span>trove mixtape</span>
                          <span>No. {pad(safeIdx + 1)}00</span>
                        </div>
                        <div className="border-t border-dashed border-neutral-400 pt-3">
                          <p className="font-display text-lg font-bold leading-tight">
                            {featured.title}
                          </p>
                          <p className="mt-0.5 text-xs opacity-70">
                            Curated by {getPlaylistSenderLabel(featured)}
                          </p>
                        </div>
                        <div className="space-y-1.5 border-t border-dashed border-neutral-400 pt-3 text-[11px]">
                          <div className="flex justify-between gap-2">
                            <span className="opacity-60">Vibe</span>
                            <span className="text-right font-medium">{featured.vibe}</span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="opacity-60">Length</span>
                            <span className="font-medium">
                              {featured.trackCount}{' '}
                              {featured.trackCount === 1 ? 'track' : 'tracks'}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="opacity-60">Dropped</span>
                            <span className="font-medium">
                              {formatRelativeTime(featured.createdAt)}
                            </span>
                          </div>
                        </div>
                        <div className="border-t border-dashed border-neutral-400 pt-3">
                          <p className="mb-1 text-[10px] uppercase opacity-55">Liner note</p>
                          <p className="text-xs italic leading-relaxed">“{featured.note}”</p>
                        </div>
                        <div className="flex items-center justify-between border-t border-dashed border-neutral-400 pt-3">
                          <span className="font-display text-base font-bold">
                            {featured.likes} hearts
                          </span>
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                            style={{
                              backgroundColor: featuredPalette.bg,
                              color: featuredPalette.ink,
                            }}
                          >
                            SIDE A
                          </span>
                        </div>
                      </div>
                      <div className="ticket-edge-bottom" />
                    </div>
                  ) : (
                    <div className="relative flex -rotate-2 items-center pr-16 sm:pr-24">
                      {/* Peeking concentric-grooved disc sliding out on needle drop */}
                      <div
                        aria-hidden="true"
                        className={`absolute right-0 flex size-48 items-center justify-center rounded-full shadow-[0_18px_36px_rgba(0,0,0,0.5)] transition-all duration-300 sm:right-2 sm:size-56 ${
                          needleDropped ? 'animate-reel translate-x-5' : ''
                        }`}
                        style={{
                          background:
                            'repeating-radial-gradient(circle at center, #141214 0px, #141214 2px, rgba(201,149,91,0.42) 3px, #1B1715 4px)',
                          border: '1px solid rgba(201,149,91,0.38)',
                        }}
                      >
                        <div
                          className="flex size-16 items-center justify-center rounded-full"
                          style={{ backgroundColor: featuredPalette.bg }}
                        >
                          <div className="size-4 rounded-full bg-[#111012]" />
                        </div>
                      </div>

                      {/* Cream Polaroid-style Record Sleeve */}
                      <div className="relative z-10 w-[238px] rounded-[4px] bg-[#F5F1E7] p-3.5 pb-4 text-[#171512] shadow-[0_26px_54px_-16px_rgba(0,0,0,0.62)] sm:w-[274px]">
                        <div
                          className="relative flex aspect-square flex-col justify-between overflow-hidden rounded-[2px] p-4"
                          style={{
                            background: `linear-gradient(145deg, ${featuredPalette.bg} 0%, ${featuredPalette.back} 100%)`,
                            color: featuredPalette.ink,
                          }}
                        >
                          <div className="font-mono-tab flex items-center justify-between text-[11px] font-semibold opacity-80">
                            <span className="truncate">
                              {publicLinkDisplay(ownerHandle, 'mixtape')}
                            </span>
                            <Music2 className="size-3.5 shrink-0" />
                          </div>

                          {/* Pill Equalizer Waveform Bars */}
                          <div
                            className="my-auto flex h-12 items-end gap-1.5 px-1 opacity-85"
                            aria-hidden="true"
                          >
                            {FEATURED_WAVE.map((h, i) => (
                              <span
                                key={i}
                                className="flex-1 rounded-full bg-current transition-all duration-300"
                                style={{
                                  height: needleDropped ? `${h}%` : `${Math.max(22, h * 0.45)}%`,
                                }}
                              />
                            ))}
                          </div>

                          <p className="line-clamp-2 font-display text-xl font-bold leading-[1.06] tracking-tight">
                            {featured.title}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-3">
                          <div className="min-w-0">
                            <p className="truncate font-display text-sm font-bold">
                              {featured.senderMode === 'signed' && featured.senderName
                                ? featured.senderName
                                : 'Anonymous'}
                            </p>
                            <p className="truncate text-[11px] opacity-65">{featured.vibe}</p>
                          </div>
                          <span className="font-mono-tab shrink-0 text-[10px] font-semibold opacity-60">
                            {featured.trackCount} trk
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Sinusoidal Soundwave Divider */}
          <div className="flex items-center gap-4" aria-hidden="true">
            <svg
              viewBox="0 0 600 24"
              className="h-5 w-full opacity-45"
              fill="none"
              preserveAspectRatio="none"
            >
              <path
                d="M0 12 Q15 2 30 12 T60 12 T90 12 T120 12 T150 12 T180 12 T210 12 T240 12 T270 12 T300 12 T330 12 T360 12 T390 12 T420 12 T450 12 T480 12 T510 12 T540 12 T570 12 T600 12"
                stroke="currentColor"
                strokeWidth="1.4"
              />
            </svg>
            <span className="font-mono-tab whitespace-nowrap text-[11px] opacity-60">
              {playlists.length} {playlists.length === 1 ? 'pressing' : 'pressings'}
            </span>
          </div>

          {/* 3-Column Open Vinyl Pressing Shelf (Screenshot 5) */}
          <div className="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {playlists.map((pl, idx) => {
              const pal = VARIANT_PALETTES[pl.variant] ?? VARIANT_PALETTES[1]
              const isFeatured = featured?.id === pl.id
              const isSpinning = isFeatured && needleDropped
              const fillRatio = pl.likes / maxLikes
              const curatorName =
                pl.senderMode === 'signed' && pl.senderName ? pl.senderName : 'Anonymous'

              return (
                <article
                  key={pl.id}
                  className="flex flex-col pt-4"
                  style={{
                    borderTop: `1.5px solid ${
                      isFeatured ? 'var(--t-ink)' : 'var(--t-border)'
                    }`,
                  }}
                >
                  <div className="mb-5 flex items-center justify-between text-xs">
                    <span className="font-semibold">
                      {isSpinning ? 'Spinning now' : pl.vibe}
                    </span>
                    <span className="font-mono-tab opacity-60">
                      {pl.trackCount} {pl.trackCount === 1 ? 'track' : 'tracks'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => cueTrack(idx, true)}
                    aria-label={`Cue ${pl.title} on the turntable`}
                    className="group flex cursor-pointer items-center justify-center py-3 focus:outline-none"
                  >
                    <div className="transition-transform duration-300 group-hover:scale-[1.04]">
                      <PressingDisc
                        color={pal.bg}
                        grooveFill={fillRatio}
                        labelTitle={curatorName}
                        labelSub={`SIDE ${idx % 2 === 0 ? 'A' : 'B'}`}
                        spinning={isSpinning}
                        showArm={isFeatured}
                      />
                    </div>
                  </button>

                  <div className="mt-4 flex flex-1 flex-col justify-between gap-3">
                    <div>
                      <h4 className="font-display text-lg font-semibold leading-snug tracking-tight">
                        {pl.title}
                      </h4>
                      <p
                        className="mt-1 line-clamp-2 text-sm leading-relaxed"
                        style={{ color: 'var(--t-ink-muted)' }}
                      >
                        “{pl.note}”
                      </p>
                      {pl.senderMode === 'clue' && pl.clueText && (
                        <p
                          className="mt-1.5 text-xs italic"
                          style={{ color: 'var(--t-ink-muted)' }}
                        >
                          Clue: {pl.clueText}
                        </p>
                      )}
                    </div>

                    <div
                      className="flex items-center justify-between gap-2 pt-3 text-xs"
                      style={{
                        borderTop: '1px solid var(--t-border)',
                        color: 'var(--t-ink-muted)',
                      }}
                    >
                      <span className="truncate font-medium">
                        {curatorName} ·{' '}
                        <span className="font-mono-tab">{formatRelativeTime(pl.createdAt)}</span>
                      </span>

                      <div className="flex shrink-0 items-center gap-1">
                        {pl.spotifyUrl && (
                          <a
                            href={pl.spotifyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Open on Spotify"
                            title="Open on Spotify"
                            className="rounded p-1.5 opacity-75 hover:opacity-100"
                          >
                            <ExternalLink className="size-3.5" />
                          </a>
                        )}
                        {!readOnly && onLike && (
                          <button
                            type="button"
                            onClick={() => {
                              play('keep')
                              onLike(pl.id)
                            }}
                            aria-label={`Like (${pl.likes})`}
                            className="font-mono-tab inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 hover:opacity-100"
                          >
                            <Heart
                              className="size-3.5"
                              fill={pl.likes > 0 ? 'currentColor' : 'none'}
                            />
                            {pl.likes}
                          </button>
                        )}
                        {!readOnly && onShareCard && (
                          <button
                            type="button"
                            onClick={() => onShareCard(pl)}
                            aria-label="Share playlist card"
                            className="cursor-pointer rounded p-1.5 hover:opacity-100"
                          >
                            <Share2 className="size-3.5" />
                          </button>
                        )}
                        {!readOnly && onReport && (
                          <button
                            type="button"
                            onClick={() => onReport(pl.id)}
                            aria-label="Report playlist"
                            className="cursor-pointer rounded p-1.5 opacity-60 hover:opacity-100"
                          >
                            <Flag className="size-3.5" />
                          </button>
                        )}
                        {!readOnly && onDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(pl.id)}
                            aria-label="Remove playlist"
                            className="cursor-pointer rounded p-1.5 opacity-60 hover:opacity-100"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
