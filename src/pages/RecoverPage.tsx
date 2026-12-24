import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { KeyRound, LogIn } from 'lucide-react'
import { troveApi } from '../api/client'
import { notify } from '../components/ToastHost'
import { sanitizeHandle } from '../data/catalog'
import { useLocalTroveStore } from '../store/localStore'
import { runViewTransition } from '../utils/viewTransition'

export default function RecoverPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const saveGuestKey = useLocalTroveStore((s) => s.saveGuestKey)
  const setPlaygroundWorld = useLocalTroveStore((s) => s.setPlaygroundWorld)

  const initialKey = (params.get('key') ?? '').trim()
  const [mode, setMode] = useState<'password' | 'key'>(initialKey ? 'key' : 'password')
  const [handle, setHandle] = useState(() => sanitizeHandle(params.get('handle') ?? ''))
  const [password, setPassword] = useState('')
  const [ownerKey, setOwnerKey] = useState(initialKey)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const runVerifyKey = async (h: string, k: string) => {
    if (!h || !k) return
    setBusy(true)
    setError(null)
    try {
      const res = await troveApi.verifyOwner(h, k)
      saveGuestKey(res.space.handle, res.ownerKey)
      setPlaygroundWorld(res.space.theme)
      notify(`Welcome back to ${res.space.displayName}’s Trove!`)
      runViewTransition(() => void navigate('/inbox', { replace: true }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid recovery key')
    } finally {
      setBusy(false)
    }
  }

  const runPasswordLogin = async () => {
    if (!handle || !password.trim()) return
    setBusy(true)
    setError(null)
    try {
      const res = await troveApi.loginWithPassword({ handle, password: password.trim() })
      saveGuestKey(res.space.handle, res.ownerKey)
      setPlaygroundWorld(res.space.theme)
      notify(`Welcome back, ${res.space.displayName}!`)
      runViewTransition(() => void navigate('/inbox', { replace: true }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid username or password')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    document.title = 'Log in or Recover — Trove'
    const h = sanitizeHandle(params.get('handle') ?? '')
    const k = (params.get('key') ?? '').trim()
    if (h && k) {
      void runVerifyKey(h, k)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="flex min-h-dvh items-center justify-center px-5 py-12">
      <div
        className="w-full max-w-md rounded-3xl p-7 shadow-2xl sm:p-8"
        style={{
          backgroundColor: 'var(--t-surface)',
          color: 'var(--t-ink)',
          border: '1px solid var(--t-border-strong)',
        }}
      >
        <div
          className="mb-5 grid grid-cols-2 gap-1 rounded-xl p-1"
          style={{ backgroundColor: 'var(--t-surface-alt)' }}
        >
          <button
            type="button"
            onClick={() => {
              setError(null)
              setMode('password')
            }}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold"
            style={{
              backgroundColor: mode === 'password' ? 'var(--t-accent)' : 'transparent',
              color: mode === 'password' ? 'var(--t-accent-ink)' : 'var(--t-ink-muted)',
            }}
          >
            <LogIn className="size-3.5" />
            Username & Password
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null)
              setMode('key')
            }}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold"
            style={{
              backgroundColor: mode === 'key' ? 'var(--t-accent)' : 'transparent',
              color: mode === 'key' ? 'var(--t-accent-ink)' : 'var(--t-ink-muted)',
            }}
          >
            <KeyRound className="size-3.5" />
            Recovery Key
          </button>
        </div>

        <h1 className="font-display text-2xl font-bold">
          {mode === 'password' ? 'Log in to your Trove' : 'Open with Recovery Key'}
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--t-ink-muted)' }}>
          {mode === 'password'
            ? 'Enter your username and password to open your saved inbox on this device.'
            : 'Opened with just a username? Paste your secret recovery key to unlock your inbox here.'}
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (mode === 'password') void runPasswordLogin()
            else void runVerifyKey(handle, ownerKey)
          }}
          className="mt-5 space-y-4"
        >
          <div>
            <label className="block text-xs font-bold uppercase opacity-75">Username / handle</label>
            <input
              value={handle}
              onChange={(e) => setHandle(sanitizeHandle(e.target.value))}
              placeholder="tunde"
              autoCapitalize="none"
              className="mt-1 w-full rounded-xl bg-transparent px-3.5 py-2.5 text-sm font-medium focus:outline-none"
              style={{ border: '1px solid var(--t-border-strong)' }}
            />
          </div>

          {mode === 'password' ? (
            <div>
              <label className="block text-xs font-bold uppercase opacity-75">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                className="mt-1 w-full rounded-xl bg-transparent px-3.5 py-2.5 text-sm focus:outline-none"
                style={{ border: '1px solid var(--t-border-strong)' }}
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-bold uppercase opacity-75">Private key</label>
              <input
                value={ownerKey}
                onChange={(e) => setOwnerKey(e.target.value.trim())}
                placeholder="trv_..."
                className="mt-1 w-full rounded-xl bg-transparent px-3.5 py-2.5 font-mono-tab text-xs focus:outline-none"
                style={{ border: '1px solid var(--t-border-strong)' }}
              />
            </div>
          )}

          {error && <p className="text-xs font-bold text-rose-400">{error}</p>}

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => runViewTransition(() => void navigate('/'))}
              className="cursor-pointer rounded-xl px-4 py-3 text-xs font-bold"
              style={{ border: '1px solid var(--t-border-strong)' }}
            >
              Home
            </button>
            <button
              type="submit"
              disabled={busy || !handle || (mode === 'password' ? !password.trim() : !ownerKey)}
              className="flex-1 cursor-pointer rounded-xl py-3 text-xs font-bold disabled:opacity-45"
              style={{ backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-ink)' }}
            >
              {busy ? 'Opening…' : mode === 'password' ? 'Log in →' : 'Unlock inbox →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
