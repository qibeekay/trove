import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart3,
  Check,
  Copy,
  Disc3,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  MessageSquareHeart,
  RefreshCw,
  Share2,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react'
import { ApiHttpError, troveApi } from '../api/client'
import { notify } from '../components/ToastHost'
import { formatRelativeTime } from '../data/catalog'
import type { AdminStatsData } from '../types/trove'
import {
  buildPlatformPostCopy,
  deriveSocialNumbers,
  renderAdminSocialCardBlob,
  renderAdminSocialCardCanvas,
} from '../utils/adminSocialCardCanvas'
import type {
  AdminCardRatio,
  AdminCardTemplate,
  SocialPlatformId,
} from '../utils/adminSocialCardCanvas'

const SESSION_KEY = 'trove-admin-secret-session'
const REMEMBER_KEY = 'trove-admin-secret-remember'

export default function AdminPage() {
  const [secretInput, setSecretInput] = useState('')
  const [showSecret, setShowSecret] = useState(false)
  const [rememberDevice, setRememberDevice] = useState(false)
  const [activeSecret, setActiveSecret] = useState<string>(() => {
    if (typeof window === 'undefined') return ''
    return (
      window.sessionStorage.getItem(SESSION_KEY) ||
      window.localStorage.getItem(REMEMBER_KEY) ||
      ''
    )
  })

  const [stats, setStats] = useState<AdminStatsData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isUnconfigured, setIsUnconfigured] = useState(false)
  const [activeTab, setActiveTab] = useState<'overview' | 'social'>('overview')

  // Social Studio Controls
  const [ratio, setRatio] = useState<AdminCardRatio>('portrait')
  const [template, setTemplate] = useState<AdminCardTemplate>('traction')
  const [includeDemos, setIncludeDemos] = useState(false)
  const [customHeadline, setCustomHeadline] = useState('')
  const [platform, setPlatform] = useState<SocialPlatformId>('linkedin')
  const [copiedField, setCopiedField] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const previewWrapRef = useRef<HTMLDivElement>(null)

  // Prevent search engines from ever indexing /admin
  useEffect(() => {
    const prevTitle = document.title
    document.title = 'Owner Admin — Trove'
    let robots = document.querySelector('meta[name="robots"]')
    const prevContent = robots?.getAttribute('content') ?? null
    if (!robots) {
      robots = document.createElement('meta')
      robots.setAttribute('name', 'robots')
      document.head.appendChild(robots)
    }
    robots.setAttribute('content', 'noindex, nofollow')
    return () => {
      document.title = prevTitle
      if (robots) {
        if (prevContent === null) robots.remove()
        else robots.setAttribute('content', prevContent)
      }
    }
  }, [])

  const fetchStats = useCallback(
    async (secretToUse: string, remember?: boolean) => {
      const clean = secretToUse.trim()
      if (!clean) return
      setLoading(true)
      setError(null)
      setIsUnconfigured(false)
      try {
        const data = await troveApi.getAdminStats(clean)
        setStats(data)
        setActiveSecret(clean)
        window.sessionStorage.setItem(SESSION_KEY, clean)
        if (remember) {
          window.localStorage.setItem(REMEMBER_KEY, clean)
        }
      } catch (err) {
        if (err instanceof ApiHttpError && err.status === 503) {
          setIsUnconfigured(true)
          setError(err.message)
        } else if (err instanceof ApiHttpError && err.status === 401) {
          window.sessionStorage.removeItem(SESSION_KEY)
          window.localStorage.removeItem(REMEMBER_KEY)
          setActiveSecret('')
          setStats(null)
          setError('Wrong admin passcode — check ADMIN_SECRET and try again.')
        } else {
          setError(err instanceof Error ? err.message : 'Could not fetch admin stats')
        }
      } finally {
        setLoading(false)
      }
    },
    []
  )

  useEffect(() => {
    if (activeSecret && !stats) {
      void fetchStats(activeSecret)
    }
  }, [activeSecret, stats, fetchStats])

  const handleLock = () => {
    window.sessionStorage.removeItem(SESSION_KEY)
    window.localStorage.removeItem(REMEMBER_KEY)
    setActiveSecret('')
    setSecretInput('')
    setStats(null)
    notify('Admin dashboard locked')
  }

  const socialNumbers = useMemo(() => {
    if (!stats) return null
    return deriveSocialNumbers(stats, includeDemos, customHeadline)
  }, [stats, includeDemos, customHeadline])

  const platformCopy = useMemo(() => {
    if (!socialNumbers) return null
    return buildPlatformPostCopy(platform, socialNumbers)
  }, [platform, socialNumbers])

  // Render live canvas preview when Social tab is active
  useEffect(() => {
    if (activeTab !== 'social' || !socialNumbers) return
    let cancelled = false
    void renderAdminSocialCardCanvas({
      ratio,
      template,
      numbers: socialNumbers,
    }).then((canvas) => {
      if (cancelled || !previewWrapRef.current) return
      canvas.style.width = '100%'
      canvas.style.height = 'auto'
      canvas.style.display = 'block'
      canvas.style.borderRadius = '16px'
      previewWrapRef.current.innerHTML = ''
      previewWrapRef.current.appendChild(canvas)
    })
    return () => {
      cancelled = true
    }
  }, [activeTab, ratio, template, socialNumbers])

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text)
    setCopiedField(key)
    notify('Copied to clipboard!')
    setTimeout(() => setCopiedField((k) => (k === key ? null : k)), 2000)
  }

  const handleDownloadCard = async () => {
    if (!socialNumbers) return
    setExporting(true)
    try {
      const blob = await renderAdminSocialCardBlob({
        ratio,
        template,
        numbers: socialNumbers,
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `trove-${template}-${ratio}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 3000)
      notify('Downloaded high-res PNG!')
    } finally {
      setExporting(false)
    }
  }

  const handleNativeShareCard = async () => {
    if (!socialNumbers || !platformCopy) return
    setExporting(true)
    try {
      const blob = await renderAdminSocialCardBlob({
        ratio,
        template,
        numbers: socialNumbers,
      })
      const file = new File([blob], `trove-${template}-${ratio}.png`, { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Trove Live Pulse',
          text: platformCopy.caption,
        })
      } else {
        await handleDownloadCard()
      }
    } catch {
      // User cancelled share sheet
    } finally {
      setExporting(false)
    }
  }

  if (!stats) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#091316] px-4 py-12 text-[#F4EFE6]">
        <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0F1E23] p-7 shadow-2xl sm:p-9">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-400/15 px-3 py-1 font-mono-tab text-xs font-bold text-amber-300">
              <Lock className="size-3.5" />
              OWNER ONLY · NOINDEX
            </span>
            <Link to="/" className="text-xs text-white/60 underline hover:text-white">
              Back to Trove
            </Link>
          </div>

          <h1 className="mt-4 font-display text-3xl font-bold">Trove Admin Pulse</h1>
          <p className="mt-1.5 text-sm text-white/70">
            Private view for user counts, notes created, and social traction card exports.
          </p>

          {isUnconfigured && (
            <div className="mt-4 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-xs leading-relaxed text-amber-100">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <ShieldAlert className="size-4 shrink-0" />
                One-time setup required (30 seconds)
              </div>
              <ol className="mt-2 list-decimal space-y-1 pl-4">
                <li>
                  In Vercel, open <strong>Settings → Environment Variables</strong> (or local{' '}
                  <code>.env</code>).
                </li>
                <li>
                  Add <code>ADMIN_SECRET</code> = any private passcode only you know.
                </li>
                <li>Redeploy (or restart local server) and unlock below.</li>
              </ol>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void fetchStats(secretInput, rememberDevice)
            }}
            className="mt-6 space-y-4"
          >
            <div>
              <label className="block font-mono-tab text-xs font-bold uppercase text-white/75">
                Admin Secret Passcode
              </label>
              <div className="mt-1.5 flex h-12 items-center rounded-xl border border-white/20 bg-[#081013] px-3.5">
                <input
                  type={showSecret ? 'text' : 'password'}
                  value={secretInput}
                  onChange={(e) => setSecretInput(e.target.value)}
                  placeholder="Enter your ADMIN_SECRET"
                  autoComplete="current-password"
                  className="h-full min-w-0 flex-1 bg-transparent text-sm font-medium outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((v) => !v)}
                  aria-label={showSecret ? 'Hide secret' : 'Show secret'}
                  className="cursor-pointer p-1 text-white/60 hover:text-white"
                >
                  {showSecret ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-white/75">
              <input
                type="checkbox"
                checked={rememberDevice}
                onChange={(e) => setRememberDevice(e.target.checked)}
                className="accent-amber-400"
              />
              Remember on this personal device
            </label>

            {error && !isUnconfigured && (
              <p role="alert" className="text-xs font-bold text-rose-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || !secretInput.trim()}
              className="h-12 w-full cursor-pointer rounded-xl bg-[#FFA800] text-sm font-bold text-[#14110A] transition-opacity hover:bg-amber-400 disabled:opacity-45"
            >
              {loading ? 'Unlocking…' : 'Unlock Admin Dashboard →'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  const avgNotesPerUser =
    stats.users.totalReal > 0
      ? (stats.notes.totalReal / stats.users.totalReal).toFixed(1)
      : '0.0'
  const openRatePct =
    stats.notes.totalReal > 0
      ? Math.round((stats.notes.openedReal / stats.notes.totalReal) * 100)
      : 0

  const maxDailyVal = Math.max(
    1,
    ...stats.daily.map((d) => d.users + d.notes + d.playlists)
  )

  return (
    <div className="min-h-dvh bg-[#081114] text-[#F4EFE6]">
      {/* Sticky Owner Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#081114]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3.5 md:px-8">
          <div className="flex items-center gap-3">
            <Link to="/" className="font-display text-xl font-bold text-white">
              Trove
            </Link>
            <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 font-mono-tab text-[11px] font-bold text-amber-300">
              OWNER ADMIN
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-white/15 bg-[#0F1E23] p-1">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                  activeTab === 'overview'
                    ? 'bg-[#FFA800] text-[#14110A]'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                <BarChart3 className="size-3.5" />
                Live Metrics
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('social')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                  activeTab === 'social'
                    ? 'bg-[#FFA800] text-[#14110A]'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                <Sparkles className="size-3.5" />
                Social Post Generator
              </button>
            </div>

            <button
              type="button"
              onClick={() => void fetchStats(activeSecret)}
              disabled={loading}
              aria-label="Refresh metrics"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#0F1E23] px-3 text-xs font-bold hover:bg-white/10"
            >
              <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleLock}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
            >
              <LogOut className="size-3.5" />
              <span className="hidden sm:inline">Lock</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-5 py-8 md:px-8">
        {activeTab === 'overview' ? (
          <>
            {/* Top 4 Core KPI Cards */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-white/12 bg-[#0F1E23] p-5">
                <div className="flex items-center justify-between text-xs font-bold uppercase text-white/60">
                  <span>Real Users (Links)</span>
                  <Users className="size-4 text-amber-400" />
                </div>
                <p className="mt-2 font-display text-4xl font-bold text-white">
                  {stats.users.totalReal.toLocaleString()}
                </p>
                <p className="mt-2 text-xs text-emerald-300">
                  +{stats.users.last24h} today · +{stats.users.last7d} last 7d
                </p>
                <p className="mt-1 text-[11px] text-white/55">
                  {stats.users.withPassword} with password · {stats.users.quickOnly} quick-open (+
                  {stats.users.demoCount} demos excluded)
                </p>
              </div>

              <div className="rounded-2xl border border-white/12 bg-[#0F1E23] p-5">
                <div className="flex items-center justify-between text-xs font-bold uppercase text-white/60">
                  <span>Real Notes Created</span>
                  <MessageSquareHeart className="size-4 text-pink-400" />
                </div>
                <p className="mt-2 font-display text-4xl font-bold text-white">
                  {stats.notes.totalReal.toLocaleString()}
                </p>
                <p className="mt-2 text-xs text-emerald-300">
                  +{stats.notes.last24h} today · +{stats.notes.last7d} last 7d
                </p>
                <p className="mt-1 text-[11px] text-white/55">
                  {stats.notes.includingDemos.toLocaleString()} total incl. demo & sample notes
                </p>
              </div>

              <div className="rounded-2xl border border-white/12 bg-[#0F1E23] p-5">
                <div className="flex items-center justify-between text-xs font-bold uppercase text-white/60">
                  <span>Spotify Mixtape Drops</span>
                  <Disc3 className="size-4 text-[#1DB954]" />
                </div>
                <p className="mt-2 font-display text-4xl font-bold text-white">
                  {stats.playlists.totalReal.toLocaleString()}
                </p>
                <p className="mt-2 text-xs text-emerald-300">
                  +{stats.playlists.last24h} today · +{stats.playlists.last7d} last 7d
                </p>
                <p className="mt-1 text-[11px] text-white/55">
                  {stats.playlists.includingDemos.toLocaleString()} incl. demos ·{' '}
                  {stats.playlists.totalLikesReal} heart likes
                </p>
              </div>

              <div className="rounded-2xl border border-white/12 bg-[#0F1E23] p-5">
                <div className="flex items-center justify-between text-xs font-bold uppercase text-white/60">
                  <span>Virality & Engagement</span>
                  <Sparkles className="size-4 text-purple-400" />
                </div>
                <p className="mt-2 font-display text-4xl font-bold text-white">
                  {avgNotesPerUser}{' '}
                  <span className="text-base font-medium text-white/60">notes / user</span>
                </p>
                <p className="mt-2 text-xs text-amber-300">
                  {openRatePct}% notes opened · {stats.notes.cluesRevealedReal} clues peeled
                </p>
                <p className="mt-1 text-[11px] text-white/55">
                  {stats.notes.reportedTotal} reported items hidden
                </p>
              </div>
            </section>

            {/* CTA Banner to jump straight to Social Post Generator */}
            <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-400/35 bg-gradient-to-r from-amber-500/15 via-[#13262C] to-emerald-500/15 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-bold text-amber-300">
                  Turn these live numbers into LinkedIn, Instagram, TikTok & Facebook posts
                </p>
                <p className="mt-0.5 text-xs text-white/75">
                  Export 9:16, 4:5, and 16:9 traction cards + platform-optimized hooks & first-comment links for{' '}
                  <strong>trovepal.vercel.app</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('social')}
                className="shrink-0 cursor-pointer rounded-xl bg-[#FFA800] px-4 py-2.5 text-xs font-bold text-[#14110A] hover:bg-amber-400"
              >
                Open Social Post Studio →
              </button>
            </section>

            {/* Breakdown Grid: Sender Modes, Note Kinds, and Theme Popularity */}
            <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <div className="rounded-2xl border border-white/12 bg-[#0F1E23] p-5">
                <h2 className="font-mono-tab text-xs font-bold uppercase tracking-wider text-white/65">
                  Sender Mode Split (Real Notes)
                </h2>
                <div className="mt-4 space-y-3">
                  {(
                    [
                      ['Hide Face (No Name)', stats.notes.bySenderMode.anonymous, '#A855F7'],
                      ['Drop Small Clue', stats.notes.bySenderMode.clue, '#FF6B35'],
                      ['Full Chest (Signed)', stats.notes.bySenderMode.signed, '#22C58B'],
                    ] as const
                  ).map(([label, count, color]) => {
                    const pct =
                      stats.notes.totalReal > 0
                        ? Math.round((count / stats.notes.totalReal) * 100)
                        : 0
                    return (
                      <div key={label}>
                        <div className="flex justify-between text-xs font-semibold">
                          <span>{label}</span>
                          <span>
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${Math.max(3, pct)}%`, backgroundColor: color }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-white/12 bg-[#0F1E23] p-5">
                <h2 className="font-mono-tab text-xs font-bold uppercase tracking-wider text-white/65">
                  Note Categories
                </h2>
                <div className="mt-4 space-y-3">
                  {(
                    [
                      ['Good Wishes', stats.notes.byKind.wish, '#3B82F6'],
                      ['Sweet Memories', stats.notes.byKind.memory, '#FFA800'],
                      ['Confession / Gist', stats.notes.byKind.note, '#EC6CA6'],
                    ] as const
                  ).map(([label, count, color]) => {
                    const pct =
                      stats.notes.totalReal > 0
                        ? Math.round((count / stats.notes.totalReal) * 100)
                        : 0
                    return (
                      <div key={label}>
                        <div className="flex justify-between text-xs font-semibold">
                          <span>{label}</span>
                          <span>
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${Math.max(3, pct)}%`, backgroundColor: color }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-white/12 bg-[#0F1E23] p-5">
                <h2 className="font-mono-tab text-xs font-bold uppercase tracking-wider text-white/65">
                  Theme Popularity (Users)
                </h2>
                <div className="mt-4 space-y-3">
                  {(
                    [
                      ['Lanterns', stats.themes.lanterns, '#FF8552'],
                      ['Receipt', stats.themes.receipt, '#FF5C9A'],
                      ['Paper Desk', stats.themes.paper, '#FFB81C'],
                      ['Mixtape', stats.themes.mixtape, '#EC6CA6'],
                    ] as const
                  ).map(([label, count, color]) => {
                    const pct =
                      stats.users.totalReal > 0
                        ? Math.round((count / stats.users.totalReal) * 100)
                        : 0
                    return (
                      <div key={label}>
                        <div className="flex justify-between text-xs font-semibold">
                          <span>{label}</span>
                          <span>
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${Math.max(3, pct)}%`, backgroundColor: color }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </section>

            {/* 14-Day Activity Pulse */}
            {stats.daily.length > 0 && (
              <section className="rounded-2xl border border-white/12 bg-[#0F1E23] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-mono-tab text-xs font-bold uppercase tracking-wider text-white/65">
                    Last 14 Days Activity (UTC)
                  </h2>
                  <div className="flex items-center gap-4 text-[11px] text-white/70">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2.5 rounded-full bg-[#FFA800]" /> Users
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2.5 rounded-full bg-[#EC6CA6]" /> Notes
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2.5 rounded-full bg-[#1DB954]" /> Spotify
                    </span>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-14 items-end gap-1.5 sm:gap-2.5">
                  {stats.daily.map((d) => {
                    const total = d.users + d.notes + d.playlists
                    const hPct = Math.max(6, Math.round((total / maxDailyVal) * 120))
                    return (
                      <div key={d.date} className="flex flex-col items-center gap-1.5">
                        <span className="font-mono-tab text-[10px] text-white/60">
                          {total > 0 ? total : ''}
                        </span>
                        <div
                          title={`${d.date}: ${d.users} users, ${d.notes} notes, ${d.playlists} playlists`}
                          className="flex w-full max-w-[28px] flex-col justify-end overflow-hidden rounded-t-md bg-white/8"
                          style={{ height: '124px' }}
                        >
                          <div
                            style={{ height: `${hPct}px` }}
                            className="flex w-full flex-col overflow-hidden rounded-t-md"
                          >
                            {d.playlists > 0 && (
                              <div
                                style={{ flex: d.playlists }}
                                className="w-full bg-[#1DB954]"
                              />
                            )}
                            {d.notes > 0 && (
                              <div style={{ flex: d.notes }} className="w-full bg-[#EC6CA6]" />
                            )}
                            {d.users > 0 && (
                              <div style={{ flex: d.users }} className="w-full bg-[#FFA800]" />
                            )}
                            {total === 0 && <div className="h-full w-full bg-white/10" />}
                          </div>
                        </div>
                        <span className="font-mono-tab text-[9px] text-white/50">
                          {d.date.slice(5)}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            {/* Recent Claimed Spaces Table (Privacy-safe: counts only, never private note bodies!) */}
            <section className="rounded-2xl border border-white/12 bg-[#0F1E23] p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-mono-tab text-xs font-bold uppercase tracking-wider text-white/65">
                    Latest Claimed User Links ({stats.recentSpaces.length})
                  </h2>
                  <p className="mt-0.5 text-xs text-white/50">
                    Privacy-safe view: shows link counts and theme without exposing private note text.
                  </p>
                </div>
              </div>

              {stats.recentSpaces.length === 0 ? (
                <p className="mt-6 text-sm text-white/60">
                  No real user handles claimed yet — claim your first personal link and share a card from the Social Post Generator!
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 font-mono-tab text-[11px] uppercase text-white/55">
                        <th className="pb-2.5 pr-4">Handle</th>
                        <th className="pb-2.5 pr-4">Name</th>
                        <th className="pb-2.5 pr-4">Theme</th>
                        <th className="pb-2.5 pr-4">Auth</th>
                        <th className="pb-2.5 pr-4 text-right">Notes</th>
                        <th className="pb-2.5 pr-4 text-right">Spotify</th>
                        <th className="pb-2.5 text-right">Claimed</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/8">
                      {stats.recentSpaces.map((sp) => (
                        <tr key={sp.handle} className="hover:bg-white/5">
                          <td className="py-2.5 pr-4 font-mono-tab font-bold text-amber-300">
                            <a
                              href={`/${sp.handle}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 hover:underline"
                            >
                              /{sp.handle}
                              <ExternalLink className="size-3 opacity-65" />
                            </a>
                          </td>
                          <td className="py-2.5 pr-4 font-medium">{sp.displayName}</td>
                          <td className="py-2.5 pr-4 capitalize text-white/75">{sp.theme}</td>
                          <td className="py-2.5 pr-4">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                sp.hasPassword
                                  ? 'bg-emerald-400/15 text-emerald-300'
                                  : 'bg-white/10 text-white/70'
                              }`}
                            >
                              {sp.hasPassword ? 'Password' : 'Quick'}
                            </span>
                          </td>
                          <td className="py-2.5 pr-4 text-right font-mono-tab font-bold">
                            {sp.notesCount}
                          </td>
                          <td className="py-2.5 pr-4 text-right font-mono-tab font-bold text-[#1DB954]">
                            {sp.playlistsCount}
                          </td>
                          <td className="py-2.5 text-right text-white/55">
                            {formatRelativeTime(sp.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : (
          /* SOCIAL POST & TRACTION NUMBERS STUDIO */
          <section className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
            {/* Left Controls + Copy-Ready Platform Captions */}
            <div className="space-y-6 lg:col-span-7">
              <div className="rounded-2xl border border-white/12 bg-[#0F1E23] p-5 sm:p-6">
                <h2 className="font-display text-2xl font-bold">
                  Social Usage Card & Post Generator
                </h2>
                <p className="mt-1 text-xs text-white/70">
                  Exports high-CTR graphics & captions tailored for LinkedIn, Instagram, TikTok, and Facebook pointing to{' '}
                  <strong className="text-amber-300">https://trovepal.vercel.app</strong>.
                </p>

                <div className="mt-5 space-y-4">
                  {/* 1. Card Story Angle */}
                  <div>
                    <label className="block font-mono-tab text-[11px] font-bold uppercase text-white/65">
                      1. Card Angle (What makes people stop scrolling)
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {(
                        [
                          ['traction', 'Live Usage Milestone'],
                          ['psychology', 'Hide Face vs Full Chest %'],
                          ['mixtape', 'Spotify Turntable Stats'],
                          ['vibes', '4 Morphing Worlds Grid'],
                        ] as [AdminCardTemplate, string][]
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setTemplate(id)}
                          className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition-colors ${
                            template === id
                              ? 'border-[#FFA800] bg-[#FFA800] text-[#14110A]'
                              : 'border-white/15 bg-[#081114] text-white/80 hover:border-white/35'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 2. Aspect Ratio */}
                  <div>
                    <label className="block font-mono-tab text-[11px] font-bold uppercase text-white/65">
                      2. Platform Size / Aspect Ratio
                    </label>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {(
                        [
                          ['portrait', '4:5 Feed (1080×1350)', 'Best for IG, LinkedIn & FB'],
                          ['story', '9:16 Vertical (1080×1920)', 'TikTok, Reels & Stories'],
                          ['landscape', '1.91:1 Banner (1200×628)', 'Desktop Link Banner'],
                        ] as [AdminCardRatio, string, string][]
                      ).map(([id, title, sub]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setRatio(id)}
                          className={`cursor-pointer rounded-xl border p-2.5 text-left transition-colors ${
                            ratio === id
                              ? 'border-[#FFA800] bg-[#FFA800]/15 text-white'
                              : 'border-white/15 bg-[#081114] text-white/70 hover:border-white/30'
                          }`}
                        >
                          <span className="block text-xs font-bold">{title}</span>
                          <span className="mt-0.5 block text-[10px] opacity-75">{sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 3. Numbers Source + Optional Custom Headline */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block font-mono-tab text-[11px] font-bold uppercase text-white/65">
                        3. Custom Card Headline (Optional)
                      </label>
                      <input
                        value={customHeadline}
                        onChange={(e) => setCustomHeadline(e.target.value)}
                        placeholder="Auto-generated from live numbers…"
                        className="mt-1.5 h-10 w-full rounded-xl border border-white/15 bg-[#081114] px-3 text-xs outline-none focus:border-amber-400"
                      />
                    </div>
                    <div className="flex items-end pb-1">
                      <label className="flex cursor-pointer items-center gap-2 text-xs text-white/80">
                        <input
                          type="checkbox"
                          checked={includeDemos}
                          onChange={(e) => setIncludeDemos(e.target.checked)}
                          className="accent-amber-400"
                        />
                        Include demo & sample interactions in totals (helpful on Day 1 launch)
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Platform Caption & First-Comment Playbook */}
              {platformCopy && (
                <div className="rounded-2xl border border-white/12 bg-[#0F1E23] p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-tab text-[11px] font-bold uppercase text-white/65">
                      4. Ready-to-Post Copy & First-Comment Strategy
                    </span>
                    <div className="inline-flex rounded-xl border border-white/15 bg-[#081114] p-1">
                      {(
                        [
                          ['linkedin', 'LinkedIn'],
                          ['instagram', 'Instagram'],
                          ['tiktok', 'TikTok'],
                          ['facebook', 'Facebook'],
                        ] as [SocialPlatformId, string][]
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setPlatform(id)}
                          className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-bold ${
                            platform === id
                              ? 'bg-[#FFA800] text-[#14110A]'
                              : 'text-white/70 hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <p className="mt-3 rounded-xl bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
                    <strong>Recommended format:</strong> {platformCopy.bestFormat}
                  </p>

                  <div className="mt-4 space-y-3">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white/75">Post Caption</span>
                        <button
                          type="button"
                          onClick={() => void copyText('caption', platformCopy.caption)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold hover:bg-white/20"
                        >
                          {copiedField === 'caption' ? (
                            <Check className="size-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="size-3.5" />
                          )}
                          {copiedField === 'caption' ? 'Copied!' : 'Copy caption'}
                        </button>
                      </div>
                      <pre className="mt-1.5 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-[#081114] p-3.5 font-sans text-xs leading-relaxed text-white/90">
                        {platformCopy.caption}
                      </pre>
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white/75">
                          First Comment / Bio CTA (Boosts organic reach 2–3× on LinkedIn & FB!)
                        </span>
                        <button
                          type="button"
                          onClick={() => void copyText('comment', platformCopy.firstComment)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold hover:bg-white/20"
                        >
                          {copiedField === 'comment' ? (
                            <Check className="size-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="size-3.5" />
                          )}
                          {copiedField === 'comment' ? 'Copied!' : 'Copy first comment'}
                        </button>
                      </div>
                      <p className="mt-1.5 rounded-xl border border-white/10 bg-[#081114] p-3 text-xs text-emerald-300">
                        {platformCopy.firstComment}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Live Canvas Preview + Export Buttons */}
            <div className="space-y-4 rounded-2xl border border-white/12 bg-[#0F1E23] p-5 lg:sticky lg:top-24 lg:col-span-5">
              <div className="flex items-center justify-between">
                <span className="font-mono-tab text-xs font-bold uppercase text-white/65">
                  Live Card Preview
                </span>
                <span className="font-mono-tab text-[11px] text-amber-300">
                  {ratio === 'story'
                    ? '1080 × 1920'
                    : ratio === 'portrait'
                      ? '1080 × 1350'
                      : '1200 × 628'}
                </span>
              </div>

              <div
                ref={previewWrapRef}
                className="mx-auto max-w-[320px] overflow-hidden rounded-2xl border border-white/15 bg-black/40 shadow-2xl"
              />

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleDownloadCard()}
                  className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#FFA800] px-4 text-xs font-bold text-[#14110A] hover:bg-amber-400 disabled:opacity-50"
                >
                  <Download className="size-4" />
                  Download PNG
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleNativeShareCard()}
                  className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-[#081114] px-4 text-xs font-bold text-white hover:bg-white/10 disabled:opacity-50"
                >
                  <Share2 className="size-4" />
                  Share Card
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
