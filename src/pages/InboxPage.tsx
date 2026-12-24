import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  useCreatePlaylistMutation,
  useInboxMutations,
  useInboxQuery,
  useUpdateSpaceMutation,
} from '../api/queries'
import { ShareSheetDrawer } from '../components/ShareSheetDrawer'
import type { ShareIntent } from '../components/ShareSheetDrawer'
import { notify } from '../components/ToastHost'
import { publicLinkUrl, WORLD_META_MAP } from '../data/catalog'
import { WorldStage } from '../stage/WorldStage'
import { useLocalTroveStore } from '../store/localStore'
import type { PlaylistDraft, WorldId } from '../types/trove'
import { useSoundPlayer } from '../utils/sound'
import { runViewTransition } from '../utils/viewTransition'

export default function InboxPage() {
  const navigate = useNavigate()
  const activeHandle = useLocalTroveStore((s) => s.activeHandle)
  const ownerKey = useLocalTroveStore((s) =>
    activeHandle ? (s.guestKeys[activeHandle] ?? null) : null
  )
  const setPlaygroundWorld = useLocalTroveStore((s) => s.setPlaygroundWorld)

  const [openId, setOpenId] = useState<string | null>(null)
  const [optimisticTheme, setOptimisticTheme] = useState<WorldId | null>(null)
  const [copiedKind, setCopiedKind] = useState<'message' | 'mixtape' | null>(null)
  const [shareIntent, setShareIntent] = useState<ShareIntent | null>(null)
  const [undoBanner, setUndoBanner] = useState<{ label: string; onUndo: () => void } | null>(null)
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const soundEnabled = useLocalTroveStore((s) => s.soundEnabled)
  const playCue = useSoundPlayer(soundEnabled)

  const inboxQuery = useInboxQuery(activeHandle, ownerKey)
  const updateSpace = useUpdateSpaceMutation(activeHandle ?? '', ownerKey ?? '')
  const actions = useInboxMutations(activeHandle ?? '', ownerKey ?? '')
  const createPlaylist = useCreatePlaylistMutation(activeHandle ?? '')

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (inboxQuery.data?.space) {
      document.title = `${inboxQuery.data.space.displayName}’s Inbox — Trove`
    }
  }, [inboxQuery.data?.space])

  if (!activeHandle || !ownerKey) {
    return <Navigate to="/claim" replace />
  }

  if (inboxQuery.isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center font-mono-tab text-xs uppercase tracking-widest opacity-70">
        Opening {activeHandle}’s Trove…
      </div>
    )
  }

  if (inboxQuery.isError || !inboxQuery.data) {
    return <Navigate to="/claim" replace />
  }

  const { space, messages, archived, playlists } = inboxQuery.data
  const activeTheme = optimisticTheme ?? space.theme
  const messageUrl = publicLinkUrl(space.handle, 'message')
  const mixtapeUrl = publicLinkUrl(space.handle, 'mixtape')
  const recoveryUrl = `${window.location.origin}/recover?handle=${space.handle}&key=${ownerKey}`

  const handleWorldSwitch = (nextWorld: WorldId) => {
    if (nextWorld === activeTheme) return
    setOptimisticTheme(nextWorld)
    setPlaygroundWorld(nextWorld)
    updateSpace.mutate(
      { theme: nextWorld },
      {
        onSuccess: () => {
          setOptimisticTheme(null)
          notify(`Switched link theme to ${WORLD_META_MAP[nextWorld].name}`)
        },
        onError: () => setOptimisticTheme(null),
      }
    )
  }

  const copyLink = async (kind: 'message' | 'mixtape') => {
    const url = kind === 'mixtape' ? mixtapeUrl : messageUrl
    try {
      await navigator.clipboard.writeText(url)
      setCopiedKind(kind)
      notify(
        kind === 'mixtape'
          ? 'Spotify playlist link copied — ready for your status!'
          : 'Message link copied — ready for your status!'
      )
      setTimeout(() => setCopiedKind(null), 2000)
    } catch {
      notify(url)
    }
  }

  const handleNativeShareLink = async (kind: 'message' | 'mixtape') => {
    const url = kind === 'mixtape' ? mixtapeUrl : messageUrl
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title:
            kind === 'mixtape'
              ? `Drop a Spotify song or playlist for ${space.displayName}`
              : `Leave a 2027 wish or secret clue for ${space.displayName}`,
          text:
            kind === 'mixtape'
              ? `Recommend a Spotify song or playlist for my 2027 Mixtape:`
              : `Leave me a 2027 wish, 2026 memory, or anonymous clue:`,
          url,
        })
        return
      } catch {
        // user cancelled
      }
    }
    void copyLink(kind)
  }

  const triggerUndo = (label: string, onUndo: () => void) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    setUndoBanner({
      label,
      onUndo: () => {
        if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
        setUndoBanner(null)
        onUndo()
      },
    })
    undoTimerRef.current = setTimeout(() => setUndoBanner(null), 5500)
  }

  const handleAddOwnerPlaylist = (draft: PlaylistDraft) => {
    createPlaylist.mutate(draft, {
      onSuccess: () => notify('Pressed onto Side A!'),
      onError: (err) => notify(err instanceof Error ? err.message : 'Could not add playlist'),
    })
  }

  const favourites = messages.filter((m) => m.keptClose).map((m) => m.id)

  return (
    <>
      <WorldStage
        screen="inbox"
        world={activeTheme}
        onWorldChange={handleWorldSwitch}
        messages={messages}
        openId={openId}
        favourites={favourites}
        view={(stage) => ({
          space: { ...space, theme: activeTheme },
          messages,
          archived,
          playlists,
          recoveryUrl,
          messageUrl,
          mixtapeUrl,
          copiedKind,
          onCopyMessageLink: () => {
            stage.play('tap')
            void copyLink('message')
          },
          onCopyMixtapeLink: () => {
            stage.play('tap')
            void copyLink('mixtape')
          },
          onNativeShareLink: (kind) => {
            stage.play('tap')
            void handleNativeShareLink(kind)
          },
          onOpenMessage: (id) => {
            stage.play(id ? 'open' : 'close')
            setOpenId(id)
            if (id) {
              const target = messages.find((m) => m.id === id)
              if (target && !target.opened) {
                actions.patchMessage.mutate({ id, patch: { opened: true } })
              }
            }
          },
          onRevealClue: (id) => {
            stage.play('keep')
            actions.patchMessage.mutate({ id, patch: { clueRevealed: true } })
          },
          onToggleKeepClose: (id) => {
            stage.play('keep')
            const target = messages.find((m) => m.id === id)
            if (target) {
              actions.patchMessage.mutate({ id, patch: { keptClose: !target.keptClose } })
            }
          },
          onTogglePin: (id) => {
            stage.play('tap')
            const target = messages.find((m) => m.id === id)
            if (target) {
              actions.patchMessage.mutate({ id, patch: { pinned: !target.pinned } })
            }
          },
          onReactMessage: (id) => {
            stage.play('keep')
            actions.patchMessage.mutate({ id, patch: { reactDelta: 1 } })
          },
          onArchiveMessage: (id, nextArchived) => {
            stage.play('close')
            actions.patchMessage.mutate({ id, patch: { archived: nextArchived } })
            if (nextArchived) {
              triggerUndo('Note put away.', () => {
                actions.patchMessage.mutate({ id, patch: { archived: false } })
              })
            } else {
              notify('Restored to inbox')
            }
          },
          onDeleteMessage: (id) => {
            stage.play('close')
            actions.deleteMessage.mutate(id, {
              onSuccess: () => notify('Message deleted'),
            })
          },
          onReportMessage: (id, reason) => {
            stage.play('close')
            actions.reportMessage.mutate(
              { id, reason },
              { onSuccess: () => notify('Reported & hidden from your inbox') }
            )
          },
          undoBanner,
          onAddOwnerPlaylist: handleAddOwnerPlaylist,
          addingOwnerPlaylist: createPlaylist.isPending,
          onLikePlaylist: (id) => {
            actions.likePlaylist.mutate(id)
          },
          onDeletePlaylist: (id) => {
            actions.deletePlaylist.mutate(id, {
              onSuccess: () => notify('Playlist removed'),
            })
          },
          onReportPlaylist: (id, reason) => {
            actions.reportPlaylist.mutate(
              { id, reason },
              { onSuccess: () => notify('Playlist reported & removed') }
            )
          },
          onShareMessageCard: (msg) => {
            stage.play('tap')
            setShareIntent({
              view: 'focused',
              mode: 'message',
              messageId: msg.id,
              locked: true,
            })
          },
          onSharePlaylistCard: (pl) => {
            stage.play('tap')
            setShareIntent({
              view: 'focused',
              mode: 'playlist',
              playlistId: pl.id,
              locked: true,
            })
          },
          onShareMessageInvite: () => {
            stage.play('tap')
            setShareIntent({
              view: 'focused',
              mode: 'invite-message',
              locked: true,
            })
          },
          onShareMixtapeInvite: () => {
            stage.play('tap')
            setShareIntent({
              view: 'focused',
              mode: 'invite-mixtape',
              locked: true,
            })
          },
          onShareSummaryCard: () => {
            stage.play('tap')
            setShareIntent({
              view: 'focused',
              mode: 'summary',
              locked: true,
            })
          },
          onOpenShareChooser: () => {
            stage.play('tap')
            setShareIntent({ view: 'chooser' })
          },
          onUpdateSettings: (patch) => {
            updateSpace.mutate(patch, {
              onSuccess: () => notify('Inbox settings updated'),
            })
          },
          onSeedSample: () => {
            actions.seedSample.mutate(undefined, {
              onSuccess: () => notify('Sample wishes & playlists added!'),
            })
          },
          onViewVisitorPage: (kind) =>
            runViewTransition(() =>
              void navigate(kind === 'mixtape' ? `/${space.handle}/mixtape` : `/${space.handle}`)
            ),
          onSwitchLink: () => runViewTransition(() => void navigate('/claim')),
        })}
      />

      <ShareSheetDrawer
        open={Boolean(shareIntent)}
        intent={shareIntent}
        onChangeIntent={setShareIntent}
        onClose={() => {
          playCue(activeTheme, 'close')
          setShareIntent(null)
        }}
        world={activeTheme}
        space={{ ...space, theme: activeTheme }}
        messages={messages}
        playlists={playlists}
        messageUrl={messageUrl}
        mixtapeUrl={mixtapeUrl}
        play={(cue) => playCue(activeTheme, cue)}
      />
    </>
  )
}
