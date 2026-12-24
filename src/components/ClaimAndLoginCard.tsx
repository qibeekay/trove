import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  ShieldCheck,
  UserPlus,
  Zap,
} from 'lucide-react'
import { publicLinkDisplay } from '../data/catalog'
import { WorldMark } from '../stage/WorldMark'
import type { ClaimScreenProps } from '../types/trove'

export function ClaimAndLoginCard(props: ClaimScreenProps) {
  const {
    world,
    worlds,
    onSwitch,
    onPreloadWorld,
    authTab,
    onChangeAuthTab,
    claimMode,
    onChangeClaimMode,
    handle,
    onChangeHandle,
    displayName,
    onChangeDisplayName,
    password,
    onChangePassword,
    checkStatus,
    isDemoHandle,
    suggestions,
    submitting,
    error,
    claimed,
    onSubmitClaim,
    onSubmitLogin,
    onOpenDemoInbox,
    onContinueToInbox,
    onCopyRecovery,
    copiedRecovery,
    play,
  } = props

  const [showPass, setShowPass] = useState(false)

  if (claimed) {
    const usedPassword = Boolean(claimed.space.hasPassword)
    return (
      <div className="space-y-5">
        <div
          className="rounded-2xl p-4"
          style={{
            backgroundColor: 'var(--t-accent)',
            color: 'var(--t-accent-ink)',
          }}
        >
          <p className="text-xs font-bold uppercase tracking-wider opacity-75">
            Your link don set! Share am anywhere:
          </p>
          <p className="mt-1 font-display text-2xl font-bold">
            {publicLinkDisplay(claimed.space.handle)}
          </p>
        </div>

        {usedPassword ? (
          <div
            className="rounded-2xl p-4"
            style={{
              backgroundColor: 'var(--t-surface-alt)',
              border: '1px solid var(--t-border-strong)',
            }}
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 shrink-0 text-[#34D399]" />
              <p className="text-xs font-bold uppercase tracking-wider">
                Saved with Username & Password
              </p>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed opacity-85">
              You fit open your inbox on any phone or laptop anytime — just log in with{' '}
              <strong>{claimed.space.handle}</strong> and your password.
            </p>
          </div>
        ) : (
          <div
            className="rounded-2xl p-4"
            style={{
              backgroundColor: 'var(--t-surface-alt)',
              border: '1.5px dashed var(--t-border-strong)',
            }}
          >
            <div className="flex items-center gap-2 text-amber-400">
              <AlertTriangle className="size-4 shrink-0" />
              <p className="text-xs font-bold uppercase tracking-wider">
                No Password Used — Save This Private Key!
              </p>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed opacity-85">
              Since you opened with just a username, your inbox is only saved on{' '}
              <strong>this browser</strong>. Copy this private link in case you change phone or
              clear browser history (or add a password later inside Settings).
            </p>
            <p className="mt-2 truncate rounded-lg bg-black/20 px-3 py-2 font-mono-tab text-xs">
              {typeof window !== 'undefined'
                ? `${window.location.origin}${claimed.recoveryPath}`
                : claimed.recoveryPath}
            </p>
            <button
              type="button"
              onClick={onCopyRecovery}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
              style={{ border: '1px solid var(--t-border-strong)' }}
            >
              {copiedRecovery ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copiedRecovery ? 'Recovery link copied!' : 'Copy private recovery link'}
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            play('keep')
            onContinueToInbox()
          }}
          className="h-13 w-full cursor-pointer rounded-2xl text-base font-bold transition-transform active:scale-[0.99]"
          style={{ backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-ink)' }}
        >
          Enter {claimed.space.displayName}’s Trove →
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Top Switcher: Create New Link vs Log In */}
      <div
        className="grid grid-cols-2 gap-1 rounded-2xl p-1"
        style={{
          backgroundColor: 'var(--t-surface-alt)',
          border: '1px solid var(--t-border)',
        }}
        role="tablist"
      >
        <button
          type="button"
          role="tab"
          aria-selected={authTab === 'create'}
          onClick={() => {
            play('tap')
            onChangeAuthTab('create')
          }}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold sm:text-sm"
          style={{
            backgroundColor: authTab === 'create' ? 'var(--t-accent)' : 'transparent',
            color: authTab === 'create' ? 'var(--t-accent-ink)' : 'var(--t-ink-muted)',
          }}
        >
          <UserPlus className="size-4" />
          Claim new link
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={authTab === 'login'}
          onClick={() => {
            play('tap')
            onChangeAuthTab('login')
          }}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold sm:text-sm"
          style={{
            backgroundColor: authTab === 'login' ? 'var(--t-accent)' : 'transparent',
            color: authTab === 'login' ? 'var(--t-accent-ink)' : 'var(--t-ink-muted)',
          }}
        >
          <LogIn className="size-4" />
          Log in
        </button>
      </div>

      {authTab === 'login' ? (
        /* SIMPLE USERNAME & PASSWORD LOGIN FORM */
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!submitting && handle.length >= 2 && password.trim()) {
              play('keep')
              onSubmitLogin()
            }
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider opacity-80">
              Username / Handle
            </label>
            <div
              className="mt-1.5 flex h-12 items-center rounded-xl px-3.5 text-base"
              style={{
                backgroundColor: 'var(--t-surface-alt)',
                border: '1.5px solid var(--t-border-strong)',
              }}
            >
              <span className="opacity-60">trove/</span>
              <input
                value={handle}
                onChange={(e) => onChangeHandle(e.target.value)}
                placeholder="tunde"
                autoCapitalize="none"
                autoComplete="username"
                spellCheck={false}
                className="h-full min-w-0 flex-1 bg-transparent font-bold outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider opacity-80">
              Password
            </label>
            <div
              className="mt-1.5 flex h-12 items-center rounded-xl px-3.5"
              style={{
                backgroundColor: 'var(--t-surface-alt)',
                border: '1.5px solid var(--t-border-strong)',
              }}
            >
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => onChangePassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="h-full min-w-0 flex-1 bg-transparent text-sm font-medium outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
                className="cursor-pointer p-1 opacity-70 hover:opacity-100"
              >
                {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-bold text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || handle.length < 2 || !password.trim()}
            className="h-12 w-full cursor-pointer rounded-xl text-sm font-bold transition-opacity disabled:opacity-45 sm:text-base"
            style={{ backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-ink)' }}
          >
            {submitting ? 'Opening your inbox…' : 'Log in to my inbox →'}
          </button>

          <div className="pt-2 text-center">
            <Link
              to={handle ? `/recover?handle=${handle}` : '/recover'}
              className="inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-4 opacity-80 hover:opacity-100"
            >
              <KeyRound className="size-3.5" />
              Opened without a password? Use your private recovery key instead
            </Link>
          </div>
        </form>
      ) : (
        /* CREATE NEW LINK: TWO EXPLICIT OPTIONS (SAVE WITH PASSWORD vs QUICK USERNAME ONLY) */
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (checkStatus === 'free' && !submitting) {
              play('keep')
              onSubmitClaim()
            }
          }}
          className="space-y-4"
        >
          {/* Option Picker: How do you want to open it? */}
          <div className="space-y-2">
            <span className="block text-xs font-bold uppercase tracking-wider opacity-80">
              1. How do you want to open your Trove?
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  play('tap')
                  onChangeClaimMode('password')
                }}
                className="flex cursor-pointer flex-col justify-between rounded-2xl p-3.5 text-left transition-all"
                style={{
                  backgroundColor: 'var(--t-surface-alt)',
                  border:
                    claimMode === 'password'
                      ? '2px solid var(--t-accent)'
                      : '1px solid var(--t-border)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold sm:text-sm">
                    <Lock className="size-3.5" />
                    Username + Password
                  </span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                    style={{
                      backgroundColor: 'var(--t-accent)',
                      color: 'var(--t-accent-ink)',
                    }}
                  >
                    Recommended
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-snug opacity-80">
                  Stores your details safely so you can log in from{' '}
                  <strong>any phone or laptop</strong> anytime.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  play('tap')
                  onChangeClaimMode('quick')
                }}
                className="flex cursor-pointer flex-col justify-between rounded-2xl p-3.5 text-left transition-all"
                style={{
                  backgroundColor: 'var(--t-surface-alt)',
                  border:
                    claimMode === 'quick'
                      ? '2px solid var(--t-accent)'
                      : '1px solid var(--t-border)',
                }}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold sm:text-sm">
                  <Zap className="size-3.5" />
                  Just Username (No Login)
                </div>
                <p className="mt-1.5 text-[11px] leading-snug opacity-80">
                  Instant open, zero password. Saved <strong>only on this browser</strong> (if you
                  clear browser data without your recovery link, it’s gone).
                </p>
              </button>
            </div>
          </div>

          {/* Clear instruction banner when user chooses NOT to set a login password */}
          {claimMode === 'quick' && (
            <div
              className="flex items-start gap-2.5 rounded-xl p-3 text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--t-surface-alt)',
                border: '1px dashed var(--t-border-strong)',
              }}
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-400" />
              <p className="opacity-90">
                <strong>What happens without a password:</strong> Your inbox opens immediately on
                this device and gives you a secret recovery link. Make sure you copy that link (or
                add a password later in Settings) so you don’t lose your messages if you switch
                phones!
              </p>
            </div>
          )}

          {/* Username / Handle */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider opacity-80">
              2. Pick your username / link
            </label>
            <div
              className="mt-1.5 flex h-12 items-center rounded-xl px-3.5 text-base"
              style={{
                backgroundColor: 'var(--t-surface-alt)',
                border: '1.5px solid var(--t-border-strong)',
              }}
            >
              <span className="opacity-60">trove/</span>
              <input
                value={handle}
                onChange={(e) => onChangeHandle(e.target.value)}
                placeholder="tunde"
                autoCapitalize="none"
                autoComplete="username"
                spellCheck={false}
                className="h-full min-w-0 flex-1 bg-transparent font-bold outline-none"
              />
            </div>

            <p className="mt-1 text-xs opacity-85">
              {checkStatus === 'free' && `✓ Sharp! trove/${handle} is free to claim.`}
              {checkStatus === 'checking' && 'Checking if handle is free…'}
              {checkStatus === 'short' && 'Use at least 3 letters, numbers, or dashes.'}
              {checkStatus === 'taken' &&
                (isDemoHandle
                  ? `trove/${handle} is a public demo link.`
                  : `Ah, somebody don collect trove/${handle} already.`)}
              {checkStatus === 'reserved' && `trove/${handle} is reserved.`}
            </p>

            {checkStatus === 'taken' && !isDemoHandle && (
              <button
                type="button"
                onClick={() => onChangeAuthTab('login')}
                className="mt-1 cursor-pointer text-xs font-bold underline underline-offset-4"
              >
                Is trove/{handle} yours? Log in here →
              </button>
            )}

            {isDemoHandle && (
              <button
                type="button"
                onClick={onOpenDemoInbox}
                className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--t-accent)',
                  color: 'var(--t-accent-ink)',
                }}
              >
                Preview trove/{handle} demo (nothing saved to you) →
              </button>
            )}

            {suggestions.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onChangeHandle(s)}
                    className="cursor-pointer rounded-full px-3 py-1 text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--t-surface-alt)',
                      border: '1px solid var(--t-border-strong)',
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Display Name & Password (when claimMode === 'password') */}
          <div
            className={`grid grid-cols-1 gap-3 ${
              claimMode === 'password' ? 'sm:grid-cols-2' : ''
            }`}
          >
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider opacity-80">
                3. Display name (optional)
              </label>
              <input
                value={displayName}
                onChange={(e) => onChangeDisplayName(e.target.value)}
                placeholder={handle ? handle.charAt(0).toUpperCase() + handle.slice(1) : 'Tunde'}
                maxLength={36}
                className="mt-1 h-11 w-full rounded-xl bg-transparent px-3.5 text-sm font-medium outline-none"
                style={{
                  backgroundColor: 'var(--t-surface-alt)',
                  border: '1px solid var(--t-border-strong)',
                }}
              />
            </div>

            {claimMode === 'password' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider opacity-80">
                  4. Simple password (4+ chars)
                </label>
                <div
                  className="mt-1 flex h-11 items-center rounded-xl px-3.5"
                  style={{
                    backgroundColor: 'var(--t-surface-alt)',
                    border: '1px solid var(--t-border-strong)',
                  }}
                >
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => onChangePassword(e.target.value)}
                    placeholder="Create a password"
                    autoComplete="new-password"
                    className="h-full min-w-0 flex-1 bg-transparent text-sm font-medium outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="cursor-pointer p-1 opacity-70 hover:opacity-100"
                  >
                    {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Starting Theme */}
          <div>
            <span className="block text-xs font-bold uppercase tracking-wider opacity-80">
              {claimMode === 'password' ? '5.' : '4.'} Pick your vibe (you fit switch am anytime)
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {worlds.map((w) => {
                const current = w.id === world
                return (
                  <button
                    key={w.id}
                    type="button"
                    onMouseEnter={() => onPreloadWorld(w.id)}
                    onClick={() => onSwitch(w.id)}
                    className="flex cursor-pointer items-center gap-2 rounded-xl p-2.5 text-left text-xs font-bold transition-colors sm:text-sm"
                    style={{
                      backgroundColor: current ? 'var(--t-accent)' : 'var(--t-surface-alt)',
                      color: current ? 'var(--t-accent-ink)' : 'var(--t-ink)',
                      border: `1.5px solid ${current ? 'var(--t-accent)' : 'var(--t-border)'}`,
                    }}
                  >
                    <WorldMark id={w.id} className="size-4 shrink-0" />
                    <span className="truncate">{w.name}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-bold text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={
              checkStatus !== 'free' ||
              submitting ||
              (claimMode === 'password' && password.trim().length < 4)
            }
            className="h-12 w-full cursor-pointer rounded-xl text-sm font-bold transition-opacity disabled:opacity-45 sm:text-base"
            style={{ backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-ink)' }}
          >
            {submitting
              ? 'Setting up your link…'
              : claimMode === 'password'
                ? 'Create link & save password →'
                : 'Open with just username →'}
          </button>
        </form>
      )}
    </div>
  )
}

