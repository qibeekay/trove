import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  EyeOff,
  Flame,
  FolderHeart,
  HelpCircle,
  KeyRound,
  Music2,
  Settings,
  Share2,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { DualLinkShareBar } from '../../components/DualLinkShareBar'
import { OwnerPlaylistsDeck } from '../../components/OwnerPlaylistsDeck'
import { RecoveryKeyModal } from '../../components/RecoveryKeyModal'
import { ReportDialog } from '../../components/ReportDialog'
import { ShareStudioPanel } from '../../components/ShareStudioPanel'
import { TactileFolder } from '../../components/TactileFolder'
import { VisitorNoteComposer } from '../../components/VisitorNoteComposer'
import { VisitorSpotifySection } from '../../components/VisitorSpotifySection'
import { getSenderLabel, lanternVariantStop, publicLinkDisplay } from '../../data/catalog'
import { WorldMark } from '../../stage/WorldMark'
import { slotProps } from '../../types/trove'
import type {
  ClaimScreenProps,
  HomeScreenProps,
  InboxScreenProps,
  SentScreenProps,
  ShareScreenProps,
  TroveMessage,
  VisitorLinkScreenProps,
} from '../../types/trove'
import { FULL_SIGNAL } from '../../utils/sound'
import { LanternObject, MiniLantern } from './LanternObject'
import { LanternRevealModal } from './LanternRevealModal'
import {
  ALONE_PLACE,
  HOME_PLACES,
  INBOX_PLACES,
  NightBackdrop,
  NightRiverScene,
  PaperBoats,
  Reflections,
} from './NightBackdrop'
import type { LanternPlace } from './NightBackdrop'

function usePointerLook(enabled: boolean) {
  const [look, setLook] = useState(0)
  const dragStartRef = useRef<number | null>(null)

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    dragStartRef.current = e.clientX
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (!enabled) return
    const width = e.currentTarget.clientWidth || 1
    if (e.pointerType === 'mouse') {
      setLook(0.5 - e.clientX / width)
    } else if (dragStartRef.current !== null) {
      setLook(((e.clientX - dragStartRef.current) / width) * 1.4)
    }
  }

  const settle = () => {
    dragStartRef.current = null
    setLook(0)
  }

  return {
    look: enabled ? look : 0,
    bind: {
      onPointerDown,
      onPointerMove,
      onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
        if (e.pointerType !== 'mouse') settle()
      },
      onPointerCancel: settle,
      onPointerLeave: settle,
    },
  }
}

function FloatingSkyLantern({
  message,
  place,
  look = 0,
  flying,
  hidden,
  dimmed,
  favourite,
  badgeNew = false,
  dimOpened = false,
  revealBylineHint = false,
  onOpen,
}: {
  message: TroveMessage
  place: LanternPlace
  look?: number
  flying: boolean
  hidden: boolean
  dimmed: boolean
  favourite: boolean
  badgeNew?: boolean
  dimOpened?: boolean
  revealBylineHint?: boolean
  onOpen: () => void
}) {
  const shiftX = look * place.depth
  const stop = lanternVariantStop(message.variant)

  return (
    <li
      style={{ transform: `translate3d(${shiftX}px, 0, 0)` }}
      className={`absolute aspect-[100/130] transition-transform duration-150 ease-out ${place.at}`}
    >
      <button
        type="button"
        aria-label={`Open the lantern from ${getSenderLabel(message, 'someone unsigned', revealBylineHint)}`}
        onClick={onOpen}
        style={{
          visibility: hidden ? 'hidden' : 'visible',
          opacity: dimmed ? 0.28 : 1,
        }}
        className="group absolute inset-0 cursor-pointer rounded-2xl outline-offset-8 transition-opacity duration-250 focus-visible:outline-2 focus-visible:outline-ln-cream"
      >
        <span
          className={`absolute inset-0 ${flying || hidden ? '' : 'ln-bob'}`}
          style={{ animationDuration: `${place.sway}s` }}
        >
          <span
            {...slotProps('lanterns', message.id, place.tilt)}
            className="absolute inset-0 transition-transform duration-200 group-hover:scale-[1.04]"
            style={{
              transform: `rotate(${place.tilt}deg)`,
              filter: dimOpened ? 'brightness(0.72) saturate(0.75)' : undefined,
            }}
          >
            <LanternObject
              message={message}
              u={FULL_SIGNAL}
              favourite={favourite}
              revealBylineHint={revealBylineHint}
            />
          </span>
        </span>
        {badgeNew && (
          <span
            className="absolute -right-1 -top-1 z-10 rounded-full px-2 py-0.5 font-mono-tab text-[10px] font-bold text-ln-ink shadow"
            style={{ backgroundColor: `var(--color-ln-${stop}-core)` }}
          >
            NEW
          </span>
        )}
      </button>
    </li>
  )
}

