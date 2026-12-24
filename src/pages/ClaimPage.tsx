import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  useClaimSpaceMutation,
  useDemoAccessMutation,
  useHandleCheckQuery,
  useLoginMutation,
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
  const startDemoSession = useLocalTroveStore((s) => s.startDemoSession)

  const [authTab, setAuthTab] = useState<'create' | 'login'>(() =>
    params.get('tab') === 'login' ? 'login' : 'create'
  )
  const [claimMode, setClaimMode] = useState<'password' | 'quick'>('password')
  const [handle, setHandle] = useState(() => sanitizeHandle(params.get('handle') ?? ''))
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [email, setEmail] = useState('')
  const [claimed, setClaimed] = useState<ClaimResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copiedRecovery, setCopiedRecovery] = useState(false)

  const checkQuery = useHandleCheckQuery(authTab === 'create' ? handle : '')
  const claimMutation = useClaimSpaceMutation()
  const loginMutation = useLoginMutation()
  const demoMutation = useDemoAccessMutation()

  useEffect(() => {
    document.title = authTab === 'login' ? 'Log in — Trove' : 'Claim your link — Trove'
  }, [authTab])

  const checkStatus: ClaimScreenProps['checkStatus'] = !handle
    ? 'empty'
    : handle.length < 3
      ? 'short'
      : checkQuery.isFetching
        ? 'checking'
        : (checkQuery.data?.status ?? 'checking')

  const handleClaim = () => {
    if (checkStatus !== 'free' || claimMutation.isPending) return
    if (claimMode === 'password' && password.trim().length < 4) {
      setError('Choose a simple password of at least 4 characters.')
      return
    }
    setError(null)
    claimMutation.mutate(
      {
        handle,
        displayName: displayName.trim() || undefined,
        theme: playgroundWorld,
        password: claimMode === 'password' ? password.trim() : undefined,
        email: email.trim() || undefined,
      },
      {
        onSuccess: (res) => {
          saveGuestKey(res.space.handle, res.ownerKey)
          setClaimed(res)
          notify(`Sharp! trove/${res.space.handle} is now yours.`)
        },
        onError: (err) => {
          setError(err instanceof Error ? err.message : 'Could not claim link')
        },
      }
    )
  }

  const handleLogin = () => {
    if (loginMutation.isPending) return
    if (!handle || !password.trim()) {
      setError('Enter your username and password.')
      return
    }
    setError(null)
    loginMutation.mutate(
      { handle, password: password.trim() },
      {
        onSuccess: (res) => {
          saveGuestKey(res.space.handle, res.ownerKey)
          setPlaygroundWorld(res.space.theme)
          notify(`Welcome back, ${res.space.displayName}!`)
          runViewTransition(() => void navigate('/inbox'))
        },
        onError: (err) => {
          setError(err instanceof Error ? err.message : 'Could not log in')
        },
      }
    )
  }

  const handleOpenDemo = () => {
    demoMutation.mutate(handle, {
      onSuccess: (res) => {
        // Ephemeral only — never stored as the user's real account
        startDemoSession(res.space.handle, res.ownerKey)
        setPlaygroundWorld(res.space.theme)
        notify(`Previewing ${res.space.displayName}’s demo inbox`)
        runViewTransition(() => void navigate(`/inbox?demo=${res.space.handle}`))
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
        authTab,
        onChangeAuthTab: (tab) => {
          setError(null)
          setAuthTab(tab)
        },
        claimMode,
        onChangeClaimMode: (m) => {
          setError(null)
          setClaimMode(m)
        },
        handle,
        onChangeHandle: (v) => {
          setError(null)
          setHandle(sanitizeHandle(v))
        },
        displayName,
        onChangeDisplayName: setDisplayName,
        password,
        onChangePassword: (v) => {
          setError(null)
          setPassword(v)
        },
        email,
        onChangeEmail: setEmail,
        checkStatus,
        isDemoHandle: Boolean(checkQuery.data?.isDemo),
        suggestions: checkQuery.data?.suggestions ?? [],
        submitting: claimMutation.isPending || loginMutation.isPending,
        error,
        claimed,
        onSubmitClaim: handleClaim,
        onSubmitLogin: handleLogin,
        onOpenDemoInbox: handleOpenDemo,
        onContinueToInbox: () => runViewTransition(() => void navigate('/inbox')),
        onCopyRecovery: () => void copyRecovery(),
        copiedRecovery,
        onBackHome: () => runViewTransition(() => void navigate('/')),
      })}
    />
  )
}
