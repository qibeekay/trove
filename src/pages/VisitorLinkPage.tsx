import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  useCreateMessageMutation,
  useCreatePlaylistMutation,
  useSpacePublicQuery,
  useSpotifyResolveQuery,
} from '../api/queries'
import { notify } from '../components/ToastHost'
import {
  DEFAULT_MESSAGE_DRAFT,
  DEFAULT_PLAYLIST_DRAFT,
  sanitizeHandle,
  WORLD_META_MAP,
} from '../data/catalog'
import { WorldStage } from '../stage/WorldStage'
import { useLocalTroveStore } from '../store/localStore'
import type { PlaylistDrop, WorldId } from '../types/trove'
import { runViewTransition } from '../utils/viewTransition'
import NotFoundPage from './NotFoundPage'

export default function VisitorLinkPage({ mode = 'message' }: { mode?: 'message' | 'mixtape' }) {
  const { handle: rawHandle = '' } = useParams<{ handle: string }>()
  const handle = sanitizeHandle(rawHandle)
  const navigate = useNavigate()
  const location = useLocation()

  const activeHandle = useLocalTroveStore((s) => s.activeHandle)
  const guestKeys = useLocalTroveStore((s) => s.guestKeys)
  const draft = useLocalTroveStore((s) => s.messageDrafts[handle] ?? DEFAULT_MESSAGE_DRAFT)
  const updateDraft = useLocalTroveStore((s) => s.updateMessageDraft)
  const clearDraft = useLocalTroveStore((s) => s.clearMessageDraft)

  const playlistDraft = useLocalTroveStore(
    (s) => s.playlistDrafts[handle] ?? DEFAULT_PLAYLIST_DRAFT
  )
  const updatePlaylistDraft = useLocalTroveStore((s) => s.updatePlaylistDraft)
  const clearPlaylistDraft = useLocalTroveStore((s) => s.clearPlaylistDraft)

  const spaceQuery = useSpacePublicQuery(handle)
  const spotifyQuery = useSpotifyResolveQuery(playlistDraft.spotifyUrl)
  const createMessage = useCreateMessageMutation(handle)
  const createPlaylist = useCreatePlaylistMutation(handle)

  const [visitorWorldOverride, setVisitorWorldOverride] = useState<WorldId | null>(null)
  const [messageError, setMessageError] = useState<string | null>(null)
  const [playlistError, setPlaylistError] = useState<string | null>(null)
  const [playlistSuccess, setPlaylistSuccess] = useState<PlaylistDrop | null>(null)

  useEffect(() => {
    if (spaceQuery.data) {
      document.title =
        mode === 'mixtape'
          ? `Drop a Spotify song or playlist for ${spaceQuery.data.displayName} — Trove`
          : `Drop an honest note or clue for ${spaceQuery.data.displayName} — Trove`
    }
  }, [spaceQuery.data, mode])

  useEffect(() => {
    if (location.hash === '#recommend-spotify') {
      setTimeout(() => {
        document.getElementById('recommend-spotify')?.scrollIntoView({ behavior: 'smooth' })
      }, 150)
    }
  }, [location.hash, spaceQuery.data])

  if (spaceQuery.isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center font-mono-tab text-xs uppercase tracking-widest opacity-70">
        Finding trove/{handle}…
      </div>
    )
  }

  if (spaceQuery.isError || !spaceQuery.data) {
    return <NotFoundPage unclaimedHandle={handle} />
  }

  const space = spaceQuery.data
  const displayWorld = visitorWorldOverride ?? space.theme
  const isOwner = Boolean(activeHandle === handle && guestKeys[handle])

  const handleSubmitMessage = () => {
    const effectiveDraft = space.signedOnly
      ? { ...draft, senderMode: 'signed' as const }
      : draft
    if (effectiveDraft.body.trim().length < 2) {
      setMessageError('Write at least a couple words before sending.')
      return
    }
    if (effectiveDraft.senderMode === 'signed' && !effectiveDraft.senderName.trim()) {
      setMessageError('Put your name with full chest, or switch to Hide face.')
      return
    }
    if (effectiveDraft.senderMode === 'clue' && !effectiveDraft.clueText.trim()) {
      setMessageError('Drop small clue, nickname, or emoji first.')
      return
    }

    setMessageError(null)
    createMessage.mutate(effectiveDraft, {
      onSuccess: (created) => {
        clearDraft(handle)
        notify(WORLD_META_MAP[displayWorld].celebration)
        runViewTransition(() => {
          void navigate(`/${handle}/sent`, { state: { message: created, world: displayWorld } })
        })
      },
      onError: (err) => {
        setMessageError(err instanceof Error ? err.message : 'Could not send message')
      },
    })
  }

  const handleSubmitPlaylist = () => {
    if (!playlistDraft.spotifyUrl.trim()) {
      setPlaylistError('Paste a Spotify playlist, album, or track URL first.')
      return
    }
    setPlaylistError(null)
    const payload = {
      ...playlistDraft,
      title: playlistDraft.title.trim() || spotifyQuery.data?.title || '',
      thumbnailUrl: spotifyQuery.data?.thumbnailUrl || '',
      senderMode: space.signedOnly ? ('signed' as const) : playlistDraft.senderMode,
    }
    createPlaylist.mutate(payload, {
      onSuccess: (created) => {
        clearPlaylistDraft(handle)
        setPlaylistSuccess(created)
        notify(`Playlist sent to ${space.displayName}!`)
      },
      onError: (err) => {
        setPlaylistError(err instanceof Error ? err.message : 'Could not send playlist')
      },
    })
  }

  return (
    <WorldStage
      screen="link"
      world={displayWorld}
      onWorldChange={setVisitorWorldOverride}
      view={() => ({
        space,
        linkMode: mode,
        isOwner,
        onOpenOwnerInbox: () => runViewTransition(() => void navigate('/inbox')),
        onClaimOwn: () => runViewTransition(() => void navigate('/claim')),
        draft: space.signedOnly ? { ...draft, senderMode: 'signed' as const } : draft,
        onUpdateDraft: (patch) => {
          setMessageError(null)
          updateDraft(handle, patch)
        },
        sendingMessage: createMessage.isPending,
        messageError,
        onSubmitMessage: handleSubmitMessage,
        playlistDraft: space.signedOnly
          ? { ...playlistDraft, senderMode: 'signed' as const }
          : playlistDraft,
        onUpdatePlaylistDraft: (patch) => {
          setPlaylistError(null)
          updatePlaylistDraft(handle, patch)
        },
        resolvedSpotify: spotifyQuery.data ?? null,
        resolvingSpotify: spotifyQuery.isFetching,
        sendingPlaylist: createPlaylist.isPending,
        playlistError,
        playlistSuccess,
        onResetPlaylistSuccess: () => setPlaylistSuccess(null),
        onSubmitPlaylist: handleSubmitPlaylist,
      })}
    />
  )
}