function TopHeader({
  sound,
  onToggleSound,
  rightExtra,
  onHome,
}: {
  sound: boolean
  onToggleSound: () => void
  rightExtra?: React.ReactNode
  onHome?: () => void
}) {
  return (
    <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 pt-5 md:px-8">
      {onHome ? (
        <button
          type="button"
          onClick={onHome}
          className="cursor-pointer font-ln text-3xl font-bold italic text-ln-cream"
        >
          Trove
        </button>
      ) : (
        <span className="font-ln text-3xl font-bold italic text-ln-cream">Trove</span>
      )}
      <div className="flex items-center gap-2">
        {rightExtra}
        <button
          type="button"
          aria-pressed={sound}
          onClick={onToggleSound}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-ln-cream/35 bg-ln-deep/75 px-3.5 font-ln text-sm font-bold text-ln-cream hover:bg-ln-sky-3"
        >
          {sound ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
          <span className="hidden sm:inline">{sound ? 'Sound on' : 'Sound off'}</span>
        </button>
      </div>
    </header>
  )
}

export function LanternHome(props: HomeScreenProps) {
  const {
    messages,
    playlists,
    favourites,
    activeHandle,
    openId,
    carried,
    flying,
    reduced,
    phase,
    sound,
    onToggleSound,
    onOpenMessage,
    onToggleFavourite,
    onClaim,
    onOpenInbox,
    onExploreDemo,
    play,
  } = props

  const heroMessages = messages.slice(0, 6)
  const opened = heroMessages.find((m) => m.id === openId) ?? messages.find((m) => m.id === openId) ?? null
  const here = phase === 'in'
  const reading = Boolean(opened) && !flying
  const { look, bind } = usePointerLook(here && !reduced && !flying && !reading)

  return (
    <div className="relative min-h-dvh bg-ln-deep font-ln text-ln-cream">
      {/* Full-bleed 100dvh Woodblock Night River Stage + Water Reflections */}
      <section
        aria-label="Floating lanterns over night water"
        className="relative h-dvh min-h-[640px] w-full touch-pan-y select-none overflow-hidden"
        {...bind}
      >
        <NightRiverScene phase={phase} look={look} mode="stage" />
        <Reflections
          messages={heroMessages}
          places={HOME_PLACES}
          shown={here && !flying}
          look={look}
        />

        {/* Floating Sky Header */}
        <header
          style={{ opacity: here ? 1 : 0 }}
          className="absolute inset-x-5 top-3 z-20 flex h-12 items-center justify-between transition-opacity duration-250 lg:inset-x-16 lg:top-7"
        >
          <span className="text-[30px] font-bold italic leading-none lg:text-4xl">Trove</span>
          <div className="flex items-center gap-2">
            {activeHandle ? (
              <button
                type="button"
                onClick={onOpenInbox}
                className="h-10 cursor-pointer rounded-full border border-ln-cream/50 bg-ln-deep/70 px-4 text-base font-bold text-ln-cream transition-colors hover:bg-ln-cream hover:text-ln-ink"
              >
                My sky ({activeHandle})
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onExploreDemo('mara')}
                  className="hidden h-10 cursor-pointer rounded-full border border-ln-cream/40 bg-ln-deep/55 px-4 text-base font-bold text-ln-cream transition-colors hover:bg-ln-sky-3 sm:inline-flex sm:items-center"
                >
                  Demo sky
                </button>
                <button
                  type="button"
                  onClick={onClaim}
                  className="hidden h-10 cursor-pointer rounded-full border border-ln-cream/40 px-4 text-base font-bold text-ln-cream transition-colors hover:bg-ln-sky-3 sm:inline-flex sm:items-center"
                >
                  Sign in
                </button>
              </>
            )}
            <button
              type="button"
              aria-pressed={sound}
              onClick={onToggleSound}
              className="flex h-11 cursor-pointer items-center gap-2 rounded-full px-3 text-base outline-offset-2 transition-colors duration-150 hover:bg-ln-sky-3 focus-visible:outline-2 focus-visible:outline-ln-cream"
            >
              {sound ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
              <span>{sound ? 'Sound on' : 'Sound off'}</span>
            </button>
          </div>
        </header>

        {/* Left Editorial Hero Headline */}
        <div
          style={{
            opacity: here && !reading ? 1 : 0,
            pointerEvents: reading ? 'none' : 'auto',
          }}
          className="absolute inset-x-5 top-[68px] z-10 transition-opacity duration-250 lg:left-16 lg:right-auto lg:top-[14%] lg:w-[540px]"
        >
          <h1 className="text-balance text-[44px] italic leading-[1.02] tracking-[-0.01em] max-lg:[@media(max-height:740px)]:text-[36px] lg:text-[96px] lg:leading-[0.96]">
            Somebody left a light on for you.
          </h1>
          <p className="mt-2 text-[17px] leading-snug text-ln-mist lg:mt-5 lg:max-w-[340px] lg:text-[22px]">
            Friends send 2027 wishes, clues & playlists to your link. Tap a lantern.
          </p>
        </div>

        {/* Six Full-Bleed Floating Lanterns */}
        <ul aria-label="Six sample wishes" className="absolute inset-0 z-10">
          {heroMessages.map((msg, i) => {
            const place = HOME_PLACES[i % HOME_PLACES.length]
            const isHidden =
              carried.includes(msg.id) || (here && !flying && openId === msg.id)
            return (
              <FloatingSkyLantern
                key={msg.id}
                message={msg}
                place={place}
                look={look}
                flying={flying}
                hidden={isHidden}
                dimmed={reading}
                favourite={favourites.includes(msg.id)}
                revealBylineHint
                onOpen={() => onOpenMessage(msg.id)}
              />
            )
          })}
        </ul>

        {/* Floating Origami Paper Boats + Organic Cream Claim CTA on the Water */}
        <div
          style={{
            opacity: here && !reading ? 1 : 0,
            pointerEvents: reading ? 'none' : 'auto',
          }}
          className="absolute inset-x-5 bottom-4 z-20 flex flex-col gap-3.5 transition-opacity duration-250 lg:inset-x-16 lg:bottom-9 lg:flex-row-reverse lg:items-end lg:justify-between"
        >
          <PaperBoats
            worlds={props.worlds}
            active="lanterns"
            onSwitch={props.onSwitch}
            onPreloadWorld={props.onPreloadWorld}
          />

          <div className="text-center lg:text-left">
            <button
              type="button"
              onClick={activeHandle ? onOpenInbox : onClaim}
              className="h-14 w-full cursor-pointer rounded-[30px_22px_32px_20px/26px_32px_22px_30px] bg-ln-cream px-9 text-[22px] font-bold text-ln-ink outline-offset-4 transition-[transform,background-color] duration-150 ease-out hover:bg-white focus-visible:outline-2 focus-visible:outline-ln-cream active:scale-[0.98] lg:h-[70px] lg:w-auto lg:px-14 lg:text-[27px]"
            >
              {activeHandle ? `Open ${activeHandle}’s sky` : 'Claim your link'}
            </button>
            <p className="mt-2 text-base leading-tight text-ln-mist lg:text-lg">
              {activeHandle ? (
                <>
                  Signed in as{' '}
                  <span className="font-bold text-ln-cream">trove/{activeHandle}</span> ·{' '}
                  <button
                    type="button"
                    onClick={onClaim}
                    className="cursor-pointer underline underline-offset-4 hover:text-ln-cream"
                  >
                    claim another
                  </button>
                </>
              ) : (
                <>
                  Your own sky, in ten seconds ·{' '}
                  <button
                    type="button"
                    onClick={() => onExploreDemo('mara')}
                    className="cursor-pointer underline underline-offset-4 hover:text-ln-cream"
                  >
                    or explore Mara’s demo sky
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Scrollable Dedicated Spotify Mixtape Showcase Below the Night River Fold */}
      <section className="relative z-10 border-t border-ln-water-line/45 bg-ln-deep px-5 py-16 md:px-8">
        <div className="mx-auto max-w-6xl space-y-5">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-ln-mist">
                Separate Soundtrack Link · trove/handle/mixtape
              </p>
              <h2 className="text-3xl italic sm:text-4xl">
                Friends also press Spotify records for your 2027
              </h2>
            </div>
          </div>
          <OwnerPlaylistsDeck ownerName="Mara" playlists={playlists} readOnly play={play} />
        </div>
      </section>

      <LanternRevealModal
        message={opened}
        hidden={flying}
        reduced={reduced}
        favourite={Boolean(opened && favourites.includes(opened.id))}
        onToggleFavourite={() => opened && onToggleFavourite(opened.id)}
        onClose={() => onOpenMessage(null)}
      />
    </div>
  )
}

export function LanternClaim(props: ClaimScreenProps) {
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
    play,
  } = props

  return (
    <div className="relative min-h-dvh font-ln text-ln-cream">
      <NightBackdrop phase={phase} quiet />
      <TopHeader sound={sound} onToggleSound={onToggleSound} onHome={onBackHome} />

      <main className="relative z-10 mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 px-5 py-10 md:px-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <p className="text-xs font-bold uppercase tracking-widest text-ln-mist">
            Zero Sign-In Required
          </p>
          <h1 className="text-balance text-4xl italic leading-[1.04] sm:text-6xl">
            {claimed ? 'Your night sky is lit.' : 'Name your night sky.'}
          </h1>
          <p className="text-lg text-ln-mist">
            {claimed
              ? 'Save your private recovery key below so you can open your lantern inbox from any device.'
              : 'Pick your handle and ritual theme. Guests immediately get a private recovery link — email is completely optional.'}
          </p>
          <div className="w-28 pt-2">
            <span className="ln-bob block">
              <MiniLantern variant={1} unlit={!claimed && checkStatus !== 'free'} />
            </span>
          </div>
        </div>

        <div className="rounded-3xl border border-ln-cream/30 bg-ln-deep/85 p-6 shadow-2xl backdrop-blur-xs sm:p-8 lg:col-span-7">
          {claimed ? (
            <div className="space-y-5">
              <div className="rounded-2xl bg-ln-cream p-4 text-ln-ink">
                <p className="text-xs font-bold uppercase tracking-wider opacity-70">
                  Your public shareable link
                </p>
                <p className="mt-1 text-2xl font-bold">{publicLinkDisplay(claimed.space.handle)}</p>
              </div>

              <div className="rounded-2xl border border-dashed border-ln-cream/60 bg-ln-sky-1/70 p-4">
                <div className="flex items-center gap-2 text-ln-1-core">
                  <KeyRound className="size-4" />
                  <p className="text-sm font-bold uppercase tracking-wider">
                    Private Recovery Link (Save this!)
                  </p>
                </div>
                <p className="mt-1 text-sm text-ln-mist">
                  Since no password was needed, this link is your private key to open your inbox on
                  another phone or browser.
                </p>
                <p className="mt-2 truncate rounded-lg bg-black/30 px-3 py-2 font-mono-tab text-xs">
                  {typeof window !== 'undefined'
                    ? `${window.location.origin}${claimed.recoveryPath}`
                    : claimed.recoveryPath}
                </p>
                <button
                  type="button"
                  onClick={onCopyRecovery}
                  className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ln-cream px-4 py-2 text-sm font-bold hover:bg-ln-cream hover:text-ln-ink"
                >
                  {copiedRecovery ? <Check className="size-4" /> : <Copy className="size-4" />}
                  {copiedRecovery ? 'Recovery link copied!' : 'Copy private recovery link'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  play('keep')
                  onContinueToInbox()
                }}
                className="h-13 w-full cursor-pointer rounded-full bg-ln-cream text-xl font-bold text-ln-ink hover:bg-white"
              >
                Enter {claimed.space.displayName}’s sky →
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (checkStatus === 'free' && !submitting) {
                  play('keep')
                  onSubmitClaim()
                }
              }}
              className="space-y-5"
            >
              <div>
                <label className="text-sm font-bold text-ln-mist">1. Choose your personal link</label>
                <div className="mt-1.5 flex h-14 items-center rounded-2xl bg-ln-cream px-4 text-xl text-ln-ink">
                  <span className="opacity-65">trove/</span>
                  <input
                    value={handle}
                    onChange={(e) => onChangeHandle(e.target.value)}
                    placeholder="mara"
                    autoCapitalize="none"
                    autoComplete="off"
                    spellCheck={false}
                    className="h-full min-w-0 flex-1 bg-transparent font-bold outline-none"
                  />
                </div>
                <p className="mt-1.5 text-sm text-ln-mist">
                  {checkStatus === 'free' && `✓ trove/${handle} is available!`}
                  {checkStatus === 'checking' && 'Checking the night sky…'}
                  {checkStatus === 'short' && 'Use 3 or more letters, numbers, or dashes.'}
                  {checkStatus === 'taken' && `Someone already lit trove/${handle}.`}
                  {checkStatus === 'reserved' && `trove/${handle} is reserved.`}
                </p>

                {isDemoHandle && (
                  <button
                    type="button"
                    onClick={onOpenDemoInbox}
                    className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ln-1-core px-4 py-1.5 text-sm font-bold text-ln-1-core hover:bg-ln-1-core hover:text-ln-ink"
                  >
                    Explore demo inbox for trove/{handle} →
                  </button>
                )}

                {suggestions.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => onChangeHandle(s)}
                        className="cursor-pointer rounded-full border border-ln-cream/50 px-3 py-1 text-xs font-bold hover:bg-ln-cream hover:text-ln-ink"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-sm font-bold text-ln-mist">2. Display name</label>
                  <input
                    value={displayName}
                    onChange={(e) => onChangeDisplayName(e.target.value)}
                    placeholder={handle ? handle.charAt(0).toUpperCase() + handle.slice(1) : 'Mara'}
                    className="mt-1 h-11 w-full rounded-xl border border-ln-cream/35 bg-ln-sky-1/70 px-3.5 text-base outline-none focus:border-ln-cream"
                  />
                </div>
                <div>
                  <label className="text-sm font-bold text-ln-mist">
                    Optional backup email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => onChangeEmail(e.target.value)}
                    placeholder="Optional — skip if you like"
                    className="mt-1 h-11 w-full rounded-xl border border-ln-cream/35 bg-ln-sky-1/70 px-3.5 text-base outline-none focus:border-ln-cream"
                  />
                </div>
              </div>

              <div>
                <span className="block text-sm font-bold text-ln-mist">
                  3. Pick your starting ritual theme (morphs live!)
                </span>
                <div className="mt-2 grid grid-cols-2 gap-2.5">
                  {worlds.map((w) => {
                    const current = w.id === 'lanterns'
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onMouseEnter={() => onPreloadWorld(w.id)}
                        onClick={() => onSwitch(w.id)}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-left transition-colors ${
                          current
                            ? 'border-ln-cream bg-ln-cream text-ln-ink'
                            : 'border-ln-cream/30 bg-ln-sky-1/60 hover:bg-ln-sky-3'
                        }`}
                      >
                        <WorldMark id={w.id} className="size-5 shrink-0" />
                        <span className="truncate text-base font-bold">{w.name}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {error && <p className="text-sm font-bold text-rose-300">{error}</p>}

              <button
                type="submit"
                disabled={checkStatus !== 'free' || submitting}
                className="h-13 w-full cursor-pointer rounded-full bg-ln-cream text-xl font-bold text-ln-ink transition-opacity hover:bg-white disabled:opacity-45"
              >
                {submitting ? 'Lighting your sky…' : 'Claim link without sign-in →'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  )
}

export function LanternLink(props: VisitorLinkScreenProps) {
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
    <div className="relative min-h-dvh font-ln text-ln-cream">
      <NightBackdrop phase={phase} />
      <TopHeader
        sound={sound}
        onToggleSound={onToggleSound}
        onHome={onClaimOwn}
        rightExtra={
          isOwner ? (
            <button
              type="button"
              onClick={onOpenOwnerInbox}
              className="h-10 cursor-pointer rounded-full bg-ln-cream px-4 text-sm font-bold text-ln-ink"
            >
              Back to your inbox
            </button>
          ) : (
            <button
              type="button"
              onClick={onClaimOwn}
              className="h-10 cursor-pointer rounded-full border border-ln-cream/45 px-4 text-sm font-bold text-ln-cream"
            >
              Get your own link
            </button>
          )
        }
      />

      <main className="relative z-10 mx-auto max-w-5xl space-y-8 px-5 pb-20 pt-6 md:px-8">
        <PaperBoats
          worlds={worlds}
          active="lanterns"
          onSwitch={onSwitch}
          onPreloadWorld={onPreloadWorld}
        />

        {/* Visitor Header + Sealed Ambient Sky Counts */}
        <section className="grid grid-cols-1 items-center gap-6 rounded-3xl border border-ln-cream/25 bg-ln-deep/75 p-6 backdrop-blur-xs sm:p-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <p className="font-mono-tab text-xs uppercase tracking-widest text-ln-mist">
              {publicLinkDisplay(space.handle, linkMode)} ·{' '}
              {linkMode === 'mixtape' ? 'Spotify Mixtape Link' : 'Private Wish & Clue Link'}
            </p>
            <h1 className="text-4xl italic leading-[1.03] sm:text-6xl">
              {linkMode === 'mixtape'
                ? `${space.displayName}’s 2027 soundtrack`
                : `${space.displayName}’s night sky`}
            </h1>
            <p className="text-lg text-ln-mist">
              {linkMode === 'mixtape'
                ? `${space.activity.playlists} Spotify songs & playlists queued so far. Press a record onto ${space.displayName}’s Side A.`
                : space.activity.total === 0
                  ? `Dark so far — yours will be the very first lantern floating over ${space.displayName}’s water.`
                  : `${space.activity.total} lanterns are floating here. Only ${space.displayName} can open them.`}
            </p>
          </div>

          <div
            aria-hidden="true"
            className="relative h-44 overflow-hidden rounded-2xl border border-ln-cream/15 bg-ln-sky-1 lg:col-span-5"
          >
            <NightRiverScene phase={phase} moonless mode="stage" />
            {[0, 1, 2, 3].map((i) => {
              const variant = ((i % 4) + 1) as 1 | 2 | 3 | 4
              const unlit = space.activity.total === 0 && i > 0
              return (
                <div key={i}>
                  <span
                    className="ln-bob absolute block"
                    style={{
                      left: `${12 + i * 21}%`,
                      top: `${16 + (i % 2) * 18}%`,
                      width: `${34 + (i % 3) * 8}px`,
                      animationDuration: `${7 + i}s`,
                    }}
                  >
                    <MiniLantern variant={variant} unlit={unlit} />
                  </span>
                  {!unlit && (
                    <svg
                      style={{
                        left: `${12 + i * 21}%`,
                        width: `${34 + (i % 3) * 8}px`,
                        fill: `var(--color-ln-${variant}-lit)`,
                      }}
                      className="pointer-events-none absolute bottom-1 h-[24%] overflow-visible"
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                    >
                      {[0, 1, 2].map((r) => {
                        const w = 74 - r * 14
                        const y = 14 + r * 24
                        return (
                          <path
                            key={r}
                            className="ln-ripple"
                            style={{ animationDelay: `${-r * 0.7}s` }}
                            opacity={0.68 - r * 0.16}
                            d={`M${50 - w / 2} ${y} q${w / 2} -7 ${w} 0 q${-w / 2} 7 ${-w} 0`}
                          />
                        )
                      })}
                    </svg>
                  )}
                </div>
              )
            })}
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
            world="lanterns"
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

export function LanternSent(props: SentScreenProps) {
  const {
    space,
    message,
    carried,
    flying,
    phase,
    sound,
    onToggleSound,
    worlds,
    onSwitch,
    onPreloadWorld,
    onSendAnother,
    onDropPlaylist,
    onClaimOwn,
  } = props
  const here = phase === 'in'

  return (
    <div className="relative min-h-dvh overflow-hidden font-ln text-ln-cream">
      <NightRiverScene phase={phase} mode="fixed" />
      <Reflections
        messages={[message]}
        places={[ALONE_PLACE]}
        shown={here && !flying}
      />

      <TopHeader sound={sound} onToggleSound={onToggleSound} onHome={onClaimOwn} />

      <main className="relative z-10 mx-auto flex max-w-4xl flex-col items-center gap-6 px-5 py-8 text-center">
        <PaperBoats
          worlds={worlds}
          active="lanterns"
          onSwitch={onSwitch}
          onPreloadWorld={onPreloadWorld}
        />
        <p className="font-mono-tab text-xs uppercase tracking-widest text-ln-mist">
          Released to {publicLinkDisplay(space.handle)}
        </p>
        <h1 className="text-5xl italic sm:text-7xl">There it goes.</h1>
        <p className="max-w-md text-xl text-ln-mist">
          Your lantern is floating over {space.displayName}’s water now. Only {space.displayName}{' '}
          can read what’s inside.
        </p>

        <div className="relative aspect-[100/130] w-40 sm:w-44">
          <div
            className={flying ? '' : 'ln-bob'}
            style={{
              position: 'absolute',
              inset: 0,
              visibility: carried.includes(message.id) ? 'hidden' : 'visible',
            }}
          >
            <div {...slotProps('lanterns', message.id)} className="absolute inset-0">
              <LanternObject message={message} u={FULL_SIGNAL} />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-4">
          <button
            type="button"
            onClick={onClaimOwn}
            className="h-13 cursor-pointer rounded-full bg-ln-cream px-8 text-xl font-bold text-ln-ink hover:bg-white"
          >
            Claim your own night sky
          </button>
          <button
            type="button"
            onClick={onDropPlaylist}
            className="h-13 cursor-pointer rounded-full border-2 border-ln-cream bg-ln-deep/80 px-6 text-lg font-bold text-ln-cream hover:bg-ln-sky-3"
          >
            Recommend a Spotify playlist too
          </button>
          <button
            type="button"
            onClick={onSendAnother}
            className="h-13 cursor-pointer rounded-full bg-ln-deep/65 px-5 text-lg font-bold text-ln-cream underline underline-offset-4 hover:bg-ln-sky-3"
          >
            Send another lantern
          </button>
        </div>
      </main>
    </div>
  )
}

type InboxFilter = 'all' | 'wish' | 'memory' | 'anonymous' | 'clue' | 'playlists'
const INBOX_PER_PAGE = 8

export function LanternInbox(props: InboxScreenProps) {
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
    flying,
    reduced,
    phase,
    sound,
    onToggleSound,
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

  const [filter, setFilter] = useState<InboxFilter>('all')
  const [page, setPage] = useState(0)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [reportTarget, setReportTarget] = useState<{ kind: 'message' | 'playlist'; id: string } | null>(null)

  const filtered = messages.filter((m) => {
    if (filter === 'wish') return m.kind === 'wish'
    if (filter === 'memory') return m.kind === 'memory'
    if (filter === 'anonymous') return m.senderMode === 'anonymous'
    if (filter === 'clue') return m.senderMode === 'clue'
    return true
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / INBOX_PER_PAGE))
  const openIdx = openId ? filtered.findIndex((m) => m.id === openId) : -1
  const currentPage =
    openIdx >= 0 ? Math.floor(openIdx / INBOX_PER_PAGE) : Math.min(page, totalPages - 1)
  const pageMessages = filtered.slice(
    currentPage * INBOX_PER_PAGE,
    (currentPage + 1) * INBOX_PER_PAGE
  )
  const activePlaces = pageMessages.length === 1 ? [ALONE_PLACE] : INBOX_PLACES

  const opened = messages.find((m) => m.id === openId) ?? null
  const here = phase === 'in'
  const reading = Boolean(opened) && !flying
  const { look, bind } = usePointerLook(here && !reduced && !flying && !reading)

  const changeFilter = (next: InboxFilter) => {
    setFilter(next)
    setPage(0)
  }

  return (
    <div className="relative min-h-dvh bg-ln-deep font-ln text-ln-cream">
      <NightBackdrop phase={phase} quiet />
      <TopHeader
        sound={sound}
        onToggleSound={onToggleSound}
        rightExtra={
          <>
            <button
              type="button"
              onClick={onOpenShareChooser ?? onShareMessageInvite}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-ln-cream px-4 text-sm font-bold text-ln-ink"
            >
              <Share2 className="size-3.5" />
              Share
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings and private recovery key"
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-ln-cream/40 bg-ln-deep/70 px-3.5 text-sm font-bold"
            >
              <Settings className="size-4" />
              <span className="hidden sm:inline">Key & Rules</span>
            </button>
          </>
        }
      />

      {undoBanner && (
        <div className="fixed left-1/2 top-16 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-ln-cream px-5 py-2.5 text-sm font-bold text-ln-ink shadow-2xl">
          <span>{undoBanner.label}</span>
          <button type="button" onClick={undoBanner.onUndo} className="cursor-pointer underline">
            Undo
          </button>
        </div>
      )}

      <main className="relative z-10 mx-auto max-w-6xl space-y-8 px-5 pb-24 pt-6 md:px-8">
        {/* Owner Hero + Two Separate Shareable Links */}
        <section className="space-y-5 rounded-3xl border border-ln-cream/25 bg-ln-deep/75 p-6 backdrop-blur-xs sm:p-8">
          <div>
            <p className="font-mono-tab text-xs uppercase tracking-widest text-ln-mist">
              Private Owner Sky · {space.activity.unopened} still sealed
            </p>
            <h1 className="mt-1 text-4xl italic sm:text-6xl">{space.displayName}’s sky</h1>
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

        {/* Paper Boats Theme Morph Switcher */}
        <PaperBoats
          worlds={props.worlds}
          active="lanterns"
          onSwitch={props.onSwitch}
          onPreloadWorld={props.onPreloadWorld}
        />

        {/* Folder B Tactile Folders Hierarchy */}
        <section aria-label="Filter your keepsakes" className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          <TactileFolder
            title="All Lights"
            count={messages.length}
            color="#FFD12A"
            backColor="#D99B00"
            peeks={messages.slice(0, 3).map((m) => m.body)}
            icon={<FolderHeart className="size-4" />}
            active={filter === 'all'}
            onClick={() => changeFilter('all')}
          />
          <TactileFolder
            title="2027 Wishes"
            count={messages.filter((m) => m.kind === 'wish').length}
            color="#4B8BFF"
            backColor="#1D4ED8"
            peeks={messages.filter((m) => m.kind === 'wish').map((m) => m.body)}
            icon={<Star className="size-4" />}
            active={filter === 'wish'}
            onClick={() => changeFilter('wish')}
          />
          <TactileFolder
            title="Memories"
            count={messages.filter((m) => m.kind === 'memory').length}
            color="#FF8552"
            backColor="#C94114"
            peeks={messages.filter((m) => m.kind === 'memory').map((m) => m.body)}
            icon={<Flame className="size-4" />}
            active={filter === 'memory'}
            onClick={() => changeFilter('memory')}
          />
          <TactileFolder
            title="Anonymous"
            count={messages.filter((m) => m.senderMode === 'anonymous').length}
            color="#C0A8FF"
            backColor="#8B5CF6"
            peeks={messages.filter((m) => m.senderMode === 'anonymous').map((m) => m.body)}
            icon={<EyeOff className="size-4" />}
            active={filter === 'anonymous'}
            onClick={() => changeFilter('anonymous')}
          />
          <TactileFolder
            title="Clues"
            count={messages.filter((m) => m.senderMode === 'clue').length}
            color="#FF637D"
            backColor="#DC264A"
            peeks={messages.filter((m) => m.senderMode === 'clue').map((m) => m.clueText || m.body)}
            icon={<HelpCircle className="size-4" />}
            active={filter === 'clue'}
            onClick={() => changeFilter('clue')}
          />
          <TactileFolder
            title="Playlists"
            count={playlists.length}
            unitLabel={playlists.length === 1 ? 'playlist' : 'playlists'}
            color="#38D389"
            backColor="#059669"
            peeks={playlists.map((p) => p.title)}
            icon={<Music2 className="size-4" />}
            active={filter === 'playlists'}
            onClick={() => changeFilter('playlists')}
          />
        </section>

        {filter === 'playlists' ? (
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
        ) : (
          /* Authentic Night River Sky Stage with Live Water Reflections */
          <section
            aria-label="Your floating lanterns over the river"
            className="relative h-[530px] w-full touch-pan-y select-none overflow-hidden rounded-3xl border border-ln-cream/20 shadow-2xl sm:h-[600px]"
            {...bind}
          >
            <NightRiverScene phase={phase} look={look} mode="stage" />
            <Reflections
              messages={pageMessages}
              places={activePlaces}
              shown={here && !flying && pageMessages.length > 0}
              look={look}
            />

            {filtered.length === 0 ? (
              <div className="relative z-10 flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
                <div className="ln-bob w-24">
                  <MiniLantern variant={1} unlit />
                </div>
                <p className="max-w-sm text-xl italic">
                  {messages.length === 0
                    ? `Share your message link and the first lantern will float over your water, ${space.displayName}.`
                    : 'No lanterns in this folder yet.'}
                </p>
                {messages.length === 0 && (
                  <div className="flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={onCopyMessageLink}
                      className="h-11 cursor-pointer rounded-full bg-ln-cream px-5 text-base font-bold text-ln-ink"
                    >
                      Copy message link
                    </button>
                    <button
                      type="button"
                      onClick={onSeedSample}
                      className="h-11 cursor-pointer rounded-full border border-ln-cream/50 bg-ln-deep/75 px-5 text-base font-bold"
                    >
                      Try sample lanterns
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <p className="pointer-events-none absolute left-5 top-4 z-10 text-sm italic text-ln-mist">
                  Tap any glowing lantern to read the note inside
                </p>

                <ul aria-label="Your floating lanterns" className="absolute inset-0 z-10">
                  {pageMessages.map((msg, idx) => {
                    const place = activePlaces[idx % activePlaces.length]
                    const isHidden =
                      carried.includes(msg.id) || (here && !flying && openId === msg.id)
                    return (
                      <FloatingSkyLantern
                        key={msg.id}
                        message={msg}
                        place={place}
                        look={look}
                        flying={flying}
                        hidden={isHidden}
                        dimmed={reading}
                        favourite={msg.keptClose}
                        badgeNew={!msg.opened}
                        dimOpened={msg.opened}
                        onOpen={() => onOpenMessage(msg.id)}
                      />
                    )
                  })}
                </ul>

                {totalPages > 1 && (
                  <div className="absolute inset-x-0 bottom-4 z-20 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      aria-label="Newer lanterns"
                      disabled={currentPage === 0}
                      onClick={() => {
                        play('tap')
                        setPage((p) => Math.max(0, p - 1))
                      }}
                      className="flex size-10 cursor-pointer items-center justify-center rounded-full border border-ln-cream/35 bg-ln-deep/85 text-ln-cream hover:bg-ln-sky-3 disabled:opacity-40"
                    >
                      <ChevronLeft className="size-5" />
                    </button>
                    <span className="rounded-full bg-ln-deep/80 px-4 py-1.5 text-sm font-bold text-ln-cream">
                      {currentPage * INBOX_PER_PAGE + 1} to{' '}
                      {Math.min(filtered.length, (currentPage + 1) * INBOX_PER_PAGE)} of{' '}
                      {filtered.length}
                    </span>
                    <button
                      type="button"
                      aria-label="Older lanterns"
                      disabled={currentPage >= totalPages - 1}
                      onClick={() => {
                        play('tap')
                        setPage((p) => Math.min(totalPages - 1, p + 1))
                      }}
                      className="flex size-10 cursor-pointer items-center justify-center rounded-full border border-ln-cream/35 bg-ln-deep/85 text-ln-cream hover:bg-ln-sky-3 disabled:opacity-40"
                    >
                      <ChevronRight className="size-5" />
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* Playable Spotify Mixtape Section always accessible below messages too */}
        {filter !== 'playlists' && (
          <section className="space-y-4 pt-4">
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

      <LanternRevealModal
        message={opened}
        hidden={flying}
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
        itemLabel={reportTarget?.kind === 'playlist' ? 'playlist' : 'message'}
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

export function LanternShare(props: ShareScreenProps) {
  return (
    <div className="relative min-h-dvh font-ln text-ln-cream">
      <NightBackdrop phase={props.phase} quiet />
      <div className="relative z-10">
        <ShareStudioPanel {...props} />
      </div>
    </div>
  )
}
