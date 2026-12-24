import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  Disc3,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Link2,
  MessageSquareHeart,
  Share2,
  Sparkles,
  X,
} from 'lucide-react'
import {
  getPlaylistSenderLabel,
  getSenderLabel,
  publicLinkDisplay,
} from '../data/catalog'
import type {
  CueName,
  PlaylistDrop,
  ShareCardMode,
  ShareFormat,
  SpaceOwner,
  TroveMessage,
  WorldId,
} from '../types/trove'
import {
  renderThemedShareCardBlob,
  renderThemedShareCardCanvas,
} from '../utils/shareCardCanvas'
import type { SharePayload } from '../utils/shareCardCanvas'
import { notify } from './ToastHost'

export type ShareIntent =
  | { view: 'chooser' }
  | { view: 'pick-message' }
  | { view: 'pick-playlist' }
  | {
      view: 'focused'
      mode: ShareCardMode
      messageId?: string | null
      playlistId?: string | null
      locked?: boolean
    }

interface FocusedShareContentProps {
  world: WorldId
  space: SpaceOwner
  messages: TroveMessage[]
  playlists: PlaylistDrop[]
  messageUrl: string
  mixtapeUrl: string
  intent: ShareIntent
  onChangeIntent: (next: ShareIntent) => void
  onClose?: () => void
  play: (cue: CueName) => void
  compact?: boolean
}

