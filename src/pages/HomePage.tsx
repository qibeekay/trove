import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useDemoAccessMutation } from '../api/queries'
import { notify } from '../components/ToastHost'
import { SAMPLE_MESSAGES, SAMPLE_PLAYLISTS, sanitizeHandle } from '../data/catalog'
import { WorldStage } from '../stage/WorldStage'
import { useLocalTroveStore } from '../store/localStore'
import { runViewTransition } from '../utils/viewTransition'

export default function HomePage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const playgroundWorld = useLocalTroveStore((s) => s.playgroundWorld)
  const setPlaygroundWorld = useLocalTroveStore((s) => s.setPlaygroundWorld)
  const favourites = useLocalTroveStore((s) => s.playgroundFavourites)
  const toggleFavourite = useLocalTroveStore((s) => s.togglePlaygroundFavourite)
  const activeHandle = useLocalTroveStore((s) => s.activeHandle)
  const guestKeys = useLocalTroveStore((s) => s.guestKeys)
  const saveGuestKey = useLocalTroveStore((s) => s.saveGuestKey)

  const [openId, setOpenId] = useState<string | null>(null)
  const demoMutation = useDemoAccessMutation()

  const validActiveHandle = activeHandle && guestKeys[activeHandle] ? activeHandle : null

  // Support legacy Folder B `?to=handle(&mode=mixtape)` query links automatically
  useEffect(() => {
    const legacyTo = searchParams.get('to')
    const legacyMode = searchParams.get('mode')
    if (legacyTo) {
      const clean = sanitizeHandle(legacyTo)
      if (clean) {
        navigate(legacyMode === 'mixtape' ? `/${clean}/mixtape` : `/${clean}`, { replace: true })
      }
    }
  }, [searchParams, navigate])

  useEffect(() => {
    document.title = 'Trove — 2026 → 2027 Wishes, Memories & Playlists'
  }, [])

  const go = (path: string) => {
    runViewTransition(() => {
      void navigate(path)
    })
  }

  const handleExploreDemo = (handle: string) => {
    demoMutation.mutate(handle, {
      onSuccess: (res) => {
        saveGuestKey(res.space.handle, res.ownerKey)
        setPlaygroundWorld(res.space.theme)
        notify(`Opened ${res.space.displayName}’s demo inbox`)
        go('/inbox')
      },
      onError: () => {
        go(`/${handle}`)
      },
    })
  }

  return (
    <WorldStage
      screen="home"
      world={playgroundWorld}
      onWorldChange={setPlaygroundWorld}
      messages={SAMPLE_MESSAGES}
      openId={openId}
      favourites={favourites}
      view={(stage) => ({
        messages: SAMPLE_MESSAGES,
        playlists: SAMPLE_PLAYLISTS,
        favourites,
        activeHandle: validActiveHandle,
        onOpenMessage: (id) => {
          stage.play(id ? 'open' : 'close')
          setOpenId(id)
        },
        onToggleFavourite: (id) => {
          stage.play('keep')
          toggleFavourite(id)
        },
        onClaim: () => {
          stage.play('tap')
          go('/claim')
        },
        onOpenInbox: () => {
          stage.play('tap')
          go('/inbox')
        },
        onExploreDemo: (handle) => {
          stage.play('tap')
          handleExploreDemo(handle)
        },
      })}
    />
  )
}
