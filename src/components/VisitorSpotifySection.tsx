import { useEffect, useState } from 'react'
import { CheckCircle2, ChevronLeft, ChevronRight, Music2 } from 'lucide-react'
import {
  parseSpotifyUrlClient,
  VARIANT_PALETTES,
  VIBE_OPTIONS,
} from '../data/catalog'
import type {
  CueName,
  PlaylistDraft,
  PlaylistDrop,
  SpotifyMeta,
  VariantId,
} from '../types/trove'

const PRESSING_ORDER: { id: VariantId; short: string }[] = [
  { id: 2, short: 'Violet' },
  { id: 3, short: 'Marigold' },
  { id: 1, short: 'Orange' },
  { id: 5, short: 'Cobalt' },
  { id: 6, short: 'Mint' },
  { id: 4, short: 'Coral' },
]

const WAVE_BARS = [32, 62, 44, 88, 56, 78, 40, 92, 54, 68]

interface VisitorSpotifySectionProps {
  recipientName: string
  signedOnly: boolean
  draft: PlaylistDraft
  onUpdate: (patch: Partial<PlaylistDraft>) => void
  resolvedSpotify: SpotifyMeta | null
  resolvingSpotify: boolean
  sending: boolean
  error: string | null
  justSubmitted: PlaylistDrop | null
  onResetSubmitted: () => void
  onSubmit: () => void
  play: (cue: CueName) => void
  embeddedInDeck?: boolean
}

