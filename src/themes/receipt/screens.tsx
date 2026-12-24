import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import {
  Archive,
  Flag,
  Settings,
  Share2,
  Star,
  Trash2,
} from 'lucide-react'
import { ClaimAndLoginCard } from '../../components/ClaimAndLoginCard'
import { DualLinkShareBar } from '../../components/DualLinkShareBar'
import { OwnerPlaylistsDeck } from '../../components/OwnerPlaylistsDeck'
import { RecoveryKeyModal } from '../../components/RecoveryKeyModal'
import { ReportDialog } from '../../components/ReportDialog'
import { ShareStudioPanel } from '../../components/ShareStudioPanel'
import { VisitorNoteComposer } from '../../components/VisitorNoteComposer'
import { VisitorSpotifySection } from '../../components/VisitorSpotifySection'
import { getSenderLabel, publicLinkDisplay } from '../../data/catalog'
import { openProps, slotProps } from '../../types/trove'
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
import { PrintedReceiptBody, ReceiptObject, receiptPrice } from './ReceiptObject'
import {
  Barcode,
  CounterBackdrop,
  ModeKeys,
  ReceiptTopRegister,
  TILL_GREEN_BTN,
  ZigzagTear,
} from './ReceiptShell'

function UnrollingLine({
  message,
  open,
  hidden,
  reduced,
  favourite,
  isOwner = false,
  onToggle,
  onFavourite,
  onRevealClue,
  onShareCard,
  onArchive,
  onReport,
  onDelete,
}: {
  message: TroveMessage
  open: boolean
  hidden: boolean
  reduced: boolean
  favourite: boolean
  isOwner?: boolean
  onToggle: () => void
  onFavourite: () => void
  onRevealClue?: () => void
  onShareCard?: () => void
  onArchive?: () => void
  onReport?: () => void
  onDelete?: () => void
}) {
  const drawerRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!open || reduced || !drawerRef.current) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        drawerRef.current,
        { height: 0, opacity: 0.4 },
        { height: 'auto', opacity: 1, duration: 0.26, ease: 'steps(7)' }
      )
    })
    return () => ctx.revert()
  }, [open, reduced])

  return (
    <li
      {...(open ? openProps('receipt', message.id) : {})}
      className="border-b border-dashed border-rc-faint last:border-b-0"
    >
      <div style={{ visibility: hidden ? 'hidden' : 'visible' }}>
        <button
          type="button"
          aria-expanded={open}
          onClick={onToggle}
          {...slotProps('receipt', message.id)}
          className="relative block h-[62px] w-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-rc-ink"
        >
          <ReceiptObject message={message} u={FULL_SIGNAL} open={open} favourite={favourite} />
        </button>

        {open && (
          <div ref={drawerRef} className="overflow-hidden bg-rc-paper">
            <PrintedReceiptBody
              message={message}
              isOwner={isOwner}
              onRevealClue={onRevealClue}
            />
            <div className="flex flex-wrap gap-2 px-4 pb-4 font-rc">
              <button
                type="button"
                onClick={onFavourite}
                className={`inline-flex h-10 cursor-pointer items-center gap-1.5 border-2 border-rc-ink px-3 text-xs font-bold uppercase ${
                  favourite ? 'bg-rc-ink text-rc-paper' : 'hover:bg-rc-key'
                }`}
              >
                <Star className={`size-3.5 ${favourite ? 'fill-current' : ''}`} />
                {favourite ? 'Starred' : 'Star line'}
              </button>

              {isOwner && onShareCard && (
                <button
                  type="button"
                  onClick={onShareCard}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 border-2 border-rc-ink px-3 text-xs font-bold uppercase hover:bg-rc-go"
                >
                  <Share2 className="size-3.5" />
                  Print card
                </button>
              )}

              {isOwner && onArchive && (
                <button
                  type="button"
                  onClick={onArchive}
                  className="inline-flex h-10 cursor-pointer items-center gap-1 border border-rc-ink px-2.5 text-xs font-bold uppercase hover:bg-rc-key"
                >
                  <Archive className="size-3.5" />
                  File away
                </button>
              )}

              {isOwner && onReport && (
                <button
                  type="button"
                  onClick={onReport}
                  className="inline-flex h-10 cursor-pointer items-center gap-1 border border-rc-ink px-2.5 text-xs font-bold uppercase text-rc-shade hover:bg-rc-key"
                >
                  <Flag className="size-3.5" />
                  Report
                </button>
              )}

              {isOwner && onDelete && (
                <button
                  type="button"
                  onClick={onDelete}
                  className="inline-flex h-10 cursor-pointer items-center gap-1 border border-rc-ink px-2.5 text-xs font-bold uppercase text-rc-shade hover:bg-rc-key"
                >
                  <Trash2 className="size-3.5" />
                  Shred
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </li>
  )
}

export function ReceiptHome(props: HomeScreenProps) {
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
    onOpenMessage,
    onToggleFavourite,
    onClaim,
    onOpenInbox,
    onExploreDemo,
    play,
  } = props
  const [combined, setCombined] = useState(false)
  const opened = messages.find((m) => m.id === openId)
  const starred = messages.filter((m) => favourites.includes(m.id))

  return (
    <div className="relative min-h-dvh font-rc text-rc-ink">
      <CounterBackdrop phase={phase} />
      <ReceiptTopRegister
        status={
          opened
            ? `${getSenderLabel(opened, 'WITHHELD')}: ${receiptPrice(opened)}`
            : `${messages.length} ITEMS RUNG UP · NO REFUNDS`
        }
        sound={sound}
        onToggleSound={onToggleSound}
        rightAction={
          activeHandle ? (
            <button
              type="button"
              onClick={onOpenInbox}
              className="h-10 cursor-pointer bg-rc-go px-3.5 font-rc text-xs font-extrabold uppercase text-rc-ink hover:bg-white"
            >
              TAB: {activeHandle}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/claim?tab=login"
                className="inline-flex h-10 cursor-pointer items-center border border-rc-till-edge px-3 font-rc text-xs font-bold uppercase text-rc-key hover:text-rc-go"
              >
                LOG IN
              </Link>
              <button
                type="button"
                onClick={onClaim}
                className="h-10 cursor-pointer bg-rc-go px-3.5 font-rc text-xs font-extrabold uppercase text-rc-ink hover:bg-white"
              >
                CLAIM TAB
              </button>
            </div>
          )
        }
      />

      <main className="relative z-10 mx-auto max-w-6xl space-y-10 px-4 pb-20 pt-8 md:px-8">
        {/* Two-column Cash Register + Thermal Receipt Strip */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6 lg:sticky lg:top-24">
            <div className="border-4 border-rc-ink bg-rc-paper p-6 shadow-[10px_10px_0_var(--color-rc-shade)]">
              <p className="text-xs font-bold uppercase text-rc-faint">
                HONEST NOTES & MIXTAPES · LOGIN OR QUICK OPEN
              </p>
              <h1 className="mt-2 font-rc-tall text-7xl uppercase leading-[0.86] sm:text-8xl">
                NO REFUNDS, NO STORIES
              </h1>
              <p className="mt-3 text-sm font-medium leading-relaxed">
                Share one personal link. Friends ring up sweet memories, secret clues, good
                wishes, and playable Spotify playlists. Talk am with full chest or hide face — you
                keep the receipt.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => onExploreDemo('gerald')}
                  className="cursor-pointer border-2 border-rc-ink bg-rc-key px-4 py-2.5 text-xs font-bold uppercase hover:bg-white"
                >
                  Open Gerald’s demo tab →
                </button>
              </div>
            </div>

            {/* Cash Register Till Keypad Switcher */}
            <div className="border-4 border-rc-till-edge bg-rc-till p-4 text-rc-key shadow-2xl sm:p-5">
              <p className="mb-2.5 text-[11px] font-bold uppercase text-rc-go">
                SELECT REGISTER MODE (MORPHS ITEMS LIVE):
              </p>
              <ModeKeys
                worlds={props.worlds}
                active="receipt"
                onSwitch={props.onSwitch}
                onPreloadWorld={props.onPreloadWorld}
              />
              <button
                type="button"
                onClick={activeHandle ? onOpenInbox : onClaim}
                className={`mt-3 w-full ${TILL_GREEN_BTN}`}
              >
                <span className="text-lg font-extrabold sm:text-2xl">
                  {activeHandle ? `OPEN ${activeHandle}’S TAB` : 'CLAIM YOUR LINK'}
                </span>
                <span className="text-right text-xs font-bold leading-4">
                  TOTAL DUE
                  <br />
                  0.00, ODDLY
                </span>
              </button>
            </div>
          </div>

          {/* Thermal Receipt Paper Strip */}
          <div className="lg:col-span-6">
            <div className="bg-rc-paper shadow-[10px_10px_0_var(--color-rc-shade)]">
              <div className="px-5 pb-4 pt-6">
                <h2 className="font-rc-tall text-7xl uppercase leading-none">EVERYTHING, ITEMISED</h2>
                <p className="mt-2 text-xs font-bold uppercase text-rc-faint">
                  TAP ANY LINE ITEM BELOW TO UNROLL IT
                </p>
              </div>

              <ul className="border-y-2 border-dashed border-rc-ink">
                {messages.slice(0, 6).map((msg) => (
                  <UnrollingLine
                    key={msg.id}
                    message={msg}
                    open={openId === msg.id}
                    hidden={carried.includes(msg.id)}
                    reduced={reduced}
                    favourite={favourites.includes(msg.id)}
                    onToggle={() => onOpenMessage(openId === msg.id ? null : msg.id)}
                    onFavourite={() => onToggleFavourite(msg.id)}
                  />
                ))}
              </ul>

              <dl className="space-y-1.5 px-5 pt-5 text-xs font-bold uppercase">
                <div className="flex justify-between">
                  <dt>MEMORIES × {messages.filter((m) => m.kind === 'memory').length}</dt>
                  <dd>NON-REFUNDABLE</dd>
                </div>
                <div className="flex justify-between">
                  <dt>GOOD WISHES × {messages.filter((m) => m.kind !== 'memory').length}</dt>
                  <dd>ON ORDER</dd>
                </div>
                <div className="flex justify-between">
                  <dt>SPOTIFY PLAYLISTS × {playlists.length}</dt>
                  <dd>INCLUDED</dd>
                </div>
              </dl>

              <div className="px-5 pt-5">
                <button
                  type="button"
                  disabled={starred.length === 0}
                  onClick={() => {
                    play('tap')
                    setCombined((c) => !c)
                  }}
                  className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 border-2 border-rc-ink text-xs font-bold uppercase hover:bg-rc-ink hover:text-rc-paper disabled:border-dashed disabled:opacity-45"
                >
                  <Star className="size-3.5 fill-current" />
                  {starred.length === 0
                    ? 'Star a line to combine'
                    : combined
                      ? 'Fold combined slip'
                      : `Combine ${starred.length} starred item${starred.length > 1 ? 's' : ''}`}
                </button>
              </div>

              {combined && starred.length > 0 && (
                <div className="mt-4 border-t-2 border-dashed border-rc-ink px-5 pt-4">
                  <p className="font-rc-tall text-5xl uppercase">KEEP THESE ONES</p>
                  {starred.map((m) => (
                    <div key={m.id} className="mt-2 border-b border-dotted border-rc-faint pb-2">
                      <p className="text-xs font-bold uppercase">{getSenderLabel(m)}</p>
                      <p className="mt-1 text-xs">“{m.body}”</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="px-5 pb-6 pt-5">
                <Barcode />
                <p className="mt-2 text-center text-[11px] font-bold uppercase text-rc-faint">
                  RETAIN FOR YOUR RECORDS · NO REFUNDS OR EXCHANGES
                </p>
              </div>
            </div>
            <ZigzagTear />
          </div>
        </div>

        {/* Playable Spotify Mixtape Add-On */}
        <section className="border-4 border-rc-ink bg-rc-paper p-6 shadow-[10px_10px_0_var(--color-rc-shade)]">
          <p className="text-xs font-bold uppercase text-rc-faint">AUDIO ADD-ONS · SEPARATE SECTION</p>
          <h2 className="mt-1 font-rc-tall text-6xl uppercase leading-none">
            SPOTIFY PLAYLIST RECEIPTS
          </h2>
          <div className="mt-5">
            <OwnerPlaylistsDeck ownerName="Gerald" playlists={playlists} readOnly play={play} />
          </div>
        </section>
      </main>
    </div>
  )
}

export function ReceiptClaim(props: ClaimScreenProps) {
  const { checkStatus, claimed, authTab, onBackHome, phase, sound, onToggleSound } = props

  return (
    <div className="relative min-h-dvh font-rc text-rc-ink">
      <CounterBackdrop phase={phase} />
      <ReceiptTopRegister
        status={claimed ? 'TAB OPENED' : `STOCK CHECK: ${checkStatus.toUpperCase()}`}
        sound={sound}
        onToggleSound={onToggleSound}
        onHome={onBackHome}
      />

      <main className="relative z-10 mx-auto max-w-2xl px-4 py-10">
        <div className="bg-rc-paper p-6 shadow-[12px_12px_0_var(--color-rc-shade)] sm:p-8">
          <h1 className="font-rc-tall text-7xl uppercase leading-none">
            {claimed
              ? 'TAB PRINTED'
              : authTab === 'login'
                ? 'LOG IN TO YOUR TAB'
                : 'OPEN YOUR TAB'}
          </h1>
          <p className="mt-2 border-b-2 border-dashed border-rc-ink pb-4 text-xs font-bold uppercase text-rc-faint">
            SAVE WITH PASSWORD (ANY DEVICE) OR QUICK USERNAME (THIS BROWSER)
          </p>

          <div className="mt-5">
            <ClaimAndLoginCard {...props} />
          </div>

          <div className="mt-6">
            <Barcode />
          </div>
        </div>
        <ZigzagTear />
      </main>
    </div>
  )
}

export function ReceiptLink(props: VisitorLinkScreenProps) {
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
    <div className="relative min-h-dvh font-rc text-rc-ink">
      <CounterBackdrop phase={phase} />
      <ReceiptTopRegister
        status={
          linkMode === 'mixtape'
            ? `${space.displayName.toUpperCase()}’S SPOTIFY MIXTAPE`
            : `${space.displayName.toUpperCase()}’S TAB IS OPEN`
        }
        sound={sound}
        onToggleSound={onToggleSound}
        onHome={onClaimOwn}
        rightAction={
          isOwner ? (
            <button
              type="button"
              onClick={onOpenOwnerInbox}
              className="h-10 cursor-pointer bg-rc-go px-3 text-xs font-extrabold uppercase text-rc-ink"
            >
              OWNER INBOX
            </button>
          ) : undefined
        }
      />

      <main className="relative z-10 mx-auto max-w-5xl space-y-8 px-4 pb-20 pt-8 md:px-8">
        <div className="border-4 border-rc-till-edge bg-rc-till p-3.5 text-rc-key shadow-xl">
          <ModeKeys
            worlds={worlds}
            active="receipt"
            onSwitch={onSwitch}
            onPreloadWorld={onPreloadWorld}
          />
        </div>

        {/* Redacted Thermal Summary */}
        <section className="bg-rc-paper p-6 shadow-[10px_10px_0_var(--color-rc-shade)] sm:p-8">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase text-rc-faint">
                {publicLinkDisplay(space.handle, linkMode)}
              </p>
              <h1 className="mt-1 font-rc-tall text-7xl uppercase leading-none sm:text-8xl">
                {linkMode === 'mixtape'
                  ? `${space.displayName.toUpperCase()}’S MIXTAPE`
                  : `${space.displayName.toUpperCase()}’S TAB`}
              </h1>
              <p className="mt-2 text-xs font-bold uppercase text-rc-faint">
                {linkMode === 'mixtape'
                  ? `${space.activity.playlists} SPOTIFY RECORDS QUEUED SO FAR`
                  : `TAB IS OPEN · ${space.activity.total} ITEMS ON FILE · CONTENTS WITHHELD`}
              </p>
            </div>
            <div aria-hidden="true" className="space-y-2 lg:col-span-5">
              <p className="text-[11px] font-bold uppercase text-rc-faint">
                {linkMode === 'mixtape' ? 'PRESSING STUDIO READY:' : 'REDACTED ITEMS ON FILE:'}
              </p>
              {[62, 46, 74, 53].map((w, idx) => (
                <div key={idx} className="flex justify-between gap-4">
                  <span className="h-3.5 bg-rc-ink" style={{ width: `${w}%` }} />
                  <span className="h-3.5 w-14 bg-rc-ink" />
                </div>
              ))}
            </div>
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
            world="receipt"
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

export function ReceiptSent(props: SentScreenProps) {
  const { space, message, carried, phase, sound, onToggleSound, worlds, onSwitch, onPreloadWorld, onSendAnother, onDropPlaylist, onClaimOwn } = props
  return (
    <div className="relative min-h-dvh font-rc text-rc-ink">
      <CounterBackdrop phase={phase} />
      <ReceiptTopRegister
        status={`CHARGED TO ${space.displayName.toUpperCase()}`}
        sound={sound}
        onToggleSound={onToggleSound}
        onHome={onClaimOwn}
      />

      <main className="relative z-10 mx-auto max-w-xl space-y-6 px-4 py-10">
        <div className="border-4 border-rc-till-edge bg-rc-till p-3 text-rc-key shadow-xl">
          <ModeKeys
            worlds={worlds}
            active="receipt"
            onSwitch={onSwitch}
            onPreloadWorld={onPreloadWorld}
          />
        </div>
        <div className="bg-rc-paper p-6 shadow-[12px_12px_0_var(--color-rc-shade)]">
          <h1 className="font-rc-tall text-8xl uppercase leading-none">RUNG UP</h1>
          <p className="mt-2 text-xs font-bold uppercase text-rc-faint">
            CUSTOMER COPY · ORIGINAL DELIVERED TO {space.displayName.toUpperCase()}
          </p>

          <div
            className="my-5 border-y-2 border-dashed border-rc-ink"
            style={{ visibility: carried.includes(message.id) ? 'hidden' : 'visible' }}
          >
            <div {...slotProps('receipt', message.id)} className="relative h-[62px] w-full">
              <ReceiptObject message={message} u={FULL_SIGNAL} open />
            </div>
            <PrintedReceiptBody message={message} />
          </div>

          <p className="mx-auto my-4 w-fit -rotate-2 border-4 border-rc-shade px-4 py-1 text-lg font-extrabold uppercase text-rc-shade">
            SENT TO {space.displayName}
          </p>

          <div className="mt-6 space-y-2.5">
            <button type="button" onClick={onClaimOwn} className={`w-full ${TILL_GREEN_BTN}`}>
              <span className="text-lg font-extrabold">OPEN YOUR OWN TAB</span>
              <span className="text-xs font-bold">FREE →</span>
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onDropPlaylist}
                className="h-11 cursor-pointer border-2 border-rc-ink bg-rc-key text-xs font-bold uppercase hover:bg-white"
              >
                + Add Spotify playlist
              </button>
              <button
                type="button"
                onClick={onSendAnother}
                className="h-11 cursor-pointer border-2 border-rc-ink text-xs font-bold uppercase hover:bg-rc-ink hover:text-rc-paper"
              >
                Ring up another
              </button>
            </div>
          </div>

          <div className="mt-6">
            <Barcode />
          </div>
        </div>
        <ZigzagTear />
      </main>
    </div>
  )
}

type ReceiptTab = 'all' | 'unread' | 'starred' | 'clues' | 'playlists'

export function ReceiptInbox(props: InboxScreenProps) {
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

  const [tab, setTab] = useState<ReceiptTab>('all')
  const [combined, setCombined] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [reportTarget, setReportTarget] = useState<{ kind: 'message' | 'playlist'; id: string } | null>(null)

  const filtered = messages.filter((m) => {
    if (tab === 'unread') return !m.opened
    if (tab === 'starred') return m.keptClose
    if (tab === 'clues') return m.senderMode === 'clue'
    return true
  })
  const starred = messages.filter((m) => m.keptClose)

  return (
    <div className="relative min-h-dvh font-rc text-rc-ink">
      <CounterBackdrop phase={phase} />
      <ReceiptTopRegister
        status={`${space.activity.unopened} UNOPENED · ${playlists.length} PLAYLISTS`}
        sound={sound}
        onToggleSound={onToggleSound}
        rightAction={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenShareChooser ?? onShareMessageInvite}
              className="h-10 cursor-pointer bg-rc-go px-3 text-xs font-extrabold uppercase text-rc-ink"
            >
              SHARE
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="House rules and recovery key"
              className="inline-flex h-10 cursor-pointer items-center gap-1 border border-rc-till-edge px-2.5 text-xs font-bold uppercase text-rc-key hover:text-rc-go"
            >
              <Settings className="size-4" />
              <span className="hidden sm:inline">RULES</span>
            </button>
          </div>
        }
      />

      {undoBanner && (
        <div className="fixed left-1/2 top-20 z-50 flex -translate-x-1/2 items-center gap-3 border-2 border-rc-ink bg-rc-go px-4 py-2 text-xs font-extrabold uppercase shadow-xl">
          <span>{undoBanner.label}</span>
          <button type="button" onClick={undoBanner.onUndo} className="cursor-pointer underline">
            UNDO
          </button>
        </div>
      )}

      <main className="relative z-10 mx-auto max-w-6xl space-y-8 px-4 pb-24 pt-8 md:px-8">
        <div className="space-y-4 border-4 border-rc-till-edge bg-rc-till p-4 text-rc-key shadow-xl">
          <ModeKeys
            worlds={props.worlds}
            active="receipt"
            onSwitch={props.onSwitch}
            onPreloadWorld={props.onPreloadWorld}
          />
          <DualLinkShareBar
            handle={space.handle}
            copiedKind={copiedKind}
            onCopyMessageLink={onCopyMessageLink}
            onCopyMixtapeLink={onCopyMixtapeLink}
            onNativeShareLink={onNativeShareLink}
            onShareMessageInvite={onShareMessageInvite}
            onShareMixtapeInvite={onShareMixtapeInvite}
          />
        </div>

        <div className="mx-auto max-w-3xl">
          <div className="bg-rc-paper shadow-[12px_12px_0_var(--color-rc-shade)]">
            <div className="px-5 pb-4 pt-6">
              <h1 className="font-rc-tall text-7xl uppercase leading-none sm:text-8xl">
                {space.displayName.toUpperCase()}’S TAB
              </h1>
            </div>

            {/* Register Filter Tabs */}
            <div role="tablist" className="grid grid-cols-5 border-y-2 border-rc-ink text-xs font-bold uppercase">
              {(
                [
                  ['all', `ALL (${messages.length})`],
                  ['unread', `NEW (${space.activity.unopened})`],
                  ['starred', `STAR (${starred.length})`],
                  ['clues', 'CLUES'],
                  ['playlists', `TAPE (${playlists.length})`],
                ] as [ReceiptTab, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => {
                    play('tap')
                    setTab(key)
                  }}
                  className={`h-11 cursor-pointer border-r border-rc-ink px-1 last:border-r-0 ${
                    tab === key ? 'bg-rc-ink text-rc-paper' : 'hover:bg-rc-key'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === 'playlists' ? (
              <div className="p-5">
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
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-8 text-center">
                <p className="font-rc-tall text-6xl uppercase">NOTHING RUNG UP</p>
                <p className="mt-2 text-xs uppercase text-rc-faint">
                  SHARE YOUR TAB LINK OR PRINT SAMPLE ITEMS TO TEST THE REGISTER.
                </p>
                {messages.length === 0 && (
                  <button
                    type="button"
                    onClick={onSeedSample}
                    className="mt-4 cursor-pointer border-2 border-rc-ink px-4 py-2 text-xs font-bold uppercase hover:bg-rc-ink hover:text-rc-paper"
                  >
                    PRINT SAMPLE ITEMS
                  </button>
                )}
              </div>
            ) : (
              <>
                <ul className="border-b-2 border-dashed border-rc-ink">
                  {filtered.map((msg) => (
                    <UnrollingLine
                      key={msg.id}
                      message={msg}
                      open={openId === msg.id}
                      hidden={carried.includes(msg.id)}
                      reduced={reduced}
                      favourite={msg.keptClose}
                      isOwner
                      onToggle={() => onOpenMessage(openId === msg.id ? null : msg.id)}
                      onFavourite={() => onToggleKeepClose(msg.id)}
                      onRevealClue={() => onRevealClue(msg.id)}
                      onShareCard={() => onShareMessageCard(msg)}
                      onArchive={() => onArchiveMessage(msg.id, true)}
                      onReport={() => setReportTarget({ kind: 'message', id: msg.id })}
                      onDelete={() => onDeleteMessage(msg.id)}
                    />
                  ))}
                </ul>

                <div className="px-5 pt-5">
                  <button
                    type="button"
                    disabled={starred.length === 0}
                    onClick={() => setCombined((c) => !c)}
                    className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 border-2 border-rc-ink text-xs font-bold uppercase hover:bg-rc-ink hover:text-rc-paper disabled:border-dashed disabled:opacity-45"
                  >
                    <Star className="size-3.5 fill-current" />
                    {starred.length === 0
                      ? 'Star a line to print long favourites receipt'
                      : combined
                        ? 'Roll up favourites slip'
                        : `Combine ${starred.length} starred item${starred.length > 1 ? 's' : ''}`}
                  </button>
                </div>

                {combined && starred.length > 0 && (
                  <div className="mt-4 border-t-2 border-dashed border-rc-ink px-5 pt-4">
                    <p className="font-rc-tall text-6xl uppercase">KEEP THESE ONES</p>
                    {starred.map((m) => (
                      <div key={m.id} className="mt-3 border-b border-dotted border-rc-faint pb-2">
                        <p className="text-xs font-bold uppercase">
                          {getSenderLabel(m, 'NO NAME (GHOST)', true)}
                        </p>
                        <p className="mt-1 text-sm">“{m.body}”</p>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            <div className="px-5 pb-6 pt-5">
              <Barcode />
            </div>
          </div>
          <ZigzagTear />
        </div>
      </main>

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
        onLogout={props.onLogout}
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

export function ReceiptShare(props: ShareScreenProps) {
  return (
    <div className="relative min-h-dvh font-rc text-rc-ink">
      <CounterBackdrop phase={props.phase} />
      <div className="relative z-10">
        <ShareStudioPanel {...props} />
      </div>
    </div>
  )
}
