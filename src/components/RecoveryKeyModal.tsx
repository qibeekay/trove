import { useEffect, useState } from 'react'
import { Check, Copy, ExternalLink, KeyRound, LogOut, RotateCcw, Sparkles, X } from 'lucide-react'
import { getSenderLabel } from '../data/catalog'
import type { SpaceOwner, TroveMessage } from '../types/trove'

interface RecoveryKeyModalProps {
  open: boolean
  space: SpaceOwner
  recoveryUrl: string
  messageUrl: string
  mixtapeUrl: string
  archived: TroveMessage[]
  onClose: () => void
  onUpdateSettings: (patch: {
    displayName?: string
    signedOnly?: boolean
    email?: string
    password?: string
  }) => void
  onLogout?: () => void
  onUnarchive: (id: string) => void
  onSeedSample: () => void
  onViewVisitorPage: (kind: 'message' | 'mixtape') => void
  onSwitchLink: () => void
}

export function RecoveryKeyModal({
  open,
  space,
  recoveryUrl,
  messageUrl,
  mixtapeUrl,
  archived,
  onClose,
  onUpdateSettings,
  onLogout,
  onUnarchive,
  onSeedSample,
  onViewVisitorPage,
  onSwitchLink,
}: RecoveryKeyModalProps) {
  const [copiedKey, setCopiedKey] = useState(false)
  const [copiedMsg, setCopiedMsg] = useState(false)
  const [copiedMix, setCopiedMix] = useState(false)
  const [displayName, setDisplayName] = useState(space.displayName)
  const [newPassword, setNewPassword] = useState('')
  const [savedMeta, setSavedMeta] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const copyText = async (text: string, setFlag: (v: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(text)
      setFlag(true)
      setTimeout(() => setFlag(false), 2000)
    } catch {
      // ignore
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Inbox settings and private recovery link"
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-6 shadow-2xl sm:rounded-3xl sm:p-7"
        style={{
          backgroundColor: 'var(--t-surface)',
          color: 'var(--t-ink)',
          border: '1px solid var(--t-border-strong)',
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">Links, Rules & Recovery Key</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="cursor-pointer rounded-full p-2 opacity-75 hover:opacity-100"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Two distinct public links */}
        <div className="mt-4 space-y-3">
          <div
            className="rounded-2xl p-3.5"
            style={{ backgroundColor: 'var(--t-surface-alt)', border: '1px solid var(--t-border)' }}
          >
            <p className="text-[11px] font-bold uppercase tracking-wider opacity-75">
              1. Link for Wishes, Memories & Clues
            </p>
            <p className="mt-1 truncate font-mono-tab text-xs font-semibold">{messageUrl}</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void copyText(messageUrl, setCopiedMsg)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold"
                style={{ backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-ink)' }}
              >
                {copiedMsg ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copiedMsg ? 'Copied!' : 'Copy message link'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onViewVisitorPage('message')
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
                style={{ border: '1px solid var(--t-border-strong)' }}
              >
                <ExternalLink className="size-3.5" />
                Open
              </button>
            </div>
          </div>

          <div
            className="rounded-2xl p-3.5"
            style={{ backgroundColor: 'var(--t-surface-alt)', border: '1px solid var(--t-border)' }}
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#1DB954]">
              2. Link for Spotify Song & Playlist Drops
            </p>
            <p className="mt-1 truncate font-mono-tab text-xs font-semibold">{mixtapeUrl}</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void copyText(mixtapeUrl, setCopiedMix)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1DB954] px-3 py-1.5 text-xs font-bold text-[#051B0C]"
              >
                {copiedMix ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copiedMix ? 'Copied!' : 'Copy playlist link'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onViewVisitorPage('mixtape')
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
                style={{ border: '1px solid var(--t-border-strong)' }}
              >
                <ExternalLink className="size-3.5" />
                Open
              </button>
            </div>
          </div>
        </div>

        {/* Guest Private Recovery Link */}
        <div
          className="mt-4 rounded-2xl p-4"
          style={{
            backgroundColor: 'var(--t-surface-alt)',
            border: '1px dashed var(--t-border-strong)',
          }}
        >
          <div className="flex items-center gap-2">
            <KeyRound className="size-4 shrink-0" />
            <p className="text-xs font-bold uppercase tracking-wider">
              Private Recovery Link (Keep secret!)
            </p>
          </div>
          <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--t-ink-muted)' }}>
            Save this private link to open your inbox on another phone or laptop.
          </p>
          <p className="mt-2 truncate rounded-lg bg-black/15 px-3 py-2 font-mono-tab text-[11px]">
            {recoveryUrl}
          </p>
          <button
            type="button"
            onClick={() => void copyText(recoveryUrl, setCopiedKey)}
            className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold"
            style={{ border: '1px solid var(--t-border-strong)' }}
          >
            {copiedKey ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            {copiedKey ? 'Recovery link copied!' : 'Copy private recovery link'}
          </button>
        </div>

        {/* Profile & Login Password */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            onUpdateSettings({
              displayName,
              ...(newPassword.trim().length >= 4 ? { password: newPassword.trim() } : {}),
            })
            setNewPassword('')
            setSavedMeta(true)
            setTimeout(() => setSavedMeta(false), 1800)
          }}
          className="mt-4 space-y-3"
        >
          <div>
            <label className="block text-xs font-semibold opacity-75">Display name</label>
            <input
              type="text"
              value={displayName}
              maxLength={36}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1 w-full rounded-xl bg-transparent px-3.5 py-2.5 text-sm font-medium focus:outline-none"
              style={{ border: '1px solid var(--t-border-strong)' }}
            />
          </div>
          {!space.isDemo && (
            <div>
              <label className="block text-xs font-semibold opacity-75">
                {space.hasPassword
                  ? 'Change login password (optional)'
                  : 'Add a login password (so you can log in on any phone or laptop)'}
              </label>
              <input
                type="password"
                value={newPassword}
                placeholder={
                  space.hasPassword
                    ? 'Leave blank to keep current password'
                    : 'Set a simple password (4+ characters)'
                }
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 w-full rounded-xl bg-transparent px-3.5 py-2.5 text-sm focus:outline-none"
                style={{ border: '1px solid var(--t-border-strong)' }}
              />
            </div>
          )}
          <button
            type="submit"
            className="cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold"
            style={{ backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-ink)' }}
          >
            {savedMeta ? 'Saved!' : 'Save changes'}
          </button>
        </form>

        {/* Signed-only toggle ("Full chest only") */}
        <div
          className="mt-5 flex items-center justify-between gap-4 pt-4"
          style={{ borderTop: '1px solid var(--t-border)' }}
        >
          <div>
            <p className="text-sm font-semibold">Full chest only (Require names)</p>
            <p className="text-xs" style={{ color: 'var(--t-ink-muted)' }}>
              Turn off anonymous notes — everybody must put their name.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={space.signedOnly}
            onClick={() => onUpdateSettings({ signedOnly: !space.signedOnly })}
            className="relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors"
            style={{
              backgroundColor: space.signedOnly ? 'var(--t-accent)' : 'var(--t-surface-alt)',
              border: '1px solid var(--t-border-strong)',
            }}
          >
            <span
              className={`block size-5 rounded-full transition-transform ${
                space.signedOnly ? 'translate-x-5' : 'translate-x-0.5'
              }`}
              style={{
                backgroundColor: space.signedOnly ? 'var(--t-accent-ink)' : 'var(--t-ink)',
              }}
            />
          </button>
        </div>

        {archived.length > 0 && (
          <div className="mt-5 pt-4" style={{ borderTop: '1px solid var(--t-border)' }}>
            <p className="text-xs font-bold uppercase tracking-wider opacity-75">
              Put away ({archived.length})
            </p>
            <ul className="mt-2 max-h-36 space-y-1.5 overflow-y-auto">
              {archived.map((m) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs"
                  style={{ backgroundColor: 'var(--t-surface-alt)' }}
                >
                  <span className="truncate font-medium">
                    {getSenderLabel(m, 'Anonymous', true)} — “{m.body}”
                  </span>
                  <button
                    type="button"
                    onClick={() => onUnarchive(m.id)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-semibold underline"
                  >
                    <RotateCcw className="size-3" />
                    Restore
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div
          className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4"
          style={{ borderTop: '1px solid var(--t-border)' }}
        >
          <button
            type="button"
            onClick={() => {
              onSeedSample()
              onClose()
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold underline underline-offset-4 opacity-80 hover:opacity-100"
          >
            <Sparkles className="size-3.5" />
            Add sample wishes & playlists
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                onClose()
                onSwitchLink()
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold underline underline-offset-4 opacity-85 hover:opacity-100"
            >
              Switch / claim another
            </button>
            {onLogout && !space.isDemo && (
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onLogout()
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-rose-400 underline underline-offset-4"
              >
                <LogOut className="size-3.5" />
                Log out
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
