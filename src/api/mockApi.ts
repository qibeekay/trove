import {
  parseSpotifyUrlClient,
  SAMPLE_MESSAGES,
  SAMPLE_PLAYLISTS,
  sanitizeHandle,
} from '../data/catalog'
import type {
  ActivityCounts,
  ClaimResult,
  HandleCheckResult,
  InboxData,
  MessageDraft,
  PlaylistDraft,
  PlaylistDrop,
  SpaceOwner,
  SpacePublic,
  SpotifyMeta,
  TroveMessage,
  WorldId,
} from '../types/trove'
import type { TroveApi } from './client'

const RESERVED = new Set([
  'claim',
  'recover',
  'inbox',
  'share',
  'story',
  'api',
  'og',
  'assets',
  'admin',
  'login',
  'auth',
  'settings',
  'about',
  'privacy',
  'terms',
])

interface StoredSpace {
  handle: string
  displayName: string
  theme: WorldId
  ownerKey: string
  password: string
  email: string
  signedOnly: boolean
  isDemo: boolean
  createdAt: number
  messages: TroveMessage[]
  playlists: PlaylistDrop[]
}

function computeActivity(sp: StoredSpace): ActivityCounts {
  const visible = sp.messages.filter((m) => !m.archived)
  return {
    total: visible.length,
    unopened: visible.filter((m) => !m.opened).length,
    memories: visible.filter((m) => m.kind === 'memory').length,
    wishes: visible.filter((m) => m.kind === 'wish').length,
    notes: visible.filter((m) => m.kind === 'note').length,
    playlists: sp.playlists.length,
  }
}

function toOwner(sp: StoredSpace): SpaceOwner {
  return {
    handle: sp.handle,
    displayName: sp.displayName,
    theme: sp.theme,
    signedOnly: sp.signedOnly,
    activity: computeActivity(sp),
    isDemo: sp.isDemo,
    createdAt: sp.createdAt,
    email: sp.email || undefined,
    hasEmail: Boolean(sp.email),
    hasPassword: Boolean(sp.password),
  }
}

function toPublic(sp: StoredSpace): SpacePublic {
  return {
    handle: sp.handle,
    displayName: sp.displayName,
    theme: sp.theme,
    signedOnly: sp.signedOnly,
    activity: computeActivity(sp),
    isDemo: sp.isDemo,
    createdAt: sp.createdAt,
  }
}

