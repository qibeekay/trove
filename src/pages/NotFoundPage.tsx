import { useNavigate } from 'react-router-dom'
import { runViewTransition } from '../utils/viewTransition'

export default function NotFoundPage({ unclaimedHandle }: { unclaimedHandle?: string }) {
  const navigate = useNavigate()

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-5 py-14 text-center">
      <div
        className="max-w-md rounded-3xl p-8 shadow-2xl"
        style={{
          backgroundColor: 'var(--t-surface)',
          color: 'var(--t-ink)',
          border: '1px solid var(--t-border-strong)',
        }}
      >
        <p className="font-mono-tab text-xs font-bold uppercase tracking-widest opacity-70">
          {unclaimedHandle ? 'Unclaimed Link' : '404 · Off the Map'}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
          {unclaimedHandle
            ? `Nobody has claimed trove/${unclaimedHandle} yet.`
            : 'That page drifted away.'}
        </h1>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--t-ink-muted)' }}>
          {unclaimedHandle
            ? 'Want it for your own 2026 → 2027 wishes and Spotify playlists? You can claim it in ten seconds without signing in.'
            : 'Head back to Trove to explore the 4 ritual worlds or claim your own link.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              runViewTransition(() =>
                void navigate(
                  unclaimedHandle ? `/claim?handle=${encodeURIComponent(unclaimedHandle)}` : '/claim'
                )
              )
            }
            className="cursor-pointer rounded-xl px-5 py-3 text-xs font-bold sm:text-sm"
            style={{ backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-ink)' }}
          >
            {unclaimedHandle ? `Claim trove/${unclaimedHandle} →` : 'Claim a link'}
          </button>
          <button
            type="button"
            onClick={() => runViewTransition(() => void navigate('/'))}
            className="cursor-pointer rounded-xl px-4 py-3 text-xs font-bold sm:text-sm"
            style={{ border: '1px solid var(--t-border-strong)' }}
          >
            Back home
          </button>
        </div>
      </div>
    </div>
  )
}
