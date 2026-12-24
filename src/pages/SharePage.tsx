import { useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useInboxQuery, useUpdateSpaceMutation } from '../api/queries'
import { notify } from '../components/ToastHost'
import { publicLinkUrl } from '../data/catalog'
import { WorldStage } from '../stage/WorldStage'
import { useLocalTroveStore } from '../store/localStore'
import type { ShareCardMode, WorldId } from '../types/trove'
import { runViewTransition } from '../utils/viewTransition'

export default function SharePage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const activeHandle = useLocalTroveStore((s) => s.activeHandle)
  const ownerKey = useLocalTroveStore((s) =>
    activeHandle ? (s.guestKeys[activeHandle] ?? null) : null
  )
  const setPlaygroundWorld = useLocalTroveStore((s) => s.setPlaygroundWorld)
  const [optimisticTheme, setOptimisticTheme] = useState<WorldId | null>(null)
  const [copiedKind, setCopiedKind] = useState<'message' | 'mixtape' | null>(null)

  const inboxQuery = useInboxQuery(activeHandle, ownerKey)
  const updateSpace = useUpdateSpaceMutation(activeHandle ?? '', ownerKey ?? '')

  if (!activeHandle || !ownerKey) {
    return <Navigate to="/claim" replace />
  }

  if (inboxQuery.isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center font-mono-tab text-xs uppercase tracking-widest opacity-70">
        Loading Share Studio…
      </div>
    )
  }

  if (!inboxQuery.data) {
    return <Navigate to="/inbox" replace />
  }

  const { space, messages, playlists } = inboxQuery.data
  const activeTheme = optimisticTheme ?? space.theme
  const messageUrl = publicLinkUrl(space.handle, 'message')
  const mixtapeUrl = publicLinkUrl(space.handle, 'mixtape')

  const rawMode = params.get('mode')
  const initialMode: ShareCardMode =
    rawMode === 'message' ||
    rawMode === 'playlist' ||
    rawMode === 'summary' ||
    rawMode === 'invite-message' ||
    rawMode === 'invite-mixtape'
      ? rawMode
      : messages.length > 0
        ? 'message'
        : 'invite-message'

  const copyLink = async (kind: 'message' | 'mixtape') => {
    const url = kind === 'mixtape' ? mixtapeUrl : messageUrl
    try {
      await navigator.clipboard.writeText(url)
      setCopiedKind(kind)
      notify(kind === 'mixtape' ? 'Playlist link copied!' : 'Message link copied!')
      setTimeout(() => setCopiedKind(null), 2000)
    } catch {
      notify(url)
    }
  }

  const handleSwitchWorld = (next: WorldId) => {
    if (next === activeTheme) return
    setOptimisticTheme(next)
    setPlaygroundWorld(next)
    updateSpace.mutate(
      { theme: next },
      {
        onSuccess: () => setOptimisticTheme(null),
        onError: () => setOptimisticTheme(null),
      }
    )
  }

  return (
    <WorldStage
      screen="share"
      world={activeTheme}
      onWorldChange={handleSwitchWorld}
      messages={messages}
      view={() => ({
        space: { ...space, theme: activeTheme },
        messages,
        playlists,
        messageUrl,
        mixtapeUrl,
        initialMode,
        hasExplicitMode: Boolean(rawMode),
        initialMessageId: params.get('msg'),
        initialPlaylistId: params.get('pl'),
        onBackToInbox: () => runViewTransition(() => void navigate('/inbox')),
        onCopyMessageLink: () => void copyLink('message'),
        onCopyMixtapeLink: () => void copyLink('mixtape'),
        copiedKind,
      })}
    />
  )
}