export function VisitorSpotifySection({
  recipientName,
  signedOnly,
  draft,
  onUpdate,
  resolvedSpotify,
  resolvingSpotify,
  sending,
  error,
  justSubmitted,
  onResetSubmitted,
  onSubmit,
  play,
  embeddedInDeck = false,
}: VisitorSpotifySectionProps) {
  const [pressStep, setPressStep] = useState<1 | 2 | 3>(1)
  const [stepError, setStepError] = useState<string | null>(null)

  const parsed = parseSpotifyUrlClient(draft.spotifyUrl)
  const draftPalette = VARIANT_PALETTES[draft.variant] ?? VARIANT_PALETTES[4]
  const displayTitle = draft.title.trim() || resolvedSpotify?.title || 'Heavy Rotation Mix'

  // Auto-adjust trackCount to 1 when a single Spotify song/track is pasted
  useEffect(() => {
    if (parsed?.spotifyKind === 'track' && draft.trackCount === 12) {
      onUpdate({ trackCount: 1 })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parsed?.spotifyKind])

  // Auto-fill title when Spotify oEmbed resolves if user hasn't typed one yet
  useEffect(() => {
    if (resolvedSpotify?.title && !draft.title.trim()) {
      onUpdate({ title: resolvedSpotify.title })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedSpotify?.title])

  const isAnonymousOrClue = !signedOnly && draft.senderMode !== 'signed'

  return (
    <section
      id="recommend-spotify"
      aria-label={`Press a Spotify song or playlist for ${recipientName}`}
      className="space-y-6"
    >
      {!embeddedInDeck && (
        <div>
          <p
            className="text-xs font-medium sm:text-sm"
            style={{ color: 'var(--t-ink-muted)' }}
          >
            Dedicated Spotify mixtape · Songs, albums & playlists
          </p>
          <h2
            className="mt-1 font-display font-medium leading-[1.04] tracking-[-0.03em]"
            style={{ fontSize: 'clamp(1.9rem, 3.8vw, 3rem)', color: 'var(--t-ink)' }}
          >
            Press a Spotify record for {recipientName}.
          </h2>
        </div>
      )}

      <div
        className="relative overflow-hidden rounded-3xl p-6 shadow-xl sm:p-8 md:p-10"
        style={{
          backgroundColor: 'var(--t-surface)',
          color: 'var(--t-ink)',
          border: '1px solid var(--t-border-strong)',
        }}
      >
        {/* Soft radial color wash matching selected vinyl pressing */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 size-96 rounded-full opacity-25 blur-3xl transition-colors duration-500"
          style={{ backgroundColor: draftPalette.bg }}
        />

        {justSubmitted ? (
          <div className="relative z-10 flex flex-col items-center gap-4 py-6 text-center">
            <CheckCircle2 className="size-11 text-[#1DB954]" />
            <div>
              <h3 className="font-display text-2xl font-bold">
                “{justSubmitted.title}” pressed onto {recipientName}’s Side A!
              </h3>
              <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--t-ink-muted)' }}>
                Waiting on {recipientName}’s playable turntable now.
              </p>
            </div>
            {justSubmitted.embedUrl && (
              <iframe
                title={`Spotify preview of ${justSubmitted.title}`}
                src={justSubmitted.embedUrl}
                width="100%"
                height="152"
                loading="lazy"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                className="max-w-md rounded-xl border-0 shadow-lg"
              />
            )}
            <button
              type="button"
              onClick={() => {
                play('tap')
                setPressStep(1)
                onResetSubmitted()
              }}
              className="cursor-pointer rounded-full px-6 py-2.5 text-xs font-bold"
              style={{ backgroundColor: draftPalette.bg, color: draftPalette.ink }}
            >
              Press another song or playlist
            </button>
          </div>
        ) : (
          <>
            {/* 3-Step Progress Rail */}
            <div
              className="relative z-10 mb-8 flex flex-wrap items-center justify-between gap-4 pb-5"
              style={{ borderBottom: '1px solid var(--t-border)' }}
            >
              <div className="flex items-center gap-5 sm:gap-7">
                {(
                  [
                    { num: 1, label: 'Cue the link' },
                    { num: 2, label: 'Press the vinyl' },
                    { num: 3, label: 'Sign liner note' },
                  ] as const
                ).map((st) => {
                  const active = pressStep === st.num
                  const done = pressStep > st.num
                  return (
                    <button
                      key={st.num}
                      type="button"
                      onClick={() => {
                        play('tap')
                        setStepError(null)
                        setPressStep(st.num)
                      }}
                      className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap text-xs transition-opacity sm:text-sm"
                      style={{
                        color: active ? 'var(--t-ink)' : 'var(--t-ink-muted)',
                        opacity: active || done ? 1 : 0.6,
                      }}
                    >
                      <span
                        className="font-mono-tab inline-flex size-6 items-center justify-center rounded-full text-[11px] font-bold transition-colors"
                        style={{
                          backgroundColor: active
                            ? draftPalette.bg
                            : done
                              ? 'var(--t-accent)'
                              : 'transparent',
                          color: active
                            ? draftPalette.ink
                            : done
                              ? 'var(--t-accent-ink)'
                              : 'var(--t-ink-muted)',
                          border: active || done ? 'none' : '1px solid var(--t-border-strong)',
                        }}
                      >
                        0{st.num}
                      </span>
                      <span className={active ? 'font-semibold' : 'hidden font-medium sm:inline'}>
                        {st.label}
                      </span>
                    </button>
                  )
                })}
              </div>

              <span className="font-mono-tab hidden text-[11px] opacity-60 md:inline">
                Live pressing studio · Side A
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (pressStep < 3) {
                  if (pressStep === 1 && !parsed) {
                    setStepError('Paste a valid Spotify song, album, or playlist link first.')
                    return
                  }
                  setStepError(null)
                  play('tap')
                  setPressStep((s) => (s === 1 ? 2 : 3))
                  return
                }
                play('needle')
                onSubmit()
              }}
              className="relative z-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12"
            >
              {/* Left 3-Step Stage */}
              <div className="flex min-h-[265px] flex-col justify-between gap-6 lg:col-span-7">
                {pressStep === 1 && (
                  <div className="space-y-6">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="pl-spotify-url"
                        className="font-mono-tab block text-[11px] uppercase tracking-wider opacity-65"
                      >
                        Paste a Spotify song or playlist link
                      </label>
                      <input
                        id="pl-spotify-url"
                        type="text"
                        value={draft.spotifyUrl}
                        onChange={(e) => {
                          setStepError(null)
                          onUpdate({ spotifyUrl: e.target.value })
                        }}
                        placeholder="https://open.spotify.com/track/... or /playlist/..."
                        className="w-full bg-transparent py-3 text-base font-medium focus:outline-none"
                        style={{
                          color: 'var(--t-ink)',
                          borderBottom: `2px solid ${parsed ? '#1DB954' : 'var(--t-border-strong)'}`,
                        }}
                      />
                      {parsed && (
                        <p className="pt-1 text-xs font-semibold text-[#1DB954]">
                          {resolvingSpotify
                            ? `Reading Spotify ${parsed.spotifyKind}…`
                            : `Spotify ${parsed.spotifyKind} locked in — ready to press.`}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="pl-record-title"
                        className="font-mono-tab block text-[11px] uppercase tracking-wider opacity-65"
                      >
                        Name this record
                      </label>
                      <input
                        id="pl-record-title"
                        type="text"
                        maxLength={80}
                        value={draft.title}
                        onChange={(e) => onUpdate({ title: e.target.value })}
                        placeholder="e.g. Midnight Highway Cuts"
                        className="w-full bg-transparent py-2.5 font-display text-2xl font-medium tracking-tight focus:outline-none sm:text-3xl"
                        style={{
                          color: 'var(--t-ink)',
                          borderBottom: '1px solid var(--t-border-strong)',
                        }}
                      />
                    </div>

                    <div className="space-y-2 pt-1">
                      <span className="block text-xs opacity-60">Quick inspiration titles:</span>
                      <div className="flex flex-wrap gap-2">
                        {[
                          'Golden Hour Commute',
                          'No-Skip Heavy Rotation',
                          'After-Hours Rooftop',
                        ].map((sample) => (
                          <button
                            key={sample}
                            type="button"
                            onClick={() => {
                              play('tap')
                              onUpdate({ title: sample })
                            }}
                            className="cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium opacity-80 transition-opacity hover:opacity-100"
                            style={{
                              border: '1px solid var(--t-border-strong)',
                              color: 'var(--t-ink)',
                            }}
                          >
                            {sample}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {pressStep === 2 && (
                  <div className="space-y-7">
                    <div className="space-y-2.5">
                      <span className="font-mono-tab block text-[11px] uppercase tracking-wider opacity-65">
                        Choose the mood
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {VIBE_OPTIONS.map((v) => {
                          const active = draft.vibe === v
                          return (
                            <button
                              key={v}
                              type="button"
                              onClick={() => {
                                play('tap')
                                onUpdate({ vibe: v })
                              }}
                              className="cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition-all"
                              style={{
                                backgroundColor: active ? draftPalette.bg : 'transparent',
                                color: active ? draftPalette.ink : 'var(--t-ink)',
                                border: `1px solid ${
                                  active ? draftPalette.bg : 'var(--t-border-strong)'
                                }`,
                              }}
                            >
                              {v}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <span className="font-mono-tab block text-[11px] uppercase tracking-wider opacity-65">
                        Pick your vinyl pressing
                      </span>
                      <div className="flex flex-wrap items-center gap-4">
                        {PRESSING_ORDER.map(({ id, short }) => {
                          const pal = VARIANT_PALETTES[id]
                          const active = draft.variant === id
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => {
                                play('tap')
                                onUpdate({ variant: id })
                              }}
                              aria-label={pal.name}
                              className="group relative flex cursor-pointer flex-col items-center gap-1.5"
                            >
                              <span
                                className="flex size-11 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-110"
                                style={{
                                  background: `repeating-radial-gradient(circle at center, #141214 0px, #141214 2px, ${pal.bg} 3.2px, #171517 4.4px)`,
                                  outline: active
                                    ? `2.5px solid ${pal.bg}`
                                    : '1px solid rgba(128,128,128,0.35)',
                                  outlineOffset: '3px',
                                }}
                              >
                                <span
                                  className="size-4 rounded-full"
                                  style={{ backgroundColor: pal.bg }}
                                />
                              </span>
                              <span
                                className={`text-[10px] font-semibold ${
                                  active ? 'opacity-100' : 'opacity-55'
                                }`}
                              >
                                {short}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="max-w-sm space-y-2">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="pl-tracks-range"
                          className="font-mono-tab text-[11px] uppercase tracking-wider opacity-65"
                        >
                          Tracks on this side
                        </label>
                        <span className="font-mono-tab text-sm font-bold">
                          {draft.trackCount} {draft.trackCount === 1 ? 'song' : 'songs'}
                        </span>
                      </div>
                      <input
                        id="pl-tracks-range"
                        type="range"
                        min={1}
                        max={60}
                        value={draft.trackCount}
                        onChange={(e) => onUpdate({ trackCount: Number(e.target.value) })}
                        className="w-full cursor-pointer"
                        style={{ accentColor: draftPalette.bg }}
                      />
                    </div>
                  </div>
                )}

                {pressStep === 3 && (
                  <div className="space-y-6">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="pl-liner-note"
                        className="font-mono-tab block text-[11px] uppercase tracking-wider opacity-65"
                      >
                        Write the liner note for {recipientName}
                      </label>
                      <textarea
                        id="pl-liner-note"
                        rows={2}
                        maxLength={140}
                        value={draft.note}
                        onChange={(e) => onUpdate({ note: e.target.value })}
                        placeholder="Track 3 hits different when you’re driving home late..."
                        className="w-full resize-none bg-transparent py-2.5 text-base font-medium leading-relaxed focus:outline-none"
                        style={{
                          color: 'var(--t-ink)',
                          borderBottom: '1px solid var(--t-border-strong)',
                        }}
                      />
                      <p className="font-mono-tab text-right text-[10px] opacity-55">
                        {draft.note.length}/140
                      </p>
                    </div>

                    <div className="space-y-3">
                      {!signedOnly && (
                        <div
                          className="inline-flex rounded-full p-1"
                          style={{ border: '1px solid var(--t-border-strong)' }}
                        >
                          <button
                            type="button"
                            onClick={() => onUpdate({ senderMode: 'signed' })}
                            className="cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors"
                            style={{
                              backgroundColor: !isAnonymousOrClue ? draftPalette.bg : 'transparent',
                              color: !isAnonymousOrClue ? draftPalette.ink : 'var(--t-ink-muted)',
                            }}
                          >
                            Full chest (My name)
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdate({ senderMode: 'clue' })}
                            className="cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors"
                            style={{
                              backgroundColor: isAnonymousOrClue ? draftPalette.bg : 'transparent',
                              color: isAnonymousOrClue ? draftPalette.ink : 'var(--t-ink-muted)',
                            }}
                          >
                            Hide face + clue
                          </button>
                        </div>
                      )}

                      {isAnonymousOrClue ? (
                        <input
                          type="text"
                          maxLength={80}
                          value={draft.clueText}
                          onChange={(e) =>
                            onUpdate({
                              clueText: e.target.value,
                              senderMode: e.target.value.trim() ? 'clue' : 'anonymous',
                            })
                          }
                          placeholder="Drop a hint about your music taste (or leave blank to stay anonymous)..."
                          className="w-full bg-transparent py-2.5 text-sm font-medium focus:outline-none"
                          style={{
                            color: 'var(--t-ink)',
                            borderBottom: '1px solid var(--t-border-strong)',
                          }}
                        />
                      ) : (
                        <input
                          type="text"
                          maxLength={36}
                          value={draft.senderName}
                          onChange={(e) => onUpdate({ senderName: e.target.value })}
                          placeholder="Your name on the sleeve..."
                          className="w-full bg-transparent py-2.5 text-sm font-medium focus:outline-none"
                          style={{
                            color: 'var(--t-ink)',
                            borderBottom: '1px solid var(--t-border-strong)',
                          }}
                        />
                      )}
                    </div>
                  </div>
                )}

                {(stepError || error) && (
                  <p role="alert" className="text-xs font-bold text-rose-500">
                    {stepError || error}
                  </p>
                )}

                {/* Bottom Step Navigation */}
                <div className="flex items-center justify-between gap-3 pt-2">
                  {pressStep > 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        play('tap')
                        setStepError(null)
                        setPressStep((s) => (s === 3 ? 2 : 1))
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold"
                      style={{
                        border: '1px solid var(--t-border-strong)',
                        color: 'var(--t-ink)',
                      }}
                    >
                      <ChevronLeft className="size-3.5" />
                      Back
                    </button>
                  ) : (
                    <span className="text-xs opacity-55">Takes 20 seconds</span>
                  )}

                  {pressStep < 3 ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (pressStep === 1 && !parsed) {
                          setStepError(
                            'Paste a valid Spotify song, album, or playlist link first.'
                          )
                          return
                        }
                        setStepError(null)
                        play('tap')
                        setPressStep((s) => (s === 1 ? 2 : 3))
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-6 py-2.5 text-xs font-semibold transition-transform hover:scale-[1.03] active:scale-[0.97]"
                      style={{ backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-ink)' }}
                    >
                      Next step
                      <ChevronRight className="size-3.5" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={sending}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-transform hover:scale-[1.03] active:scale-[0.97] disabled:opacity-50"
                      style={{ backgroundColor: draftPalette.bg, color: draftPalette.ink }}
                    >
                      <Music2 className="size-4" />
                      {sending ? 'Pressing…' : 'Press onto Side A'}
                    </button>
                  )}
                </div>
              </div>

              {/* Right Live Polaroid Sleeve + Sliding Concentric Vinyl Preview */}
              <div className="flex flex-col items-center gap-5 lg:col-span-5">
                <div className="relative flex items-center py-2 pr-14 sm:pr-20">
                  <div
                    aria-hidden="true"
                    className="animate-reel absolute right-0 flex size-40 items-center justify-center rounded-full shadow-[0_14px_30px_rgba(0,0,0,0.45)] transition-all duration-300 sm:size-44"
                    style={{
                      right: pressStep === 1 ? '10px' : pressStep === 2 ? '-4px' : '-14px',
                      background: `repeating-radial-gradient(circle at center, #141214 0px, #141214 2px, ${draftPalette.bg} 3.1px, #1A181A 4.2px)`,
                      border: `1px solid ${draftPalette.bg}`,
                    }}
                  >
                    <div
                      className="flex size-12 items-center justify-center rounded-full"
                      style={{ backgroundColor: draftPalette.bg }}
                    >
                      <div className="size-3 rounded-full bg-[#111012]" />
                    </div>
                  </div>

                  <div className="relative z-10 w-[206px] -rotate-2 rounded-[4px] bg-[#F5F1E7] p-3 pb-3.5 text-[#171512] shadow-[0_22px_44px_-16px_rgba(0,0,0,0.55)] sm:w-[228px]">
                    <div
                      className="flex aspect-square flex-col justify-between rounded-[2px] p-3.5 transition-colors duration-300"
                      style={{
                        background: `linear-gradient(145deg, ${draftPalette.bg} 0%, ${draftPalette.back} 100%)`,
                        color: draftPalette.ink,
                      }}
                    >
                      <div className="font-mono-tab flex items-center justify-between text-[10px] font-semibold opacity-80">
                        <span>SIDE A</span>
                        <span>{draft.trackCount} TRK</span>
                      </div>

                      {/* Equalizer pill waveform bars */}
                      <div
                        className="my-auto flex h-9 items-end gap-1.5 px-1 opacity-85"
                        aria-hidden="true"
                      >
                        {WAVE_BARS.map((h, i) => (
                          <span
                            key={i}
                            className="flex-1 rounded-full bg-current transition-all duration-300"
                            style={{ height: `${h}%` }}
                          />
                        ))}
                      </div>

                      <p className="line-clamp-2 font-display text-base font-bold leading-[1.08] tracking-tight">
                        {displayTitle}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2.5">
                      <p className="truncate font-display text-xs font-bold">
                        {isAnonymousOrClue
                          ? draft.clueText.trim()
                            ? 'Mystery DJ'
                            : 'Anonymous'
                          : draft.senderName.trim() || 'Your name'}
                      </p>
                      <span className="truncate text-[10px] opacity-60">{draft.vibe}</span>
                    </div>
                  </div>
                </div>

                {parsed && (
                  <iframe
                    title="Spotify preview player"
                    src={parsed.embedUrl}
                    width="100%"
                    height="80"
                    loading="lazy"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    className="w-full max-w-[300px] rounded-xl border-0 shadow-md"
                  />
                )}
              </div>
            </form>
          </>
        )}
      </div>
    </section>
  )
}
