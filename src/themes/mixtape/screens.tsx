import { useState } from 'react'
import {
  Check,
  Copy,
  Disc3,
  KeyRound,
  Settings,
  Share2,
} from 'lucide-react'
import { DualLinkShareBar } from '../../components/DualLinkShareBar'
import { OwnerPlaylistsDeck } from '../../components/OwnerPlaylistsDeck'
import { RecoveryKeyModal } from '../../components/RecoveryKeyModal'
import { ReportDialog } from '../../components/ReportDialog'
import { ShareStudioPanel } from '../../components/ShareStudioPanel'
import { VisitorNoteComposer } from '../../components/VisitorNoteComposer'
import { VisitorSpotifySection } from '../../components/VisitorSpotifySection'
import { publicLinkDisplay } from '../../data/catalog'
import { WorldMark } from '../../stage/WorldMark'
import { slotProps } from '../../types/trove'
import type {
  ClaimScreenProps,
  HomeScreenProps,
  InboxScreenProps,
  SentScreenProps,
  ShareScreenProps,
  VisitorLinkScreenProps,
} from '../../types/trove'
import { FULL_SIGNAL } from '../../utils/sound'
import { MixtapeObject } from './MixtapeObject'
import { MixtapeBackdrop, MixtapeRevealModal, MixtapeTopDeck } from './MixtapeShell'

type TapeSide = 'all' | 'side-a' | 'side-b' | 'clues' | 'turntable'

