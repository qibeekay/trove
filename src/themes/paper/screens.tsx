import { useState } from 'react'
import {
  Camera,
  Check,
  Copy,
  EyeOff,
  FolderHeart,
  HelpCircle,
  KeyRound,
  Music2,
  Settings,
  Share2,
  Star,
} from 'lucide-react'
import { DoodleArt } from '../../components/DoodleArt'
import { DualLinkShareBar } from '../../components/DualLinkShareBar'
import { OwnerPlaylistsDeck } from '../../components/OwnerPlaylistsDeck'
import { RecoveryKeyModal } from '../../components/RecoveryKeyModal'
import { ReportDialog } from '../../components/ReportDialog'
import { ShareStudioPanel } from '../../components/ShareStudioPanel'
import { TactileFolder } from '../../components/TactileFolder'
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
import { PaperObject } from './PaperObject'
import { PaperBackdrop, PaperRevealModal, PaperTopBar } from './PaperShell'

const TILTS = [-2.2, 1.5, -1.3, 1.8, -1.7, 1.1]

export function PaperHome(props: HomeScreenProps) {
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

  const opened = messages.find((m) => m.id === openId) ?? null

  return (
    <div className="relative min-h-dvh text-[#161310]">
      <PaperBackdrop phase={phase} />
      <PaperTopBar
        worlds={worlds}
        onSwitch={onSwitch}
        onPreloadWorld={onPreloadWorld}
        sound={sound}
        onToggleSound={onToggleSound}
        rightCta={
          <button
            type="button"
            onClick={activeHandle ? onOpenInbox : onClaim}
            className="cursor-pointer rounded-md bg-[#161310] px-4 py-2 text-xs font-semibold text-[#fffdf8] hover:opacity-90"
          >
            {activeHandle ? `My Vault (${activeHandle})` : 'Claim your link'}
          </button>
        }
      />

      <main className="relative z-10 mx-auto max-w-6xl space-y-14 px-5 pb-20 pt-10 md:px-8">
        {/* Folder B Split Editorial Hero */}
        <section className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="mb-3 text-sm font-medium text-[#5c5347]">
              2026 to 2027 Edition · No sign-in required
            </p>
            <h1
              className="font-display font-medium leading-[1.03] tracking-[-0.035em]"
              style={{ fontSize: 'clamp(2.5rem, 5.2vw, 4.5rem)' }}
            >
              Close 2026 with notes worth keeping.
            </h1>
          </div>

          <div className="space-y-4 lg:col-span-4 lg:pb-1">
            <p className="text-sm leading-relaxed text-[#5c5347] sm:text-base">
              Claim a personal link for WhatsApp Status, Instagram, or X. Collect wishes, clues, and
              playable Spotify playlists as tactile cards.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={activeHandle ? onOpenInbox : onClaim}
                className="cursor-pointer rounded-md bg-[#161310] px-5 py-3 text-sm font-semibold text-[#fffdf8] transition-transform hover:scale-[1.02]"
              >
                {activeHandle ? 'Open your vault' : 'Claim your link'}
              </button>
              <button
                type="button"
                onClick={() => onExploreDemo('amara')}
                className="cursor-pointer rounded-md border border-black/25 bg-[#fffdf8] px-4 py-3 text-sm font-medium text-[#161310]"
              >
                Explore Amara’s desk
              </button>
            </div>
          </div>
        </section>

        {/* Mobile / All-screen Theme Morph Selector */}
        <section className="flex flex-wrap items-center justify-between gap-3 border-y border-black/10 py-4">
          <span className="text-xs font-semibold text-[#5c5347]">
            Morph these keepsakes across 4 interactive worlds:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {worlds.map((w) => {
              const active = w.id === 'paper'
              return (
                <button
                  key={w.id}
                  type="button"
                  onMouseEnter={() => onPreloadWorld(w.id)}
                  onClick={() => onSwitch(w.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                    active
                      ? 'bg-[#161310] text-[#fffdf8]'
                      : 'border border-black/15 bg-[#fffdf8] text-[#5c5347]'
                  }`}
                >
                  <WorldMark id={w.id} className="size-3.5" />
                  {w.name}
                </button>
              )
            })}
          </div>
        </section>

        {/* Folder B Signature 3 Tilted Feature Sticky Cards */}
        <section className="grid grid-cols-1 gap-7 md:grid-cols-3">
          <button
            type="button"
            onClick={onClaim}
            className="peel-card relative flex aspect-[1.15/1] cursor-pointer flex-col justify-between rounded-[4px] bg-[#BC5BFF] p-6 text-left text-[#110918] shadow-xl transition-transform hover:-translate-y-2"
            style={{ transform: 'rotate(-2.4deg)' }}
          >
            <span className="masking-tape -top-2.5 left-1/2 h-5 w-20 -translate-x-1/2" />
            <div className="h-[68%] w-full">
              <DoodleArt doodle="arc" stroke="#110918" />
            </div>
            <div className="flex items-end justify-between">
              <span className="font-display text-lg font-semibold">Anonymous & Clues</span>
              <span className="text-xs font-semibold opacity-75">Hint or emoji →</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onExploreDemo('amara')}
            className="peel-card relative flex aspect-[1.15/1] cursor-pointer flex-col justify-between rounded-[4px] bg-[#FFB81C] p-6 text-left text-[#1B1202] shadow-xl transition-transform hover:-translate-y-2"
            style={{ transform: 'rotate(1.4deg)' }}
          >
            <span className="masking-tape -top-2.5 left-1/2 h-5 w-20 -translate-x-1/2" />
            <div className="h-[68%] w-full">
              <DoodleArt doodle="bounce" stroke="#1B1202" />
            </div>
            <div className="flex items-end justify-between">
              <span className="font-display text-lg font-semibold">2027 Wishes & Cards</span>
              <span className="text-xs font-semibold opacity-75">1080×1920 & 1:1 →</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onExploreDemo('devon')}
            className="peel-card relative flex aspect-[1.15/1] cursor-pointer flex-col justify-between rounded-[4px] bg-[#FF6B35] p-6 text-left text-[#1F0A03] shadow-xl transition-transform hover:-translate-y-2"
            style={{ transform: 'rotate(-1.8deg)' }}
          >
            <span className="masking-tape -top-2.5 left-1/2 h-5 w-20 -translate-x-1/2" />
            <div className="h-[68%] w-full">
              <DoodleArt doodle="reel" stroke="#1F0A03" />
            </div>
            <div className="flex items-end justify-between">
              <span className="font-display text-lg font-semibold">Spotify Mixtape</span>
              <span className="text-xs font-semibold opacity-75">Playable embeds →</span>
            </div>
          </button>
        </section>

        {/* Interactive Sample Sticky-Note Wall (Morph Slots!) */}
        <section className="space-y-6">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight">
              Pinned on the desk
            </h2>
            <p className="mt-1 text-sm text-[#5c5347]">
              Tap any sticky note to peel it up, or switch themes above to watch them morph.
            </p>
          </div>
          <ul className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {messages.slice(0, 6).map((msg, idx) => {
              const tilt = TILTS[idx % TILTS.length]
              const hidden = carried.includes(msg.id)
              return (
                <li key={msg.id} className="h-[235px]">
                  <button
                    type="button"
                    onClick={() => onOpenMessage(msg.id)}
                    style={{
                      visibility: hidden ? 'hidden' : 'visible',
                      transform: `rotate(${tilt}deg)`,
                    }}
                    {...slotProps('paper', msg.id, tilt)}
                    className="relative block size-full cursor-pointer transition-transform hover:-translate-y-2 hover:rotate-0"
                  >
                    <PaperObject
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

        {/* Separate Spotify Mixtape Section */}
        <section className="space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5c5347]">
              Separate from wishes & notes
            </p>
            <h2 className="font-display text-3xl font-semibold tracking-tight">
              Playable Spotify recommendations
            </h2>
          </div>
          <OwnerPlaylistsDeck ownerName="Amara" playlists={playlists} readOnly play={play} />
        </section>
      </main>

      <PaperRevealModal
        message={opened}
        reduced={reduced}
        favourite={Boolean(opened && favourites.includes(opened.id))}
        onToggleFavourite={() => opened && onToggleFavourite(opened.id)}
        onClose={() => onOpenMessage(null)}
      />
    </div>
  )
}

export function PaperClaim(props: ClaimScreenProps) {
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
    <div className="relative min-h-dvh text-[#161310]">
      <PaperBackdrop phase={phase} />
      <PaperTopBar
        worlds={worlds}
        onSwitch={onSwitch}
        onPreloadWorld={onPreloadWorld}
        sound={sound}
        onToggleSound={onToggleSound}
        onHome={onBackHome}
      />

      <main className="relative z-10 mx-auto max-w-xl px-5 py-12">
        <div className="peel-card rounded-2xl border border-black/15 bg-[#fffdf8] p-7 shadow-xl sm:p-9">
          <span className="masking-tape -top-3 left-1/2 h-6 w-24 -translate-x-1/2 -rotate-1" />
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5c5347]">
            Zero Sign-In · Guest Recovery Key Included
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {claimed ? 'Your paper desk is ready.' : 'Claim your personal link.'}
          </h1>

          {claimed ? (
            <div className="mt-6 space-y-5">
              <div className="rounded-xl bg-[#FFB81C] p-4 text-[#1B1202]">
                <p className="text-xs font-bold uppercase opacity-75">Public share link</p>
                <p className="mt-0.5 font-mono-tab text-lg font-bold">
                  {publicLinkDisplay(claimed.space.handle)}
                </p>
              </div>

              <div className="rounded-xl border border-dashed border-black/30 bg-[#f5f0e6] p-4">
                <div className="flex items-center gap-2 font-bold">
                  <KeyRound className="size-4" />
                  <span className="text-xs uppercase">Private Recovery Link (Save this!)</span>
                </div>
                <p className="mt-1 text-xs text-[#5c5347]">
                  Bookmark or copy this link to access your private inbox from any other device.
                </p>
                <p className="mt-2 truncate rounded bg-black/10 px-3 py-2 font-mono-tab text-[11px]">
                  {typeof window !== 'undefined'
                    ? `${window.location.origin}${claimed.recoveryPath}`
                    : claimed.recoveryPath}
                </p>
                <button
                  type="button"
                  onClick={onCopyRecovery}
                  className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-black/25 bg-[#fffdf8] px-3.5 py-2 text-xs font-bold"
                >
                  {copiedRecovery ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  {copiedRecovery ? 'Copied!' : 'Copy private recovery link'}
                </button>
              </div>

              <button
                type="button"
                onClick={onContinueToInbox}
                className="w-full cursor-pointer rounded-xl bg-[#161310] py-3.5 text-sm font-bold text-[#fffdf8]"
              >
                Open {claimed.space.displayName}’s desk →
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
                <label className="text-xs font-bold uppercase text-[#5c5347]">1. Your handle</label>
                <div className="mt-1.5 flex h-12 items-center rounded-xl border border-black/25 bg-[#f5f0e6] px-3.5 font-mono-tab text-sm">
                  <span className="opacity-60">trove/</span>
                  <input
                    value={handle}
                    onChange={(e) => onChangeHandle(e.target.value)}
                    placeholder="amara"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="h-full min-w-0 flex-1 bg-transparent font-bold outline-none"
                  />
                </div>
                <p className="mt-1 text-xs font-medium text-[#5c5347]">
                  {checkStatus === 'free' && `✓ trove/${handle} is free!`}
                  {checkStatus === 'taken' && `trove/${handle} is already claimed.`}
                  {checkStatus === 'short' && 'At least 3 characters.'}
                  {checkStatus === 'checking' && 'Checking availability…'}
                </p>

                {isDemoHandle && (
                  <button
                    type="button"
                    onClick={onOpenDemoInbox}
                    className="mt-2 cursor-pointer rounded-lg bg-[#FFB81C] px-3.5 py-2 text-xs font-bold text-[#1B1202]"
                  >
                    Open demo vault for trove/{handle} →
                  </button>
                )}

                {suggestions.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => onChangeHandle(s)}
                        className="cursor-pointer rounded-md border border-black/20 px-2.5 py-1 text-xs font-semibold"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold uppercase text-[#5c5347]">
                    2. Display name
                  </label>
                  <input
                    value={displayName}
                    onChange={(e) => onChangeDisplayName(e.target.value)}
                    placeholder="Amara"
                    className="mt-1 h-11 w-full rounded-xl border border-black/20 bg-transparent px-3.5 text-sm font-medium outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-[#5c5347]">
                    Optional email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => onChangeEmail(e.target.value)}
                    placeholder="Optional"
                    className="mt-1 h-11 w-full rounded-xl border border-black/20 bg-transparent px-3.5 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-bold uppercase text-[#5c5347]">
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
                        w.id === 'paper'
                          ? 'border-[#161310] bg-[#161310] text-[#fffdf8]'
                          : 'border-black/15 bg-[#f5f0e6]'
                      }`}
                    >
                      <WorldMark id={w.id} className="size-4" />
                      {w.name}
                    </button>
                  ))}
                </div>
              </div>

              {error && <p className="text-xs font-bold text-rose-600">{error}</p>}

              <button
                type="submit"
                disabled={checkStatus !== 'free' || submitting}
                className="w-full cursor-pointer rounded-xl bg-[#161310] py-3.5 text-sm font-bold text-[#fffdf8] disabled:opacity-40"
              >
                {submitting ? 'Setting up desk…' : 'Claim link — no sign-in needed →'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  )
}

export function PaperLink(props: VisitorLinkScreenProps) {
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
    <div className="relative min-h-dvh text-[#161310]">
      <PaperBackdrop phase={phase} />
      <PaperTopBar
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
              className="cursor-pointer rounded-md bg-[#161310] px-3.5 py-2 text-xs font-semibold text-[#fffdf8]"
            >
              Back to vault
            </button>
          ) : (
            <button
              type="button"
              onClick={onClaimOwn}
              className="cursor-pointer rounded-md border border-black/20 bg-[#fffdf8] px-3.5 py-2 text-xs font-semibold"
            >
              Claim your link
            </button>
          )
        }
      />

      <main className="relative z-10 mx-auto max-w-5xl space-y-8 px-5 pb-20 pt-8 md:px-8">
        <section className="flex flex-col justify-between gap-4 border-b border-black/10 pb-6 md:flex-row md:items-end">
          <div>
            <p className="font-mono-tab text-xs font-semibold text-[#5c5347]">
              {publicLinkDisplay(space.handle, linkMode)} ·{' '}
              {linkMode === 'mixtape' ? 'Spotify Mixtape Link' : `Private desk for ${space.displayName}`}
            </p>
            <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
              {linkMode === 'mixtape'
                ? `Recommend a Spotify song or playlist for ${space.displayName}.`
                : `Leave a note on ${space.displayName}’s desk.`}
            </h1>
          </div>
          <div className="flex gap-4 font-mono-tab text-xs text-[#5c5347]">
            {linkMode === 'mixtape' ? (
              <span>
                <strong className="text-base text-[#161310]">{space.activity.playlists}</strong>{' '}
                records pressed
              </span>
            ) : (
              <span>
                <strong className="text-base text-[#161310]">{space.activity.total}</strong> notes
                tucked
              </span>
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
            world="paper"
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

export function PaperSent(props: SentScreenProps) {
  const { space, message, carried, phase, sound, onToggleSound, worlds, onSwitch, onPreloadWorld, onSendAnother, onDropPlaylist, onClaimOwn } = props
  return (
    <div className="relative min-h-dvh text-[#161310]">
      <PaperBackdrop phase={phase} />
      <PaperTopBar
        worlds={worlds}
        onSwitch={onSwitch}
        onPreloadWorld={onPreloadWorld}
        sound={sound}
        onToggleSound={onToggleSound}
        onHome={onClaimOwn}
      />

      <main className="relative z-10 mx-auto flex max-w-xl flex-col items-center gap-7 px-5 py-12 text-center">
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          Pinned to {space.displayName}’s desk!
        </h1>
        <p className="text-sm text-[#5c5347]">
          Tucked safely inside {space.displayName}’s private vault for 2027.
        </p>

        <div
          className="h-[240px] w-full max-w-sm"
          style={{ visibility: carried.includes(message.id) ? 'hidden' : 'visible' }}
        >
          <div
            {...slotProps('paper', message.id, -1.5)}
            className="relative size-full -rotate-1"
          >
            <PaperObject message={message} u={FULL_SIGNAL} />
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onClaimOwn}
            className="cursor-pointer rounded-xl bg-[#161310] px-6 py-3.5 text-sm font-bold text-[#fffdf8]"
          >
            Claim your own link
          </button>
          <button
            type="button"
            onClick={onDropPlaylist}
            className="cursor-pointer rounded-xl border border-black/25 bg-[#fffdf8] px-5 py-3.5 text-sm font-semibold"
          >
            Drop a Spotify playlist too
          </button>
          <button
            type="button"
            onClick={onSendAnother}
            className="cursor-pointer px-4 py-3.5 text-sm font-semibold underline"
          >
            Pin another note
          </button>
        </div>
      </main>
    </div>
  )
}

type PaperFolder = 'all' | 'wish' | 'memory' | 'anonymous' | 'clue' | 'playlists'

export function PaperInbox(props: InboxScreenProps) {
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
    onTogglePin,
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

  const [folder, setFolder] = useState<PaperFolder>('all')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [reportTarget, setReportTarget] = useState<{ kind: 'message' | 'playlist'; id: string } | null>(null)

  const filtered = messages.filter((m) => {
    if (folder === 'wish') return m.kind === 'wish'
    if (folder === 'memory') return m.kind === 'memory'
    if (folder === 'anonymous') return m.senderMode === 'anonymous'
    if (folder === 'clue') return m.senderMode === 'clue'
    return true
  })

  const opened = messages.find((m) => m.id === openId) ?? null

  return (
    <div className="relative min-h-dvh text-[#161310]">
      <PaperBackdrop phase={phase} />
      <PaperTopBar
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
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#161310] px-3.5 py-2 text-xs font-semibold text-[#fffdf8]"
            >
              <Share2 className="size-3.5" />
              Share
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings and private recovery link"
              className="cursor-pointer rounded-md border border-black/15 bg-[#fffdf8] p-2"
            >
              <Settings className="size-4" />
            </button>
          </div>
        }
      />

      {undoBanner && (
        <div className="fixed left-1/2 top-20 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-[#161310] px-5 py-2.5 text-xs font-bold text-[#fffdf8] shadow-xl">
          <span>{undoBanner.label}</span>
          <button type="button" onClick={undoBanner.onUndo} className="cursor-pointer underline">
            Undo
          </button>
        </div>
      )}

      <main className="relative z-10 mx-auto max-w-6xl space-y-10 px-5 pb-24 pt-8 md:px-8">
        {/* Header + Two Separate Copyable Links */}
        <section className="space-y-5 border-b border-black/10 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5c5347]">
              Saved Vault · {space.activity.unopened} unread
            </p>
            <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
              {space.displayName}’s Keepsakes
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

        {/* Folder B Signature 6 Tactile Tabbed Folders */}
        <section aria-label="Keepsake folders" className="grid grid-cols-2 gap-x-5 gap-y-7 md:grid-cols-3 lg:grid-cols-6">
          <TactileFolder
            title="All Notes"
            count={messages.length}
            color="#FFD12A"
            backColor="#D99B00"
            peeks={messages.slice(0, 3).map((m) => m.body)}
            icon={<FolderHeart className="size-4" />}
            active={folder === 'all'}
            onClick={() => setFolder('all')}
          />
          <TactileFolder
            title="Wishes"
            count={messages.filter((m) => m.kind === 'wish').length}
            color="#3B82F6"
            backColor="#1D4ED8"
            peeks={messages.filter((m) => m.kind === 'wish').map((m) => m.body)}
            icon={<Star className="size-4" />}
            active={folder === 'wish'}
            onClick={() => setFolder('wish')}
          />
          <TactileFolder
            title="Memories"
            count={messages.filter((m) => m.kind === 'memory').length}
            color="#FFA31A"
            backColor="#D97706"
            peeks={messages.filter((m) => m.kind === 'memory').map((m) => m.body)}
            icon={<Camera className="size-4" />}
            active={folder === 'memory'}
            onClick={() => setFolder('memory')}
          />
          <TactileFolder
            title="Anonymous"
            count={messages.filter((m) => m.senderMode === 'anonymous').length}
            color="#C0A8FF"
            backColor="#8B5CF6"
            peeks={messages.filter((m) => m.senderMode === 'anonymous').map((m) => m.body)}
            icon={<EyeOff className="size-4" />}
            active={folder === 'anonymous'}
            onClick={() => setFolder('anonymous')}
          />
          <TactileFolder
            title="Clues"
            count={messages.filter((m) => m.senderMode === 'clue').length}
            color="#FF6363"
            backColor="#DC2626"
            peeks={messages.filter((m) => m.senderMode === 'clue').map((m) => m.clueText || m.body)}
            icon={<HelpCircle className="size-4" />}
            active={folder === 'clue'}
            onClick={() => setFolder('clue')}
          />
          <TactileFolder
            title="Mixtape"
            count={playlists.length}
            unitLabel={playlists.length === 1 ? 'playlist' : 'playlists'}
            color="#38D389"
            backColor="#059669"
            peeks={playlists.map((p) => p.title)}
            icon={<Music2 className="size-4" />}
            active={folder === 'playlists'}
            onClick={() => setFolder('playlists')}
          />
        </section>

        {folder === 'playlists' ? (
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
          <div className="rounded-2xl border border-dashed border-black/25 bg-[#fffdf8] p-12 text-center">
            <p className="font-display text-xl font-semibold">Nothing tucked in this folder yet.</p>
            {messages.length === 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onCopyMessageLink}
                  className="cursor-pointer rounded-lg bg-[#161310] px-4 py-2.5 text-xs font-semibold text-[#fffdf8]"
                >
                  Copy message link
                </button>
                <button
                  type="button"
                  onClick={onSeedSample}
                  className="cursor-pointer rounded-lg border border-black/20 px-4 py-2.5 text-xs font-semibold"
                >
                  Add sample notes
                </button>
              </div>
            )}
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((msg, idx) => {
              const tilt = TILTS[idx % TILTS.length]
              const hidden = carried.includes(msg.id)
              return (
                <li key={msg.id} className="h-[240px]">
                  <button
                    type="button"
                    onClick={() => onOpenMessage(msg.id)}
                    style={{
                      visibility: hidden ? 'hidden' : 'visible',
                      transform: `rotate(${tilt}deg)`,
                    }}
                    {...slotProps('paper', msg.id, tilt)}
                    className="relative block size-full cursor-pointer transition-transform hover:-translate-y-2 hover:rotate-0"
                  >
                    <PaperObject message={msg} u={FULL_SIGNAL} favourite={msg.keptClose} />
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        {folder !== 'playlists' && (
          <section className="space-y-4 border-t border-black/10 pt-8">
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

      <PaperRevealModal
        message={opened}
        reduced={reduced}
        isOwner
        favourite={Boolean(opened?.keptClose)}
        onToggleFavourite={() => opened && onToggleKeepClose(opened.id)}
        onTogglePin={() => opened && onTogglePin(opened.id)}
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
        itemLabel={reportTarget?.kind === 'playlist' ? 'playlist' : 'note'}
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

export function PaperShare(props: ShareScreenProps) {
  return (
    <div className="relative min-h-dvh text-[#161310]">
      <PaperBackdrop phase={props.phase} />
      <div className="relative z-10">
        <ShareStudioPanel {...props} />
      </div>
    </div>
  )
}
