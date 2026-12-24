import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { KeyRound } from 'lucide-react'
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

  const [handle, setHandle] = useState(() => sanitizeHandle(params.get('handle') ?? ''))
  const [ownerKey, setOwnerKey] = useState(() => (params.get('key') ?? '').trim())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const runVerify = async (h: string, k: string) => {
    if (!h || !k) return
    setBusy(true)
    setError(null)
    try {
      const res = await troveApi.verifyOwner(h, k)
      saveGuestKey(res.space.handle, res.ownerKey)
      setPlaygroundWorld(res.space.theme)
      notify(`Restored access to ${res.space.displayName}’s Trove!`)
      runViewTransition(() => void navigate('/inbox', { replace: true }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid recovery key')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    document.title = 'Recover your Trove inbox'
    const h = sanitizeHandle(params.get('handle') ?? '')
    const k = (params.get('key') ?? '').trim()
    if (h && k) {
      void runVerify(h, k)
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
        <div className="flex items-center gap-2.5">
          <KeyRound className="size-5" />
          <h1 className="font-display text-2xl font-bold">Open with Recovery Key</h1>
        </div>
        <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--t-ink-muted)' }}>
          Enter your link handle and private guest key to manage your messages and playlists on this
          device.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            void runVerify(handle, ownerKey)
          }}
          className="mt-5 space-y-4"
        >
          <div>
            <label className="block text-xs font-bold uppercase opacity-75">Your handle</label>
            <input
              value={handle}
              onChange={(e) => setHandle(sanitizeHandle(e.target.value))}
              placeholder="mara"
              className="mt-1 w-full rounded-xl bg-transparent px-3.5 py-2.5 text-sm font-medium focus:outline-none"
              style={{ border: '1px solid var(--t-border-strong)' }}
            />
          </div>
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
              disabled={busy || !handle || !ownerKey}
              className="flex-1 cursor-pointer rounded-xl py-3 text-xs font-bold disabled:opacity-45"
              style={{ backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-ink)' }}
            >
              {busy ? 'Verifying key…' : 'Unlock my inbox →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
