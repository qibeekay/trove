import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Sparkles, X } from 'lucide-react'
import {
  useCreatePlaylistMutation,
  useDemoAccessMutation,
  useInboxMutations,
  useInboxQuery,
  useUpdateSpaceMutation,
} from '../api/queries'
import { ShareSheetDrawer } from '../components/ShareSheetDrawer'
import type { ShareIntent } from '../components/ShareSheetDrawer'
import { notify } from '../components/ToastHost'
import { publicLinkUrl, sanitizeHandle, WORLD_META_MAP } from '../data/catalog'
import { WorldStage } from '../stage/WorldStage'
import { isDemoHandleName, useLocalTroveStore } from '../store/localStore'
import type { PlaylistDraft, WorldId } from '../types/trove'
import { useSoundPlayer } from '../utils/sound'
import { runViewTransition } from '../utils/viewTransition'

export default function InboxPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const demoParam = sanitizeHandle(params.get('demo') ?? '')

  const activeHandle = useLocalTroveStore((s) => s.activeHandle)
  const storedOwnerKey = useLocalTroveStore((s) =>
    activeHandle && !isDemoHandleName(activeHandle) ? (s.guestKeys[activeHandle] ?? null) : null
  )
  const demoSession = useLocalTroveStore((s) => s.demoSession)
  const startDemoSession = useLocalTroveStore((s) => s.startDemoSession)
  const clearDemoSession = useLocalTroveStore((s) => s.clearDemoSession)
  const removeGuestKey = useLocalTroveStore((s) => s.removeGuestKey)
  const setPlaygroundWorld = useLocalTroveStore((s) => s.setPlaygroundWorld)

  // Determine whether we are viewing an ephemeral demo or the owner's real account
  const isDemoView = Boolean(demoParam && isDemoHandleName(demoParam))
  const currentHandle = isDemoView
    ? demoParam
    : activeHandle && !isDemoHandleName(activeHandle)
      ? activeHandle
      : null
  const currentKey = isDemoView
    ? demoSession?.handle === demoParam
      ? demoSession.ownerKey
      : null
    : storedOwnerKey

  const demoAccess = useDemoAccessMutation()

  // If someone visits /inbox?demo=mara directly on refresh, fetch the ephemeral demo token in memory
  useEffect(() => {
    if (isDemoView && !currentKey && !demoAccess.isPending) {
      demoAccess.mutate(demoParam, {
        onSuccess: (res) => {
          startDemoSession(res.space.handle, res.ownerKey)
        },
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDemoView, demoParam, currentKey])

  const [openId, setOpenId] = useState<string | null>(null)
  const [optimisticTheme, setOptimisticTheme] = useState<WorldId | null>(null)
  const [copiedKind, setCopiedKind] = useState<'message' | 'mixtape' | null>(null)
  const [shareIntent, setShareIntent] = useState<ShareIntent | null>(null)
  const [undoBanner, setUndoBanner] = useState<{ label: string; onUndo: () => void } | null>(null)
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const soundEnabled = useLocalTroveStore((s) => s.soundEnabled)
  const playCue = useSoundPlayer(soundEnabled)

  const inboxQuery = useInboxQuery(currentHandle, currentKey)
  const updateSpace = useUpdateSpaceMutation(currentHandle ?? '', currentKey ?? '')
  const actions = useInboxMutations(currentHandle ?? '', currentKey ?? '')
  const createPlaylist = useCreatePlaylistMutation(currentHandle ?? '')

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (inboxQuery.data?.space) {
      document.title = isDemoView
        ? `${inboxQuery.data.space.displayName} (Demo Preview) — Trove`
        : `${inboxQuery.data.space.displayName}’s Inbox — Trove`
    }
  }, [inboxQuery.data?.space, isDemoView])

  if (!isDemoView && (!currentHandle || !currentKey)) {
    return <Navigate to="/claim" replace />
  }

  if (inboxQuery.isLoading || (isDemoView && !currentKey)) {
    return (
      <div className="flex min-h-dvh items-center justify-center font-mono-tab text-xs uppercase tracking-widest opacity-70">
        Opening {currentHandle}’s Trove…
      </div>
    )
  }

  if (inboxQuery.isError || !inboxQuery.data) {
    return <Navigate to="/claim" replace />
  }

  const { space, messages, archived, playlists } = inboxQuery.data
  const showDemoBanner = isDemoView || Boolean(space.isDemo)
  const activeTheme = optimisticTheme ?? space.theme
  const messageUrl = publicLinkUrl(space.handle, 'message')
  const mixtapeUrl = publicLinkUrl(space.handle, 'mixtape')
  const recoveryUrl = `${window.location.origin}/recover?handle=${space.handle}&key=${currentKey}`

  const handleWorldSwitch = (nextWorld: WorldId) => {
    if (nextWorld === activeTheme) return
    setOptimisticTheme(nextWorld)
    setPlaygroundWorld(nextWorld)
    if (showDemoBanner) {
      // In demo preview mode, morph locally without mutating shared demo theme permanently
      return
    }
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
          ? 'Spotify mixtape link copied — drop am for your status!'
          : 'Message link copied — drop am for your status!'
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
              ? `Drop a Spotify jam or playlist for ${space.displayName}`
              : `Drop an honest note or clue for ${space.displayName}`,
          text:
            kind === 'mixtape'
              ? `Drop a Spotify song or playlist on my Mixtape:`
              : `Tell me something honest — hide face, drop a clue, or talk am with full chest:`,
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

  const exitDemoAndClaim = () => {
    clearDemoSession()
    runViewTransition(() => void navigate('/claim'))
  }

  const exitDemoToHome = () => {
    clearDemoSession()
    runViewTransition(() => void navigate('/'))
  }

  const handleLogout = () => {
    if (showDemoBanner) {
      exitDemoToHome()
      return
    }
    removeGuestKey(space.handle)
    notify(`Logged out of trove/${space.handle} on this device`)
    runViewTransition(() => void navigate('/'))
  }

  const favourites = messages.filter((m) => m.keptClose).map((m) => m.id)

  return (
    <>
      {showDemoBanner && (
        <div className="sticky top-0 z-[60] border-b border-amber-300/30 bg-[#14110A] px-4 py-2.5 text-[#FBEED6] shadow-lg">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5">
            <p className="flex items-center gap-2 text-xs font-medium sm:text-sm">
              <Sparkles className="size-4 shrink-0 text-amber-400" />
              <span>
                <strong>Demo Preview ({space.displayName}):</strong> This isn’t saved as your
                account — feel free to tap around!
              </span>
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={exitDemoAndClaim}
                className="cursor-pointer rounded-full bg-[#FFA800] px-4 py-1.5 text-xs font-bold text-[#14110A] transition-transform hover:scale-[1.02]"
              >
                Claim your own link →
              </button>
              <button
                type="button"
                onClick={exitDemoToHome}
                aria-label="Exit demo"
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/25 px-3 py-1.5 text-xs font-semibold text-white/85 hover:bg-white/10"
              >
                <X className="size-3.5" />
                Exit demo
              </button>
            </div>
          </div>
        </div>
      )}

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
              onSuccess: () =>
                notify(
                  patch.password
                    ? 'Password saved — you fit log in anywhere now!'
                    : 'Inbox settings updated'
                ),
            })
          },
          onLogout: handleLogout,
          onSeedSample: () => {
            actions.seedSample.mutate(undefined, {
              onSuccess: () => notify('Sample notes & playlists added!'),
            })
          },
          onViewVisitorPage: (kind) =>
            runViewTransition(() =>
              void navigate(kind === 'mixtape' ? `/${space.handle}/mixtape` : `/${space.handle}`)
            ),
          onSwitchLink: showDemoBanner
            ? exitDemoAndClaim
            : () => runViewTransition(() => void navigate('/claim')),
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
