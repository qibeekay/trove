import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  useClaimSpaceMutation,
  useDemoAccessMutation,
  useHandleCheckQuery,
} from '../api/queries'
import { notify } from '../components/ToastHost'
import { sanitizeHandle } from '../data/catalog'
import { WorldStage } from '../stage/WorldStage'
import { useLocalTroveStore } from '../store/localStore'
import type { ClaimResult, ClaimScreenProps } from '../types/trove'
import { runViewTransition } from '../utils/viewTransition'

export default function ClaimPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const playgroundWorld = useLocalTroveStore((s) => s.playgroundWorld)
  const setPlaygroundWorld = useLocalTroveStore((s) => s.setPlaygroundWorld)
  const saveGuestKey = useLocalTroveStore((s) => s.saveGuestKey)

  const [handle, setHandle] = useState(() => sanitizeHandle(params.get('handle') ?? ''))
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [claimed, setClaimed] = useState<ClaimResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copiedRecovery, setCopiedRecovery] = useState(false)

  const checkQuery = useHandleCheckQuery(handle)
  const claimMutation = useClaimSpaceMutation()
  const demoMutation = useDemoAccessMutation()

  useEffect(() => {
    document.title = 'Claim your link — Trove'
  }, [])

  const checkStatus: ClaimScreenProps['checkStatus'] = !handle
    ? 'empty'
    : handle.length < 3
      ? 'short'
      : checkQuery.isFetching
        ? 'checking'
        : (checkQuery.data?.status ?? 'checking')

  const handleClaim = () => {
    if (checkStatus !== 'free' || claimMutation.isPending) return
    setError(null)
    claimMutation.mutate(
      {
        handle,
        displayName: displayName.trim() || undefined,
        theme: playgroundWorld,
        email: email.trim() || undefined,
      },
      {
        onSuccess: (res) => {
          saveGuestKey(res.space.handle, res.ownerKey)
          setClaimed(res)
          notify(`Claimed trove/${res.space.handle}!`)
        },
        onError: (err) => {
          setError(err instanceof Error ? err.message : 'Could not claim link')
        },
      }
    )
  }

  const handleOpenDemo = () => {
    demoMutation.mutate(handle, {
      onSuccess: (res) => {
        saveGuestKey(res.space.handle, res.ownerKey)
        setPlaygroundWorld(res.space.theme)
        notify(`Opened ${res.space.displayName}’s demo inbox`)
        runViewTransition(() => void navigate('/inbox'))
      },
    })
  }

  const copyRecovery = async () => {
    if (!claimed) return
    const url = `${window.location.origin}${claimed.recoveryPath}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedRecovery(true)
      notify('Private recovery link copied!')
      setTimeout(() => setCopiedRecovery(false), 2200)
    } catch {
      notify('Please copy the recovery URL manually')
    }
  }

  return (
    <WorldStage
      screen="claim"
      world={playgroundWorld}
      onWorldChange={setPlaygroundWorld}
      view={() => ({
        handle,
        onChangeHandle: (v) => {
          setError(null)
          setHandle(sanitizeHandle(v))
        },
        displayName,
        onChangeDisplayName: setDisplayName,
        email,
        onChangeEmail: setEmail,
        checkStatus,
        isDemoHandle: Boolean(checkQuery.data?.isDemo),
        suggestions: checkQuery.data?.suggestions ?? [],
        submitting: claimMutation.isPending,
        error,
        claimed,
        onSubmitClaim: handleClaim,
        onOpenDemoInbox: handleOpenDemo,
        onContinueToInbox: () => runViewTransition(() => void navigate('/inbox')),
        onCopyRecovery: () => void copyRecovery(),
        copiedRecovery,
        onBackHome: () => runViewTransition(() => void navigate('/')),
      })}
    />
  )
}