export function createMockTroveApi(): TroveApi {
  const spaces = new Map<string, StoredSpace>()

  const demos: [string, string, WorldId][] = [
    ['mara', 'Mara', 'lanterns'],
    ['gerald', 'Gerald', 'receipt'],
    ['amara', 'Amara', 'paper'],
    ['devon', 'Devon', 'mixtape'],
  ]

  for (const [handle, displayName, theme] of demos) {
    spaces.set(handle, {
      handle,
      displayName,
      theme,
      ownerKey: `demo-key-${handle}`,
      password: '',
      email: '',
      signedOnly: false,
      isDemo: true,
      createdAt: Date.now() - 86400000,
      messages: SAMPLE_MESSAGES.map((m) => ({ ...m, id: `seed_${handle}_${m.id}`, handle })),
      playlists: SAMPLE_PLAYLISTS.map((p) => ({ ...p, id: `seed_${handle}_${p.id}`, handle })),
    })
  }

  const suggest = (base: string) =>
    [`hey${base}`, `${base}-sky`, `${base}-trove`, `${base}-box`]
      .map(sanitizeHandle)
      .filter((c) => c.length >= 3 && !RESERVED.has(c) && !spaces.has(c))
      .slice(0, 3)

  const requireOwner = (handle: string, ownerKey: string): StoredSpace => {
    const sp = spaces.get(sanitizeHandle(handle))
    if (!sp) throw new Error('Link not found')
    if (sp.ownerKey !== ownerKey) throw new Error('Invalid owner recovery key')
    return sp
  }

  return {
    async checkHandle(raw: string): Promise<HandleCheckResult> {
      const handle = sanitizeHandle(raw)
      if (handle.length < 3) return { handle, status: 'short', suggestions: [] }
      if (RESERVED.has(handle)) return { handle, status: 'reserved', suggestions: suggest(handle) }
      const existing = spaces.get(handle)
      if (!existing) return { handle, status: 'free', suggestions: [] }
      return { handle, status: 'taken', isDemo: existing.isDemo, suggestions: suggest(handle) }
    },

    async claimSpace(params): Promise<ClaimResult> {
      const handle = sanitizeHandle(params.handle)
      if (handle.length < 3) throw new Error('Handle must be at least 3 characters')
      if (RESERVED.has(handle) || spaces.has(handle)) throw new Error('Handle already claimed')
      const rawPass = (params.password ?? '').trim()
      if (rawPass && rawPass.length < 4) {
        throw new Error('Password must be at least 4 characters')
      }
      const ownerKey = `trv_mock_${Math.random().toString(36).slice(2, 14)}`
      const sp: StoredSpace = {
        handle,
        displayName:
          params.displayName?.trim() || handle.charAt(0).toUpperCase() + handle.slice(1),
        theme: params.theme,
        ownerKey,
        password: rawPass,
        email: params.email?.trim() ?? '',
        signedOnly: false,
        isDemo: false,
        createdAt: Date.now(),
        messages: [],
        playlists: [],
      }
      spaces.set(handle, sp)
      return {
        space: toOwner(sp),
        ownerKey,
        recoveryPath: `/recover?handle=${handle}&key=${ownerKey}`,
      }
    },

    async loginWithPassword({ handle: rawH, password }): Promise<ClaimResult> {
      const handle = sanitizeHandle(rawH)
      const sp = spaces.get(handle)
      if (!sp) throw new Error('Username not found — check spelling or claim it first')
      if (!sp.password) {
        throw new Error(
          'This link was opened without a password — use your private recovery link instead'
        )
      }
      if (sp.password !== password.trim()) {
        throw new Error('Wrong password — try again.')
      }
      return {
        space: toOwner(sp),
        ownerKey: sp.ownerKey,
        recoveryPath: `/recover?handle=${handle}&key=${sp.ownerKey}`,
      }
    },

    async getSpacePublic(rawHandle: string): Promise<SpacePublic> {
      const sp = spaces.get(sanitizeHandle(rawHandle))
      if (!sp) throw new Error('Link not claimed yet')
      return toPublic(sp)
    },

    async verifyOwner(handle: string, ownerKey: string) {
      const sp = requireOwner(handle, ownerKey)
      return { space: toOwner(sp), ownerKey }
    },

    async accessDemo(handle: string): Promise<ClaimResult> {
      const sp = spaces.get(sanitizeHandle(handle))
      if (!sp || !sp.isDemo) throw new Error('Not a demo profile')
      return {
        space: toOwner(sp),
        ownerKey: sp.ownerKey,
        recoveryPath: `/recover?handle=${sp.handle}&key=${sp.ownerKey}`,
      }
    },

    async updateSpace(handle, ownerKey, patch): Promise<SpaceOwner> {
      const sp = requireOwner(handle, ownerKey)
      if (patch.displayName !== undefined) {
        sp.displayName = patch.displayName.trim() || sp.displayName
      }
      if (patch.theme !== undefined) sp.theme = patch.theme
      if (patch.signedOnly !== undefined) sp.signedOnly = patch.signedOnly
      if (patch.email !== undefined) sp.email = patch.email.trim()
      if (patch.password !== undefined && patch.password.trim().length >= 4) {
        sp.password = patch.password.trim()
      }
      return toOwner(sp)
    },

    async seedSample(handle, ownerKey): Promise<InboxData> {
      const sp = requireOwner(handle, ownerKey)
      if (sp.messages.length === 0) {
        sp.messages = SAMPLE_MESSAGES.map((m) => ({
          ...m,
          id: `seed_${sp.handle}_${m.id}`,
          handle: sp.handle,
        }))
      }
      if (sp.playlists.length === 0) {
        sp.playlists = SAMPLE_PLAYLISTS.map((p) => ({
          ...p,
          id: `seed_${sp.handle}_${p.id}`,
          handle: sp.handle,
        }))
      }
      return {
        space: toOwner(sp),
        messages: sp.messages.filter((m) => !m.archived),
        archived: sp.messages.filter((m) => m.archived),
        playlists: [...sp.playlists],
      }
    },

    async getInbox(handle, ownerKey): Promise<InboxData> {
      const sp = requireOwner(handle, ownerKey)
      const sorted = [...sp.messages].sort(
        (a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt
      )
      return {
        space: toOwner(sp),
        messages: sorted.filter((m) => !m.archived),
        archived: sorted.filter((m) => m.archived),
        playlists: [...sp.playlists].sort((a, b) => b.createdAt - a.createdAt),
      }
    },

    async createMessage(handle: string, draft: MessageDraft): Promise<TroveMessage> {
      const sp = spaces.get(sanitizeHandle(handle))
      if (!sp) throw new Error('Link not found')
      const body = draft.body.trim()
      if (body.length < 2) throw new Error('Write at least a couple words first')
      if (sp.signedOnly && draft.senderMode !== 'signed') {
        throw new Error('This link only accepts signed notes')
      }
      const msg: TroveMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        handle: sp.handle,
        kind: draft.kind,
        body: body.slice(0, 500),
        senderMode: draft.senderMode,
        senderName: draft.senderMode === 'signed' ? draft.senderName.trim() : undefined,
        cluePrompt: draft.senderMode === 'clue' ? draft.cluePrompt : undefined,
        clueText: draft.senderMode === 'clue' ? draft.clueText.trim() : undefined,
        variant: draft.variant,
        doodle: draft.doodle,
        songTitle: draft.songTitle.trim() || undefined,
        opened: false,
        clueRevealed: false,
        keptClose: false,
        pinned: false,
        archived: false,
        reactions: 1,
        createdAt: Date.now(),
      }
      sp.messages.unshift(msg)
      return msg
    },

    async patchMessage(handle, ownerKey, id, patch): Promise<void> {
      const sp = requireOwner(handle, ownerKey)
      const target = sp.messages.find((m) => m.id === id)
      if (!target) return
      if (patch.opened !== undefined) target.opened = patch.opened
      if (patch.clueRevealed !== undefined) target.clueRevealed = patch.clueRevealed
      if (patch.keptClose !== undefined) target.keptClose = patch.keptClose
      if (patch.pinned !== undefined) target.pinned = patch.pinned
      if (patch.archived !== undefined) target.archived = patch.archived
      if (patch.reactDelta) target.reactions = Math.max(0, target.reactions + patch.reactDelta)
    },

    async deleteMessage(handle, ownerKey, id): Promise<void> {
      const sp = requireOwner(handle, ownerKey)
      sp.messages = sp.messages.filter((m) => m.id !== id)
    },

    async reportMessage(handle, ownerKey, id): Promise<void> {
      const sp = requireOwner(handle, ownerKey)
      sp.messages = sp.messages.filter((m) => m.id !== id)
    },

    async createPlaylist(handle: string, draft: PlaylistDraft): Promise<PlaylistDrop> {
      const sp = spaces.get(sanitizeHandle(handle))
      if (!sp) throw new Error('Link not found')
      const parsed = parseSpotifyUrlClient(draft.spotifyUrl)
      if (!parsed) throw new Error('Paste a valid Spotify playlist, album, or track URL')
      const pl: PlaylistDrop = {
        id: `pl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        handle: sp.handle,
        title: draft.title.trim() || 'Soundtrack Drop',
        spotifyUrl: parsed.canonicalUrl,
        spotifyKind: parsed.spotifyKind,
        spotifyId: parsed.spotifyId,
        embedUrl: parsed.embedUrl,
        thumbnailUrl: draft.thumbnailUrl || undefined,
        note: draft.note.trim() || 'Queued up for your rotation.',
        vibe: draft.vibe || 'Good vibes only',
        trackCount: draft.trackCount || 12,
        senderMode: draft.senderMode,
        senderName:
          draft.senderMode === 'signed' ? draft.senderName.trim() || 'A friend' : undefined,
        clueText: draft.senderMode === 'clue' ? draft.clueText.trim() : undefined,
        variant: draft.variant,
        likes: 1,
        createdAt: Date.now(),
      }
      sp.playlists.unshift(pl)
      return pl
    },

    async likePlaylist(handle, ownerKey, id): Promise<void> {
      const sp = requireOwner(handle, ownerKey)
      const pl = sp.playlists.find((p) => p.id === id)
      if (pl) pl.likes += 1
    },

    async deletePlaylist(handle, ownerKey, id): Promise<void> {
      const sp = requireOwner(handle, ownerKey)
      sp.playlists = sp.playlists.filter((p) => p.id !== id)
    },

    async reportPlaylist(handle, ownerKey, id): Promise<void> {
      const sp = requireOwner(handle, ownerKey)
      sp.playlists = sp.playlists.filter((p) => p.id !== id)
    },

    async resolveSpotify(rawUrl: string): Promise<SpotifyMeta> {
      const parsed = parseSpotifyUrlClient(rawUrl)
      if (!parsed) throw new Error('Unrecognized Spotify URL')
      return parsed
    },

    async getAdminStats(): Promise<import('../types/trove').AdminStatsData> {
      const all = [...spaces.values()]
      const real = all.filter((s) => !s.isDemo)
      const realMsgs = real.flatMap((s) => s.messages)
      const realPls = real.flatMap((s) => s.playlists)
      return {
        generatedAt: Date.now(),
        users: {
          totalReal: real.length,
          demoCount: all.length - real.length,
          last24h: real.length,
          last7d: real.length,
          withPassword: real.filter((s) => Boolean(s.password)).length,
          quickOnly: real.filter((s) => !s.password).length,
        },
        notes: {
          totalReal: realMsgs.length,
          includingDemos: all.reduce((n, s) => n + s.messages.length, 0),
          last24h: realMsgs.length,
          last7d: realMsgs.length,
          openedReal: realMsgs.filter((m) => m.opened).length,
          cluesRevealedReal: realMsgs.filter((m) => m.clueRevealed).length,
          reportedTotal: 0,
          byKind: {
            wish: realMsgs.filter((m) => m.kind === 'wish').length,
            memory: realMsgs.filter((m) => m.kind === 'memory').length,
            note: realMsgs.filter((m) => m.kind === 'note').length,
          },
          bySenderMode: {
            anonymous: realMsgs.filter((m) => m.senderMode === 'anonymous').length,
            clue: realMsgs.filter((m) => m.senderMode === 'clue').length,
            signed: realMsgs.filter((m) => m.senderMode === 'signed').length,
          },
        },
        playlists: {
          totalReal: realPls.length,
          includingDemos: all.reduce((n, s) => n + s.playlists.length, 0),
          last24h: realPls.length,
          last7d: realPls.length,
          totalLikesReal: realPls.reduce((n, p) => n + p.likes, 0),
        },
        themes: {
          lanterns: real.filter((s) => s.theme === 'lanterns').length,
          receipt: real.filter((s) => s.theme === 'receipt').length,
          paper: real.filter((s) => s.theme === 'paper').length,
          mixtape: real.filter((s) => s.theme === 'mixtape').length,
        },
        daily: [],
        recentSpaces: real.slice(0, 25).map((s) => ({
          handle: s.handle,
          displayName: s.displayName,
          theme: s.theme,
          hasPassword: Boolean(s.password),
          notesCount: s.messages.length,
          unopenedCount: s.messages.filter((m) => !m.opened).length,
          playlistsCount: s.playlists.length,
          createdAt: s.createdAt,
        })),
      }
    },
  }
}