export function MixtapeHome(props: HomeScreenProps) {
  const {
    messages,
    playlists,
    favourites,
    activeHandle,
    openId,
    carried,
    reduced,
    phase,
    sound,
    onToggleSound,
    worlds,
    onSwitch,
    onPreloadWorld,
    onOpenMessage,
    onToggleFavourite,
    onClaim,
    onOpenInbox,
    onExploreDemo,
    play,
  } = props

  const [side, setSide] = useState<'all' | 'side-a' | 'side-b'>('all')
  const shown = messages.slice(0, 6).filter((m) => {
    if (side === 'side-a') return m.kind === 'memory'
    if (side === 'side-b') return m.kind !== 'memory'
    return true
  })
  const opened = messages.find((m) => m.id === openId) ?? null

  return (
    <div className="relative min-h-dvh text-[#f4f0e8]">
      <MixtapeBackdrop phase={phase} />
      <MixtapeTopDeck
        worlds={worlds}
        onSwitch={onSwitch}
        onPreloadWorld={onPreloadWorld}
        sound={sound}
        onToggleSound={onToggleSound}
        rightCta={
          <button
            type="button"
            onClick={activeHandle ? onOpenInbox : onClaim}
            className="cursor-pointer rounded-full bg-[#ec6ca6] px-4 py-2 text-xs font-bold text-[#160a10]"
          >
            {activeHandle ? `Deck (${activeHandle})` : 'Claim your tape'}
          </button>
        }
      />

      <main className="relative z-10 mx-auto max-w-6xl space-y-12 px-5 pb-20 pt-10 md:px-8">
        <section className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="font-mono-tab text-xs font-bold uppercase tracking-widest text-[#c9955b]">
              2026 Side A · 2027 Side B · Zero Sign-In
            </p>
            <h1
              className="mt-2 font-display font-semibold leading-[1.03] tracking-[-0.035em]"
              style={{ fontSize: 'clamp(2.4rem, 5vw, 4.4rem)' }}
            >
              Save the memories and the soundtrack.
            </h1>
          </div>
          <div className="space-y-4 lg:col-span-4">
            <p className="text-sm leading-relaxed text-[#a9a299] sm:text-base">
              Claim a personal link. Friends press 2026 memories onto Side A, 2027 wishes & clues
              onto Side B, and drop playable Spotify playlists on your turntable.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={activeHandle ? onOpenInbox : onClaim}
                className="cursor-pointer rounded-full bg-[#ec6ca6] px-6 py-3 text-sm font-bold text-[#160a10] hover:opacity-95"
              >
                {activeHandle ? 'Open your deck' : 'Claim your tape link'}
              </button>
              <button
                type="button"
                onClick={() => onExploreDemo('devon')}
                className="cursor-pointer rounded-full border border-white/20 bg-[#1a181b] px-5 py-3 text-sm font-semibold text-[#f4f0e8]"
              >
                Spin Devon’s demo
              </button>
            </div>
          </div>
        </section>

        {/* Mobile / All-Viewport Theme Morph Strip */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/12 bg-[#1a181b]/90 p-4">
          <span className="font-mono-tab text-xs uppercase text-[#a9a299]">
            Morph cassettes into Lanterns, Receipt, or Paper Desk:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {worlds.map((w) => (
              <button
                key={w.id}
                type="button"
                onMouseEnter={() => onPreloadWorld(w.id)}
                onClick={() => onSwitch(w.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                  w.id === 'mixtape'
                    ? 'bg-[#ec6ca6] text-[#160a10]'
                    : 'border border-white/15 bg-[#111012] text-[#a9a299]'
                }`}
              >
                <WorldMark id={w.id} className="size-3.5" />
                {w.name}
              </button>
            ))}
          </div>
        </section>

        {/* Side A / Side B Tape Flip Rack */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">Cassette Crate</h2>
              <p className="text-xs text-[#a9a299]">
                Flip between Side A (2026 Memories) and Side B (2027 Wishes & Notes)
              </p>
            </div>
            <div className="inline-flex rounded-full border border-white/15 bg-[#1a181b] p-1">
              {(
                [
                  ['all', 'Both Sides'],
                  ['side-a', 'Side A · Memories'],
                  ['side-b', 'Side B · Wishes'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    play('tap')
                    setSide(id)
                  }}
                  className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold ${
                    side === id ? 'bg-[#ec6ca6] text-[#160a10]' : 'text-[#a9a299]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {shown.map((msg) => {
              const hidden = carried.includes(msg.id)
              return (
                <li key={msg.id} className="h-[208px]">
                  <button
                    type="button"
                    onClick={() => onOpenMessage(msg.id)}
                    style={{ visibility: hidden ? 'hidden' : 'visible' }}
                    {...slotProps('mixtape', msg.id)}
                    className="relative block size-full cursor-pointer transition-transform hover:-translate-y-1.5"
                  >
                    <MixtapeObject
                      message={msg}
                      u={FULL_SIGNAL}
                      favourite={favourites.includes(msg.id)}
                    />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Turntable Playable Spotify Section */}
        <section className="space-y-4">
          <div>
            <p className="font-mono-tab text-xs font-bold uppercase tracking-widest text-[#c9955b]">
              Turntable Stage · Separate Spotify Section
            </p>
            <h2 className="font-display text-3xl font-bold">
              Drop the needle on friend-curated Spotify playlists
            </h2>
          </div>
          <OwnerPlaylistsDeck ownerName="Devon" playlists={playlists} readOnly play={play} />
        </section>
      </main>

      <MixtapeRevealModal
        message={opened}
        reduced={reduced}
        favourite={Boolean(opened && favourites.includes(opened.id))}
        onToggleFavourite={() => opened && onToggleFavourite(opened.id)}
        onClose={() => onOpenMessage(null)}
      />
    </div>
  )
}

export function MixtapeClaim(props: ClaimScreenProps) {
  const {
    handle,
    onChangeHandle,
    displayName,
    onChangeDisplayName,
    email,
    onChangeEmail,
    checkStatus,
    isDemoHandle,
    suggestions,
    submitting,
    error,
    claimed,
    onSubmitClaim,
    onOpenDemoInbox,
    onContinueToInbox,
    onCopyRecovery,
    copiedRecovery,
    onBackHome,
    phase,
    sound,
    onToggleSound,
    worlds,
    onSwitch,
    onPreloadWorld,
  } = props

  return (
    <div className="relative min-h-dvh text-[#f4f0e8]">
      <MixtapeBackdrop phase={phase} />
      <MixtapeTopDeck
        worlds={worlds}
        onSwitch={onSwitch}
        onPreloadWorld={onPreloadWorld}
        sound={sound}
        onToggleSound={onToggleSound}
        onHome={onBackHome}
      />

      <main className="relative z-10 mx-auto max-w-xl px-5 py-12">
        <div className="rounded-3xl border border-[#ec6ca6]/40 bg-[#1a181b] p-7 shadow-2xl sm:p-9">
          <p className="font-mono-tab text-xs font-bold uppercase tracking-widest text-[#c9955b]">
            Studio Session · No Sign-In Required
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
            {claimed ? 'Master tape pressed.' : 'Claim your 2027 Mixtape link.'}
          </h1>

          {claimed ? (
            <div className="mt-6 space-y-5">
              <div className="rounded-2xl bg-[#ec6ca6] p-4 text-[#160a10]">
                <p className="font-mono-tab text-xs font-bold uppercase">Public share link</p>
                <p className="mt-0.5 font-mono-tab text-lg font-extrabold">
                  {publicLinkDisplay(claimed.space.handle)}
                </p>
              </div>

              <div className="rounded-2xl border border-dashed border-[#c9955b]/60 bg-[#111012] p-4">
                <div className="flex items-center gap-2 text-[#c9955b]">
                  <KeyRound className="size-4" />
                  <span className="font-mono-tab text-xs font-bold uppercase">
                    Studio Master Key (Private Recovery Link)
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#a9a299]">
                  Save this link to unlock your cassette inbox on any other phone or computer.
                </p>
                <p className="mt-2 truncate rounded-lg bg-white/5 px-3 py-2 font-mono-tab text-[11px]">
                  {typeof window !== 'undefined'
                    ? `${window.location.origin}${claimed.recoveryPath}`
                    : claimed.recoveryPath}
                </p>
                <button
                  type="button"
                  onClick={onCopyRecovery}
                  className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 text-xs font-bold hover:bg-white/10"
                >
                  {copiedRecovery ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  {copiedRecovery ? 'Copied!' : 'Copy private recovery link'}
                </button>
              </div>

              <button
                type="button"
                onClick={onContinueToInbox}
                className="w-full cursor-pointer rounded-full bg-[#ec6ca6] py-3.5 text-sm font-bold text-[#160a10]"
              >
                Enter {claimed.space.displayName}’s studio →
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (checkStatus === 'free' && !submitting) onSubmitClaim()
              }}
              className="mt-6 space-y-5"
            >
              <div>
                <label className="font-mono-tab text-xs font-bold uppercase text-[#a9a299]">
                  1. Link handle
                </label>
                <div className="mt-1.5 flex h-12 items-center rounded-xl border border-white/20 bg-[#111012] px-3.5 font-mono-tab text-sm">
                  <span className="text-[#a9a299]">trove/</span>
                  <input
                    value={handle}
                    onChange={(e) => onChangeHandle(e.target.value)}
                    placeholder="devon"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="h-full min-w-0 flex-1 bg-transparent font-bold text-[#f4f0e8] outline-none"
                  />
                </div>
                <p className="mt-1 text-xs text-[#a9a299]">
                  {checkStatus === 'free' && `✓ trove/${handle} is open for recording!`}
                  {checkStatus === 'taken' && `trove/${handle} is already pressed.`}
                  {checkStatus === 'short' && '3 characters minimum.'}
                  {checkStatus === 'checking' && 'Checking catalogue…'}
                </p>

                {isDemoHandle && (
                  <button
                    type="button"
                    onClick={onOpenDemoInbox}
                    className="mt-2 cursor-pointer rounded-full bg-[#ec6ca6] px-4 py-1.5 text-xs font-bold text-[#160a10]"
                  >
                    Open demo deck for trove/{handle} →
                  </button>
                )}

                {suggestions.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => onChangeHandle(s)}
                        className="cursor-pointer rounded-full border border-white/20 px-3 py-1 text-xs font-bold"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-mono-tab text-xs font-bold uppercase text-[#a9a299]">
                    2. Artist / Owner name
                  </label>
                  <input
                    value={displayName}
                    onChange={(e) => onChangeDisplayName(e.target.value)}
                    placeholder="Devon"
                    className="mt-1 h-11 w-full rounded-xl border border-white/20 bg-[#111012] px-3.5 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="font-mono-tab text-xs font-bold uppercase text-[#a9a299]">
                    Optional email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => onChangeEmail(e.target.value)}
                    placeholder="Optional"
                    className="mt-1 h-11 w-full rounded-xl border border-white/20 bg-[#111012] px-3.5 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="block font-mono-tab text-xs font-bold uppercase text-[#a9a299]">
                  3. Starting ritual theme
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {worlds.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onMouseEnter={() => onPreloadWorld(w.id)}
                      onClick={() => onSwitch(w.id)}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2.5 text-xs font-bold ${
                        w.id === 'mixtape'
                          ? 'border-[#ec6ca6] bg-[#ec6ca6] text-[#160a10]'
                          : 'border-white/15 bg-[#111012]'
                      }`}
                    >
                      <WorldMark id={w.id} className="size-4" />
                      {w.name}
                    </button>
                  ))}
                </div>
              </div>

              {error && <p className="text-xs font-bold text-rose-400">{error}</p>}

              <button
                type="submit"
                disabled={checkStatus !== 'free' || submitting}
                className="w-full cursor-pointer rounded-full bg-[#ec6ca6] py-3.5 text-sm font-bold text-[#160a10] disabled:opacity-40"
              >
                {submitting ? 'Pressing master…' : 'Claim link — zero sign-in →'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  )
}

export function MixtapeLink(props: VisitorLinkScreenProps) {
  const {
    space,
    linkMode,
    isOwner,
    onOpenOwnerInbox,
    onClaimOwn,
    phase,
    sound,
    onToggleSound,
    worlds,
    onSwitch,
    onPreloadWorld,
    draft,
    onUpdateDraft,
    sendingMessage,
    messageError,
    onSubmitMessage,
    playlistDraft,
    onUpdatePlaylistDraft,
    resolvedSpotify,
    resolvingSpotify,
    sendingPlaylist,
    playlistError,
    playlistSuccess,
    onResetPlaylistSuccess,
    onSubmitPlaylist,
    play,
  } = props

  return (
    <div className="relative min-h-dvh text-[#f4f0e8]">
      <MixtapeBackdrop phase={phase} />
      <MixtapeTopDeck
        worlds={worlds}
        onSwitch={onSwitch}
        onPreloadWorld={onPreloadWorld}
        sound={sound}
        onToggleSound={onToggleSound}
        onHome={onClaimOwn}
        rightCta={
          isOwner ? (
            <button
              type="button"
              onClick={onOpenOwnerInbox}
              className="cursor-pointer rounded-full bg-[#ec6ca6] px-4 py-2 text-xs font-bold text-[#160a10]"
            >
              Back to deck
            </button>
          ) : (
            <button
              type="button"
              onClick={onClaimOwn}
              className="cursor-pointer rounded-full border border-white/20 px-4 py-2 text-xs font-bold"
            >
              Claim your tape
            </button>
          )
        }
      />

      <main className="relative z-10 mx-auto max-w-5xl space-y-8 px-5 pb-20 pt-8 md:px-8">
        <section className="flex flex-col justify-between gap-4 rounded-3xl border border-white/15 bg-[#1a181b]/90 p-6 sm:p-8 md:flex-row md:items-end">
          <div>
            <p className="font-mono-tab text-xs font-bold uppercase tracking-widest text-[#c9955b]">
              {publicLinkDisplay(space.handle, linkMode)} ·{' '}
              {linkMode === 'mixtape' ? 'Spotify Mixtape Link' : 'Private Liner Notes Link'}
            </p>
            <h1 className="mt-1 font-display text-4xl font-bold tracking-tight sm:text-5xl">
              {linkMode === 'mixtape'
                ? `Press a Spotify song or playlist for ${space.displayName}`
                : `Record onto ${space.displayName}’s 2027 Mixtape`}
            </h1>
            <p className="mt-2 text-sm text-[#a9a299]">
              {linkMode === 'mixtape'
                ? 'Paste any Spotify track, album, or playlist link, pick your vinyl pressing color, and sign the liner note.'
                : 'Side A holds 2026 memories, Side B holds 2027 wishes & secret clues.'}
            </p>
          </div>
          <div className="flex shrink-0 gap-5 font-mono-tab text-xs text-[#a9a299]">
            {linkMode === 'mixtape' ? (
              <div>
                <span className="block text-2xl font-bold text-[#1DB954]">
                  {space.activity.playlists}
                </span>
                pressings
              </div>
            ) : (
              <div>
                <span className="block text-2xl font-bold text-[#ec6ca6]">
                  {space.activity.total}
                </span>
                liner notes
              </div>
            )}
          </div>
        </section>

        {linkMode === 'mixtape' ? (
          <VisitorSpotifySection
            recipientName={space.displayName}
            signedOnly={space.signedOnly}
            draft={playlistDraft}
            onUpdate={onUpdatePlaylistDraft}
            resolvedSpotify={resolvedSpotify}
            resolvingSpotify={resolvingSpotify}
            sending={sendingPlaylist}
            error={playlistError}
            justSubmitted={playlistSuccess}
            onResetSubmitted={onResetPlaylistSuccess}
            onSubmit={onSubmitPlaylist}
            play={play}
          />
        ) : (
          <VisitorNoteComposer
            world="mixtape"
            recipientName={space.displayName}
            signedOnly={space.signedOnly}
            draft={draft}
            onUpdate={onUpdateDraft}
            sending={sendingMessage}
            error={messageError}
            onSubmit={onSubmitMessage}
            play={play}
          />
        )}
      </main>
    </div>
  )
}

export function MixtapeSent(props: SentScreenProps) {
  const { space, message, carried, phase, sound, onToggleSound, worlds, onSwitch, onPreloadWorld, onSendAnother, onDropPlaylist, onClaimOwn } = props
  return (
    <div className="relative min-h-dvh text-[#f4f0e8]">
      <MixtapeBackdrop phase={phase} />
      <MixtapeTopDeck
        worlds={worlds}
        onSwitch={onSwitch}
        onPreloadWorld={onPreloadWorld}
        sound={sound}
        onToggleSound={onToggleSound}
        onHome={onClaimOwn}
      />

      <main className="relative z-10 mx-auto flex max-w-xl flex-col items-center gap-7 px-5 py-12 text-center">
        <Disc3 className="animate-reel size-12 text-[#ec6ca6]" />
        <h1 className="font-display text-4xl font-bold sm:text-5xl">
          Pressed onto {space.displayName}’s tape!
        </h1>
        <p className="text-sm text-[#a9a299]">
          Locked in the crate — only {space.displayName} can pop open the J-card.
        </p>

        <div
          className="h-[212px] w-full max-w-sm"
          style={{ visibility: carried.includes(message.id) ? 'hidden' : 'visible' }}
        >
          <div {...slotProps('mixtape', message.id)} className="relative size-full">
            <MixtapeObject message={message} u={FULL_SIGNAL} open />
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onClaimOwn}
            className="cursor-pointer rounded-full bg-[#ec6ca6] px-6 py-3.5 text-sm font-bold text-[#160a10]"
          >
            Claim your own Mixtape link
          </button>
          <button
            type="button"
            onClick={onDropPlaylist}
            className="cursor-pointer rounded-full border border-white/25 bg-[#1a181b] px-5 py-3.5 text-sm font-semibold"
          >
            Queue a Spotify playlist too
          </button>
          <button
            type="button"
            onClick={onSendAnother}
            className="cursor-pointer px-4 py-3.5 text-sm font-semibold text-[#a9a299] underline hover:text-white"
          >
            Record another track
          </button>
        </div>
      </main>
    </div>
  )
}

export function MixtapeInbox(props: InboxScreenProps) {
  const {
    space,
    messages,
    archived,
    playlists,
    recoveryUrl,
    messageUrl,
    mixtapeUrl,
    copiedKind,
    onCopyMessageLink,
    onCopyMixtapeLink,
    onNativeShareLink,
    openId,
    carried,
    reduced,
    phase,
    sound,
    onToggleSound,
    worlds,
    onSwitch,
    onPreloadWorld,
    onOpenMessage,
    onRevealClue,
    onToggleKeepClose,
    onArchiveMessage,
    onDeleteMessage,
    onReportMessage,
    undoBanner,
    onAddOwnerPlaylist,
    addingOwnerPlaylist,
    onLikePlaylist,
    onDeletePlaylist,
    onReportPlaylist,
    onShareMessageCard,
    onSharePlaylistCard,
    onShareMessageInvite,
    onShareMixtapeInvite,
    onOpenShareChooser,
    onUpdateSettings,
    onSeedSample,
    onViewVisitorPage,
    onSwitchLink,
    play,
  } = props

  const [side, setSide] = useState<TapeSide>('all')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [reportTarget, setReportTarget] = useState<{ kind: 'message' | 'playlist'; id: string } | null>(null)

  const filtered = messages.filter((m) => {
    if (side === 'side-a') return m.kind === 'memory'
    if (side === 'side-b') return m.kind !== 'memory'
    if (side === 'clues') return m.senderMode === 'clue'
    return true
  })

  const opened = messages.find((m) => m.id === openId) ?? null

  return (
    <div className="relative min-h-dvh text-[#f4f0e8]">
      <MixtapeBackdrop phase={phase} />
      <MixtapeTopDeck
        worlds={worlds}
        onSwitch={onSwitch}
        onPreloadWorld={onPreloadWorld}
        sound={sound}
        onToggleSound={onToggleSound}
        rightCta={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenShareChooser ?? onShareMessageInvite}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#ec6ca6] px-4 py-2 text-xs font-bold text-[#160a10]"
            >
              <Share2 className="size-3.5" />
              Share
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Studio settings and private recovery key"
              className="cursor-pointer rounded-lg border border-white/15 bg-[#1a181b] p-2"
            >
              <Settings className="size-4" />
            </button>
          </div>
        }
      />

      {undoBanner && (
        <div className="fixed left-1/2 top-20 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-[#ec6ca6] px-5 py-2.5 text-xs font-bold text-[#160a10] shadow-2xl">
          <span>{undoBanner.label}</span>
          <button type="button" onClick={undoBanner.onUndo} className="cursor-pointer underline">
            Undo
          </button>
        </div>
      )}

      <main className="relative z-10 mx-auto max-w-6xl space-y-10 px-5 pb-24 pt-8 md:px-8">
        {/* Studio Header & Two Separate Shareable Links */}
        <section className="space-y-5 rounded-3xl border border-white/12 bg-[#1a181b]/90 p-6 sm:p-8">
          <div>
            <p className="font-mono-tab text-xs font-bold uppercase tracking-widest text-[#c9955b]">
              Private Listening Room · {space.activity.unopened} unplayed
            </p>
            <h1 className="mt-1 font-display text-4xl font-bold sm:text-5xl">
              {space.displayName}’s 2027 Crate
            </h1>
          </div>

          <DualLinkShareBar
            handle={space.handle}
            copiedKind={copiedKind}
            onCopyMessageLink={onCopyMessageLink}
            onCopyMixtapeLink={onCopyMixtapeLink}
            onNativeShareLink={onNativeShareLink}
            onShareMessageInvite={onShareMessageInvite}
            onShareMixtapeInvite={onShareMixtapeInvite}
          />
        </section>

        {/* Physical Side A / Side B / Spotify Turntable Selector */}
        <div
          role="tablist"
          className="no-scrollbar flex gap-2 overflow-x-auto rounded-2xl border border-white/12 bg-[#1a181b] p-1.5"
        >
          {(
            [
              ['all', `All Cassettes (${messages.length})`],
              ['side-a', `Side A · 2026 Memories (${messages.filter((m) => m.kind === 'memory').length})`],
              ['side-b', `Side B · 2027 Wishes (${messages.filter((m) => m.kind !== 'memory').length})`],
              ['clues', `Mystery Clues (${messages.filter((m) => m.senderMode === 'clue').length})`],
              ['turntable', `Spotify Turntable (${playlists.length})`],
            ] as [TapeSide, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={side === id}
              onClick={() => {
                play('tap')
                setSide(id)
              }}
              className={`shrink-0 cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold transition-colors ${
                side === id
                  ? 'bg-[#ec6ca6] text-[#160a10]'
                  : 'text-[#a9a299] hover:text-[#f4f0e8]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {side === 'turntable' ? (
          <OwnerPlaylistsDeck
            ownerName={space.displayName}
            ownerHandle={space.handle}
            playlists={playlists}
            onAddPlaylist={onAddOwnerPlaylist}
            addingPlaylist={addingOwnerPlaylist}
            onLike={onLikePlaylist}
            onDelete={onDeletePlaylist}
            onReport={(id) => setReportTarget({ kind: 'playlist', id })}
            onShareCard={onSharePlaylistCard}
            play={play}
          />
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/20 bg-[#1a181b] p-12 text-center">
            <Disc3 className="mx-auto size-10 text-[#ec6ca6]/50" />
            <p className="mt-3 font-display text-xl font-bold">No cassettes on this side yet.</p>
            {messages.length === 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onCopyMessageLink}
                  className="cursor-pointer rounded-full bg-[#ec6ca6] px-5 py-2.5 text-xs font-bold text-[#160a10]"
                >
                  Copy message link
                </button>
                <button
                  type="button"
                  onClick={onSeedSample}
                  className="cursor-pointer rounded-full border border-white/20 px-5 py-2.5 text-xs font-bold"
                >
                  Load demo cassettes
                </button>
              </div>
            )}
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((msg) => {
              const hidden = carried.includes(msg.id)
              return (
                <li key={msg.id} className="h-[212px]">
                  <button
                    type="button"
                    onClick={() => onOpenMessage(msg.id)}
                    style={{ visibility: hidden ? 'hidden' : 'visible' }}
                    {...slotProps('mixtape', msg.id)}
                    className="relative block size-full cursor-pointer transition-transform hover:-translate-y-1.5"
                  >
                    <MixtapeObject message={msg} u={FULL_SIGNAL} favourite={msg.keptClose} />
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        {/* Playable Spotify Turntable directly accessible beneath the cassette rack */}
        {side !== 'turntable' && (
          <section className="space-y-4 border-t border-white/10 pt-8">
            <OwnerPlaylistsDeck
              ownerName={space.displayName}
              ownerHandle={space.handle}
              playlists={playlists}
              onAddPlaylist={onAddOwnerPlaylist}
              addingPlaylist={addingOwnerPlaylist}
              onLike={onLikePlaylist}
              onDelete={onDeletePlaylist}
              onReport={(id) => setReportTarget({ kind: 'playlist', id })}
              onShareCard={onSharePlaylistCard}
              play={play}
            />
          </section>
        )}
      </main>

      <MixtapeRevealModal
        message={opened}
        reduced={reduced}
        isOwner
        favourite={Boolean(opened?.keptClose)}
        onToggleFavourite={() => opened && onToggleKeepClose(opened.id)}
        onRevealClue={() => opened && onRevealClue(opened.id)}
        onShareCard={() => {
          if (!opened) return
          onOpenMessage(null)
          onShareMessageCard(opened)
        }}
        onArchive={() => {
          if (!opened) return
          onArchiveMessage(opened.id, true)
          onOpenMessage(null)
        }}
        onReport={() => {
          if (!opened) return
          const id = opened.id
          onOpenMessage(null)
          setReportTarget({ kind: 'message', id })
        }}
        onDelete={() => {
          if (!opened) return
          onDeleteMessage(opened.id)
          onOpenMessage(null)
        }}
        onClose={() => onOpenMessage(null)}
      />

      <RecoveryKeyModal
        open={settingsOpen}
        space={space}
        recoveryUrl={recoveryUrl}
        messageUrl={messageUrl}
        mixtapeUrl={mixtapeUrl}
        archived={archived}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={onUpdateSettings}
        onUnarchive={(id) => onArchiveMessage(id, false)}
        onSeedSample={onSeedSample}
        onViewVisitorPage={onViewVisitorPage}
        onSwitchLink={onSwitchLink}
      />

      <ReportDialog
        open={Boolean(reportTarget)}
        itemLabel={reportTarget?.kind === 'playlist' ? 'playlist' : 'cassette note'}
        onCancel={() => setReportTarget(null)}
        onConfirm={(reason) => {
          if (!reportTarget) return
          if (reportTarget.kind === 'playlist') onReportPlaylist(reportTarget.id, reason)
          else onReportMessage(reportTarget.id, reason)
          setReportTarget(null)
        }}
      />
    </div>
  )
}

export function MixtapeShare(props: ShareScreenProps) {
  return (
    <div className="relative min-h-dvh text-[#f4f0e8]">
      <MixtapeBackdrop phase={props.phase} />
      <div className="relative z-10">
        <ShareStudioPanel {...props} />
      </div>
    </div>
  )
}
