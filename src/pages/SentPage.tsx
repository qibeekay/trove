import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useSpacePublicQuery } from '../api/queries'
import { SAMPLE_MESSAGES, sanitizeHandle } from '../data/catalog'
import { WorldStage } from '../stage/WorldStage'
import type { TroveMessage, WorldId } from '../types/trove'
import { runViewTransition } from '../utils/viewTransition'
import NotFoundPage from './NotFoundPage'

export default function SentPage() {
  const { handle: rawHandle = '' } = useParams<{ handle: string }>()
  const handle = sanitizeHandle(rawHandle)
  const navigate = useNavigate()
  const location = useLocation()
  const state = (location.state ?? {}) as { message?: TroveMessage; world?: WorldId }

  const spaceQuery = useSpacePublicQuery(handle)
  const [worldOverride, setWorldOverride] = useState<WorldId | null>(state.world ?? null)

  if (spaceQuery.isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center font-mono-tab text-xs uppercase tracking-widest opacity-70">
        Sending…
      </div>
    )
  }

  if (!spaceQuery.data) {
    return <NotFoundPage unclaimedHandle={handle} />
  }

  const space = spaceQuery.data
  const message = state.message ?? { ...SAMPLE_MESSAGES[0], handle: space.handle }
  const activeWorld = worldOverride ?? space.theme

  return (
    <WorldStage
      screen="sent"
      world={activeWorld}
      onWorldChange={setWorldOverride}
      messages={[message]}
      view={() => ({
        space,
        message,
        onSendAnother: () => runViewTransition(() => void navigate(`/${handle}`)),
        onDropPlaylist: () =>
          runViewTransition(() => void navigate(`/${handle}/mixtape`)),
        onClaimOwn: () => runViewTransition(() => void navigate('/claim')),
      })}
    />
  )
}
