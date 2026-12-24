import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useDemoAccessMutation } from '../api/queries'
import { notify } from '../components/ToastHost'
import { SAMPLE_MESSAGES, SAMPLE_PLAYLISTS, sanitizeHandle } from '../data/catalog'
import { WorldStage } from '../stage/WorldStage'
import { isDemoHandleName, useLocalTroveStore } from '../store/localStore'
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
  const startDemoSession = useLocalTroveStore((s) => s.startDemoSession)

  const [openId, setOpenId] = useState<string | null>(null)
  const demoMutation = useDemoAccessMutation()

  const validActiveHandle =
    activeHandle && !isDemoHandleName(activeHandle) && guestKeys[activeHandle]
      ? activeHandle
      : null

  // Support legacy `?to=handle(&mode=mixtape)` query links automatically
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
    document.title = 'Trove — Notes, Secret Clues & Spotify Mixtapes'
  }, [])

  const go = (path: string) => {
    runViewTransition(() => {
      void navigate(path)
    })
  }

  const handleExploreDemo = (handle: string) => {
    demoMutation.mutate(handle, {
      onSuccess: (res) => {
        // Ephemeral demo preview only — never overwrites the user's account
        startDemoSession(res.space.handle, res.ownerKey)
        setPlaygroundWorld(res.space.theme)
        notify(`Previewing ${res.space.displayName}’s demo — claim your own link anytime!`)
        go(`/inbox?demo=${res.space.handle}`)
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