export function FocusedShareContent({
  world,
  space,
  messages,
  playlists,
  messageUrl,
  mixtapeUrl,
  intent,
  onChangeIntent,
  onClose,
  play,
  compact = false,
}: FocusedShareContentProps) {
  const [format, setFormat] = useState<ShareFormat>('story')
  const [inviteTab, setInviteTab] = useState<'card' | 'link'>('card')
  const [editingText, setEditingText] = useState(false)
  const [includeClue, setIncludeClue] = useState(true)
  const [msgHeadline, setMsgHeadline] = useState('Tell me something honest.')
  const [msgSubline, setMsgSubline] = useState(
    'If you get mind, talk am with full chest — or hide face and drop small clue.'
  )
  const [mixHeadline, setMixHeadline] = useState(`Queue a song for ${space.displayName}`)
  const [mixSubline, setMixSubline] = useState(
    'No dulling — drop a Spotify track, album, or playlist I need on repeat.'
  )
  const [exporting, setExporting] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  const canWebShare = typeof navigator !== 'undefined' && 'share' in navigator

  // 1. Calm 4-choice Chooser (only shown when user opened general "Share" menu without a specific item)
  if (intent.view === 'chooser') {
    return (
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono-tab text-[11px] font-bold uppercase tracking-wider opacity-70">
              Quick Social Share
            </p>
            <h2 className="mt-0.5 font-display text-xl font-bold tracking-tight sm:text-2xl">
              What do you want to share?
            </h2>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close share menu"
              className="cursor-pointer rounded-full p-2 opacity-75 hover:opacity-100"
              style={{ backgroundColor: 'var(--t-surface-alt)' }}
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            disabled={messages.length === 0}
            onClick={() => {
              play('tap')
              if (messages.length === 1) {
                onChangeIntent({
                  view: 'focused',
                  mode: 'message',
                  messageId: messages[0].id,
                })
              } else {
                onChangeIntent({ view: 'pick-message' })
              }
            }}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl p-4 text-left transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-45"
            style={{
              backgroundColor: 'var(--t-surface-alt)',
              border: '1.5px solid var(--t-border-strong)',
            }}
          >
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 font-mono-tab text-[11px] font-bold uppercase opacity-80">
                <MessageSquareHeart className="size-3.5" />
                Single Note ({messages.length})
              </span>
              <p className="font-display text-base font-bold leading-snug">
                Share one message to Status / Story
              </p>
            </div>
            <ChevronRight className="size-4 shrink-0 opacity-70" />
          </button>

          <button
            type="button"
            onClick={() => {
              play('tap')
              setInviteTab('card')
              onChangeIntent({ view: 'focused', mode: 'invite-message' })
            }}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl p-4 text-left transition-transform hover:scale-[1.01]"
            style={{
              backgroundColor: 'var(--t-surface-alt)',
              border: '1.5px solid var(--t-border-strong)',
            }}
          >
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 font-mono-tab text-[11px] font-bold uppercase opacity-80">
                <Link2 className="size-3.5" />
                Wishes & Clues Invite
              </span>
              <p className="font-display text-base font-bold leading-snug">
                Ask friends to send you notes
              </p>
            </div>
            <ChevronRight className="size-4 shrink-0 opacity-70" />
          </button>

          <button
            type="button"
            onClick={() => {
              play('tap')
              setInviteTab('card')
              onChangeIntent({ view: 'focused', mode: 'invite-mixtape' })
            }}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl p-4 text-left transition-transform hover:scale-[1.01]"
            style={{
              backgroundColor: 'var(--t-surface-alt)',
              border: '1.5px solid var(--t-border-strong)',
            }}
          >
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 font-mono-tab text-[11px] font-bold uppercase text-[#1DB954]">
                <Disc3 className="size-3.5" />
                Spotify Mixtape Invite
              </span>
              <p className="font-display text-base font-bold leading-snug">
                Ask friends to drop songs & playlists
              </p>
            </div>
            <ChevronRight className="size-4 shrink-0 opacity-70" />
          </button>

          <button
            type="button"
            onClick={() => {
              play('tap')
              if (playlists.length > 0) {
                if (playlists.length === 1) {
                  onChangeIntent({
                    view: 'focused',
                    mode: 'playlist',
                    playlistId: playlists[0].id,
                  })
                } else {
                  onChangeIntent({ view: 'pick-playlist' })
                }
              } else {
                onChangeIntent({ view: 'focused', mode: 'summary' })
              }
            }}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl p-4 text-left transition-transform hover:scale-[1.01]"
            style={{
              backgroundColor: 'var(--t-surface-alt)',
              border: '1.5px solid var(--t-border-strong)',
            }}
          >
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 font-mono-tab text-[11px] font-bold uppercase opacity-80">
                <Sparkles className="size-3.5" />
                {playlists.length > 0 ? `Single Playlist (${playlists.length})` : 'Vault Summary'}
              </span>
              <p className="font-display text-base font-bold leading-snug">
                {playlists.length > 0
                  ? 'Share one queued Spotify drop'
                  : 'Share your Trove totals'}
              </p>
            </div>
            <ChevronRight className="size-4 shrink-0 opacity-70" />
          </button>
        </div>

        {playlists.length > 0 && (
          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={() => {
                play('tap')
                onChangeIntent({ view: 'focused', mode: 'summary' })
              }}
              className="cursor-pointer text-xs font-bold underline underline-offset-4 opacity-75 hover:opacity-100"
            >
              Or share your Vault Summary count card →
            </button>
          </div>
        )}
      </div>
    )
  }

  // 2. Quick Single-Message Picker (only if user chose "Single Note" from chooser and has 2+ notes)
  if (intent.view === 'pick-message') {
    return (
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onChangeIntent({ view: 'chooser' })}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold"
            style={{ backgroundColor: 'var(--t-surface-alt)' }}
          >
            <ArrowLeft className="size-3.5" />
            Back
          </button>
          <span className="font-display text-base font-bold">Tap a note to share</span>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="cursor-pointer rounded-full p-2"
              style={{ backgroundColor: 'var(--t-surface-alt)' }}
            >
              <X className="size-4" />
            </button>
          ) : (
            <span className="w-8" />
          )}
        </div>

        <div className="max-h-[56dvh] space-y-2 overflow-y-auto pr-1">
          {messages.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                play('tap')
                onChangeIntent({ view: 'focused', mode: 'message', messageId: m.id })
              }}
              className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl p-3.5 text-left transition-colors"
              style={{
                backgroundColor: 'var(--t-surface-alt)',
                border: '1px solid var(--t-border-strong)',
              }}
            >
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-semibold leading-snug">“{m.body}”</p>
                <p className="mt-1 text-xs font-bold opacity-70">
                  — {getSenderLabel(m, 'Anonymous', true)}
                </p>
              </div>
              <ChevronRight className="size-4 shrink-0 opacity-70" />
            </button>
          ))}
        </div>
      </div>
    )
  }

  // 3. Quick Single-Playlist Picker
  if (intent.view === 'pick-playlist') {
    return (
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onChangeIntent({ view: 'chooser' })}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold"
            style={{ backgroundColor: 'var(--t-surface-alt)' }}
          >
            <ArrowLeft className="size-3.5" />
            Back
          </button>
          <span className="font-display text-base font-bold">Tap a playlist to share</span>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="cursor-pointer rounded-full p-2"
              style={{ backgroundColor: 'var(--t-surface-alt)' }}
            >
              <X className="size-4" />
            </button>
          ) : (
            <span className="w-8" />
          )}
        </div>

        <div className="max-h-[56dvh] space-y-2 overflow-y-auto pr-1">
          {playlists.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => {
                play('tap')
                onChangeIntent({ view: 'focused', mode: 'playlist', playlistId: pl.id })
              }}
              className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl p-3.5 text-left"
              style={{
                backgroundColor: 'var(--t-surface-alt)',
                border: '1px solid var(--t-border-strong)',
              }}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{pl.title}</p>
                <p className="mt-0.5 text-xs opacity-70">
                  {pl.vibe} · {getPlaylistSenderLabel(pl)}
                </p>
              </div>
              <ChevronRight className="size-4 shrink-0 opacity-70" />
            </button>
          ))}
        </div>
      </div>
    )
  }

  // 4. Dedicated Single-Purpose Focused Share View (Card Preview FIRST above the fold!)
  const { mode, messageId, playlistId, locked } = intent
  const activeMessage = messages.find((m) => m.id === messageId) ?? messages[0] ?? null
  const activePlaylist = playlists.find((p) => p.id === playlistId) ?? playlists[0] ?? null

  const isInvite = mode === 'invite-message' || mode === 'invite-mixtape'
  const isMixtapeLink = mode === 'invite-mixtape' || mode === 'playlist'
  const targetUrl = isMixtapeLink ? mixtapeUrl : messageUrl
  const targetDisplayLink = publicLinkDisplay(
    space.handle,
    isMixtapeLink ? 'mixtape' : 'message'
  )

  const title =
    mode === 'message'
      ? 'Share this note'
      : mode === 'playlist'
        ? 'Share this Spotify drop'
        : mode === 'invite-mixtape'
          ? 'Share Spotify Mixtape invite'
          : mode === 'summary'
            ? 'Share Vault Summary'
            : 'Share Notes & Clues invite'

  const payload: SharePayload =
    mode === 'message' && activeMessage
      ? { kind: 'message', message: activeMessage, includeClue }
      : mode === 'playlist' && activePlaylist
        ? { kind: 'playlist', playlist: activePlaylist }
        : mode === 'summary'
          ? { kind: 'summary', activity: space.activity, messages }
          : mode === 'invite-mixtape'
            ? { kind: 'invite-mixtape', headline: mixHeadline, subline: mixSubline }
            : { kind: 'invite-message', headline: msgHeadline, subline: msgSubline }

  const socialCaption =
    mode === 'message' && activeMessage
      ? `Somebody dropped this in my Trove. Hide face, leave small clue, or talk am with full chest: ${messageUrl}`
      : mode === 'playlist' && activePlaylist
        ? `Spinning "${activePlaylist.title}" on my Mixtape. Drop a jam or playlist for me: ${mixtapeUrl}`
        : mode === 'invite-mixtape'
          ? `${mixHeadline} Drop a Spotify song or playlist here: ${mixtapeUrl}`
          : `${msgHeadline} Hide face or talk am with full chest here: ${messageUrl}`

  const handleExportOrShare = async (preferNativeShare: boolean) => {
    if (exporting) return
    setExporting(true)
    play('keep')
    try {
      const blob = await renderThemedShareCardBlob({
        world,
        format,
        space,
        payload,
      })
      const filename = `trove-${space.handle}-${world}-${mode}-${format}.png`
      const file = new File([blob], filename, { type: 'image/png' })

      if (
        preferNativeShare &&
        typeof navigator !== 'undefined' &&
        navigator.canShare?.({ files: [file] })
      ) {
        await navigator.share({
          title: `${space.displayName}’s Trove`,
          text: socialCaption,
          files: [file],
        })
        notify('Shared to socials!')
        return
      }

      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 3000)
      notify(`Saved ${format === 'story' ? '1080×1920 Story' : '1080×1080 Square'} PNG`)
    } catch {
      // ignore user share cancellation or show gentle notice on failure
    } finally {
      setExporting(false)
    }
  }

  const handleCopyUrlOrCaption = async (onlyUrl = false) => {
    const text = onlyUrl ? targetUrl : socialCaption
    try {
      await navigator.clipboard.writeText(text)
      setCopiedLink(true)
      notify(onlyUrl ? 'Link copied — ready to paste!' : 'Link + caption copied!')
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      notify(targetUrl)
    }
  }

  return (
    <div className="space-y-4">
      {/* Focused Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {!locked && (
            <button
              type="button"
              onClick={() => {
                play('tap')
                onChangeIntent({ view: 'chooser' })
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold"
              style={{ backgroundColor: 'var(--t-surface-alt)' }}
            >
              <ArrowLeft className="size-3.5" />
              Options
            </button>
          )}
          <h2 className="font-display text-lg font-bold tracking-tight sm:text-xl">{title}</h2>
        </div>

        <div className="flex items-center gap-1.5">
          {locked && (
            <button
              type="button"
              onClick={() => {
                play('tap')
                onChangeIntent({ view: 'chooser' })
              }}
              className="cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold opacity-75 hover:opacity-100"
              style={{ backgroundColor: 'var(--t-surface-alt)' }}
            >
              More
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close share sheet"
              className="cursor-pointer rounded-full p-2 opacity-80 hover:opacity-100"
              style={{ backgroundColor: 'var(--t-surface-alt)' }}
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>

      {/* For Invite Modes only: Simple 2-way switch between Image Card vs Paste Link Preview */}
      {isInvite && (
        <div
          className="grid grid-cols-2 gap-1 rounded-xl p-1"
          style={{ backgroundColor: 'var(--t-surface-alt)' }}
        >
          <button
            type="button"
            onClick={() => setInviteTab('card')}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors"
            style={{
              backgroundColor: inviteTab === 'card' ? 'var(--t-accent)' : 'transparent',
              color: inviteTab === 'card' ? 'var(--t-accent-ink)' : 'var(--t-ink-muted)',
            }}
          >
            <ImageIcon className="size-3.5" />
            Story / Post Image
          </button>
          <button
            type="button"
            onClick={() => setInviteTab('link')}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors"
            style={{
              backgroundColor: inviteTab === 'link' ? 'var(--t-accent)' : 'transparent',
              color: inviteTab === 'link' ? 'var(--t-accent-ink)' : 'var(--t-ink-muted)',
            }}
          >
            <Link2 className="size-3.5" />
            Paste Link Only
          </button>
        </div>
      )}

      {isInvite && inviteTab === 'link' ? (
        /* Dedicated Single-Link Social Preview + 1-Tap Copy / WhatsApp / X */
        <div className="space-y-3.5">
          <div
            className="overflow-hidden rounded-2xl p-3"
            style={{
              backgroundColor: 'var(--t-surface-alt)',
              border: '1px solid var(--t-border-strong)',
            }}
          >
            <p className="mb-2 font-mono-tab text-[10px] font-bold uppercase tracking-wider opacity-75">
              How this link looks when pasted on WhatsApp Status or X
            </p>
            <div className="overflow-hidden rounded-xl border border-black/15 bg-black/10">
              <img
                src={
                  isMixtapeLink
                    ? `/og/${space.handle}/mixtape.png?v=2&theme=${world}&p=${space.activity.playlists}`
                    : `/og/${space.handle}.png?v=2&kind=message&theme=${world}&n=${space.activity.total}`
                }
                alt={`Preview of ${targetDisplayLink}`}
                className="aspect-[1200/630] w-full object-cover"
              />
            </div>
            <p className="mt-2 truncate font-mono-tab text-xs font-bold">{targetDisplayLink}</p>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyUrlOrCaption(true)}
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-bold shadow-md transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: isMixtapeLink ? '#1DB954' : 'var(--t-accent)',
              color: isMixtapeLink ? '#051B0C' : 'var(--t-accent-ink)',
            }}
          >
            {copiedLink ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copiedLink
              ? 'Link copied!'
              : isMixtapeLink
                ? 'Copy Spotify Mixtape link'
                : 'Copy Wishes & Messages link'}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(socialCaption)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-3 text-xs font-bold text-[#071F11]"
            >
              <ExternalLink className="size-3.5" />
              Share to WhatsApp
            </a>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(socialCaption)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-neutral-900 px-3 text-xs font-bold text-white"
            >
              <ExternalLink className="size-3.5" />
              Post to X
            </a>
          </div>
        </div>
      ) : (
        /* Dedicated Card Preview FIRST (always visible above the fold on mobile!) + 1-Tap Export */
        <div
          className={
            compact
              ? 'space-y-3.5'
              : 'grid grid-cols-1 items-center gap-6 md:grid-cols-12'
          }
        >
          {/* Exact Pixel-Accurate Live Canvas Card Preview FIRST on mobile */}
          <div
            className={`flex flex-col items-center justify-center ${
              compact ? '' : 'md:col-span-6'
            }`}
          >
            <LiveShareCanvasPreview
              world={world}
              format={format}
              space={space}
              payload={payload}
              compact={compact}
            />
          </div>

          {/* Concise Controls & 1-Tap Social Buttons */}
          <div className={`space-y-3 ${compact ? '' : 'md:col-span-6'}`}>
            {/* Format + Contextual Option Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className="inline-flex flex-1 rounded-xl p-1"
                style={{ backgroundColor: 'var(--t-surface-alt)' }}
                role="group"
                aria-label="Card size"
              >
                {(
                  [
                    ['story', 'Story · 9:16'],
                    ['square', 'Square · 1:1'],
                  ] as [ShareFormat, string][]
                ).map(([id, label]) => {
                  const active = format === id
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        play('tap')
                        setFormat(id)
                      }}
                      className="flex-1 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--t-accent)' : 'transparent',
                        color: active ? 'var(--t-accent-ink)' : 'var(--t-ink-muted)',
                      }}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>

              {mode === 'message' && activeMessage?.senderMode === 'clue' && (
                <button
                  type="button"
                  onClick={() => setIncludeClue((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold"
                  style={{
                    backgroundColor: 'var(--t-surface-alt)',
                    border: '1px solid var(--t-border-strong)',
                  }}
                >
                  {includeClue ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                  {includeClue ? 'Clue shown' : 'Clue hidden'}
                </button>
              )}

              {isInvite && (
                <button
                  type="button"
                  onClick={() => setEditingText((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold"
                  style={{
                    backgroundColor: 'var(--t-surface-alt)',
                    border: '1px solid var(--t-border-strong)',
                  }}
                >
                  <Edit3 className="size-3.5" />
                  {editingText ? 'Done' : 'Edit text'}
                </button>
              )}
            </div>

            {isInvite && editingText && (
              <div className="space-y-2">
                <input
                  type="text"
                  maxLength={72}
                  value={mode === 'invite-mixtape' ? mixHeadline : msgHeadline}
                  onChange={(e) =>
                    mode === 'invite-mixtape'
                      ? setMixHeadline(e.target.value)
                      : setMsgHeadline(e.target.value)
                  }
                  placeholder="Card headline"
                  className="w-full rounded-xl px-3 py-2 text-xs font-semibold outline-none"
                  style={{
                    backgroundColor: 'var(--t-surface-alt)',
                    border: '1px solid var(--t-border-strong)',
                  }}
                />
                <input
                  type="text"
                  maxLength={110}
                  value={mode === 'invite-mixtape' ? mixSubline : msgSubline}
                  onChange={(e) =>
                    mode === 'invite-mixtape'
                      ? setMixSubline(e.target.value)
                      : setMsgSubline(e.target.value)
                  }
                  placeholder="Card subtitle"
                  className="w-full rounded-xl px-3 py-2 text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--t-surface-alt)',
                    border: '1px solid var(--t-border-strong)',
                  }}
                />
              </div>
            )}

            {/* Primary Share / Download CTA */}
            <div className="flex gap-2">
              {canWebShare ? (
                <>
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => void handleExportOrShare(true)}
                    className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold shadow-md transition-transform active:scale-[0.98]"
                    style={{
                      backgroundColor: 'var(--t-accent)',
                      color: 'var(--t-accent-ink)',
                    }}
                  >
                    <Share2 className="size-4" />
                    {exporting ? 'Preparing…' : 'Share to Status / Socials'}
                  </button>
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => void handleExportOrShare(false)}
                    aria-label="Download PNG image"
                    className="inline-flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--t-surface-alt)',
                      border: '1px solid var(--t-border-strong)',
                    }}
                  >
                    <Download className="size-4" />
                    Save
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleExportOrShare(false)}
                  className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold shadow-md transition-transform active:scale-[0.98]"
                  style={{
                    backgroundColor: 'var(--t-accent)',
                    color: 'var(--t-accent-ink)',
                  }}
                >
                  <Download className="size-4" />
                  {exporting
                    ? 'Rendering PNG…'
                    : `Download ${format === 'story' ? 'Story' : 'Square'} PNG`}
                </button>
              )}
            </div>

            {/* Secondary Quick Text / Social Pills */}
            <div className="grid grid-cols-3 gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(socialCaption)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-[#25D366] px-2 text-xs font-bold text-[#071F11]"
              >
                WhatsApp
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(socialCaption)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-white/15 bg-neutral-900 px-2 text-xs font-bold text-white"
              >
                Post to X
              </a>
              <button
                type="button"
                onClick={() => void handleCopyUrlOrCaption(false)}
                className="inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl px-2 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--t-surface-alt)',
                  border: '1px solid var(--t-border-strong)',
                }}
              >
                {copiedLink ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copiedLink ? 'Copied' : 'Copy link'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function LiveShareCanvasPreview({
  world,
  format,
  space,
  payload,
  compact,
}: {
  world: WorldId
  format: ShareFormat
  space: SpaceOwner
  payload: SharePayload
  compact: boolean
}) {
  const hostRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let cancelled = false
    void renderThemedShareCardCanvas({ world, format, space, payload }).then((rendered) => {
      if (cancelled || !hostRef.current) return
      const target = hostRef.current
      target.width = rendered.width
      target.height = rendered.height
      const ctx = target.getContext('2d')
      if (!ctx) return
      ctx.clearRect(0, 0, target.width, target.height)
      ctx.drawImage(rendered, 0, 0)
    })
    return () => {
      cancelled = true
    }
  }, [world, format, space, payload])

  return (
    <div
      className="overflow-hidden rounded-2xl shadow-[0_24px_56px_-16px_rgba(0,0,0,0.5)] transition-all duration-200"
      style={{
        width: '100%',
        maxWidth:
          format === 'story'
            ? compact
              ? '216px'
              : '290px'
            : compact
              ? '268px'
              : '350px',
        aspectRatio: format === 'story' ? '9 / 16' : '1 / 1',
        border: '1.5px solid var(--t-border-strong)',
      }}
    >
      <canvas ref={hostRef} className="block size-full object-cover" />
    </div>
  )
}

/**
 * Mobile-first bottom-sheet drawer (and centered desktop modal) so owners can share
 * a single message, playlist, or invite card in one tap without leaving their Inbox.
 */
export function ShareSheetDrawer({
  open,
  intent,
  onChangeIntent,
  onClose,
  world,
  space,
  messages,
  playlists,
  messageUrl,
  mixtapeUrl,
  play,
}: {
  open: boolean
  intent: ShareIntent | null
  onChangeIntent: (next: ShareIntent) => void
  onClose: () => void
  world: WorldId
  space: SpaceOwner
  messages: TroveMessage[]
  playlists: PlaylistDrop[]
  messageUrl: string
  mixtapeUrl: string
  play: (cue: CueName) => void
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const effectiveIntent: ShareIntent = useMemo(
    () => intent ?? { view: 'chooser' },
    [intent]
  )

  if (!open || !intent) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share to socials"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 shadow-2xl sm:rounded-3xl sm:p-6"
        style={{
          backgroundColor: 'var(--t-surface)',
          color: 'var(--t-ink)',
          border: '1.5px solid var(--t-border-strong)',
        }}
      >
        {/* Mobile grabber bar */}
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1.5 w-11 rounded-full opacity-25 sm:hidden"
          style={{ backgroundColor: 'var(--t-ink)' }}
        />

        <FocusedShareContent
          world={world}
          space={space}
          messages={messages}
          playlists={playlists}
          messageUrl={messageUrl}
          mixtapeUrl={mixtapeUrl}
          intent={effectiveIntent}
          onChangeIntent={onChangeIntent}
          onClose={onClose}
          play={play}
          compact
        />
      </div>
    </div>
  )
}
