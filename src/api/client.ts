import type {
  AdminStatsData,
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
import { createMockTroveApi } from './mockApi'

export interface TroveApi {
  checkHandle(handle: string): Promise<HandleCheckResult>
  claimSpace(params: {
    handle: string
    displayName?: string
    theme: WorldId
    password?: string
    email?: string
  }): Promise<ClaimResult>
  loginWithPassword(params: { handle: string; password: string }): Promise<ClaimResult>
  getSpacePublic(handle: string): Promise<SpacePublic>
  verifyOwner(
    handle: string,
    ownerKey: string
  ): Promise<{ space: SpaceOwner; ownerKey: string }>
  accessDemo(handle: string): Promise<ClaimResult>
  updateSpace(
    handle: string,
    ownerKey: string,
    patch: {
      displayName?: string
      theme?: WorldId
      signedOnly?: boolean
      email?: string
      password?: string
    }
  ): Promise<SpaceOwner>
  seedSample(handle: string, ownerKey: string): Promise<InboxData>

  getInbox(handle: string, ownerKey: string): Promise<InboxData>
  createMessage(handle: string, draft: MessageDraft): Promise<TroveMessage>
  patchMessage(
    handle: string,
    ownerKey: string,
    id: string,
    patch: {
      opened?: boolean
      clueRevealed?: boolean
      keptClose?: boolean
      pinned?: boolean
      archived?: boolean
      reactDelta?: number
    }
  ): Promise<void>
  deleteMessage(handle: string, ownerKey: string, id: string): Promise<void>
  reportMessage(handle: string, ownerKey: string, id: string, reason: string): Promise<void>

  createPlaylist(handle: string, draft: PlaylistDraft): Promise<PlaylistDrop>
  likePlaylist(handle: string, ownerKey: string, id: string): Promise<void>
  deletePlaylist(handle: string, ownerKey: string, id: string): Promise<void>
  reportPlaylist(handle: string, ownerKey: string, id: string, reason: string): Promise<void>

  resolveSpotify(url: string): Promise<SpotifyMeta>
  getAdminStats(adminSecret: string): Promise<AdminStatsData>
}

export class ApiHttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api/v1'
const FORCE_MOCK = import.meta.env.VITE_API_MODE === 'mock'

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  ownerKey?: string
): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (ownerKey) {
    headers.set('Authorization', `Bearer ${ownerKey}`)
  }
  const resp = await fetch(`${BASE}${path}`, { ...options, headers })
  const data = (await resp.json().catch(() => ({}))) as { error?: string } & T
  if (!resp.ok) {
    throw new ApiHttpError(resp.status, data.error || `Request failed (${resp.status})`)
  }
  return data
}

const httpApi: TroveApi = {
  checkHandle: (h) => requestJson(`/handles/${encodeURIComponent(h)}/check`),
  claimSpace: (params) =>
    requestJson('/spaces', { method: 'POST', body: JSON.stringify(params) }),
  loginWithPassword: (params) =>
    requestJson('/auth/login', { method: 'POST', body: JSON.stringify(params) }),
  getSpacePublic: (h) => requestJson(`/spaces/${encodeURIComponent(h)}`),
  verifyOwner: (h, ownerKey) =>
    requestJson(
      `/spaces/${encodeURIComponent(h)}/verify`,
      { method: 'POST', body: JSON.stringify({ key: ownerKey }) },
      ownerKey
    ),
  accessDemo: (h) =>
    requestJson(`/spaces/${encodeURIComponent(h)}/demo-access`, { method: 'POST' }),
  updateSpace: (h, ownerKey, patch) =>
    requestJson(
      `/spaces/${encodeURIComponent(h)}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      ownerKey
    ),
  seedSample: (h, ownerKey) =>
    requestJson(`/spaces/${encodeURIComponent(h)}/seed`, { method: 'POST' }, ownerKey),

  getInbox: (h, ownerKey) =>
    requestJson(`/spaces/${encodeURIComponent(h)}/inbox`, {}, ownerKey),
  createMessage: (h, draft) =>
    requestJson(`/spaces/${encodeURIComponent(h)}/messages`, {
      method: 'POST',
      body: JSON.stringify(draft),
    }),
  patchMessage: async (h, ownerKey, id, patch) => {
    await requestJson(
      `/spaces/${encodeURIComponent(h)}/messages/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      ownerKey
    )
  },
  deleteMessage: async (h, ownerKey, id) => {
    await requestJson(
      `/spaces/${encodeURIComponent(h)}/messages/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      ownerKey
    )
  },
  reportMessage: async (h, ownerKey, id, reason) => {
    await requestJson(
      `/spaces/${encodeURIComponent(h)}/messages/${encodeURIComponent(id)}/report`,
      { method: 'POST', body: JSON.stringify({ reason }) },
      ownerKey
    )
  },

  createPlaylist: (h, draft) =>
    requestJson(`/spaces/${encodeURIComponent(h)}/playlists`, {
      method: 'POST',
      body: JSON.stringify(draft),
    }),
  likePlaylist: async (h, ownerKey, id) => {
    await requestJson(
      `/spaces/${encodeURIComponent(h)}/playlists/${encodeURIComponent(id)}/like`,
      { method: 'POST' },
      ownerKey
    )
  },
  deletePlaylist: async (h, ownerKey, id) => {
    await requestJson(
      `/spaces/${encodeURIComponent(h)}/playlists/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      ownerKey
    )
  },
  reportPlaylist: async (h, ownerKey, id, reason) => {
    await requestJson(
      `/spaces/${encodeURIComponent(h)}/playlists/${encodeURIComponent(id)}/report`,
      { method: 'POST', body: JSON.stringify({ reason }) },
      ownerKey
    )
  },

  resolveSpotify: (url) =>
    requestJson(`/spotify/oembed?url=${encodeURIComponent(url)}`),
  getAdminStats: (adminSecret) =>
    requestJson('/admin/stats', {}, adminSecret),
}

const mockApi = createMockTroveApi()

function withMockFallback<K extends keyof TroveApi>(method: K): TroveApi[K] {
  return (async (...args: Parameters<TroveApi[K]>) => {
    if (FORCE_MOCK) {
      // @ts-expect-error tuple forwarding
      return mockApi[method](...args)
    }
    try {
      // @ts-expect-error tuple forwarding
      return await httpApi[method](...args)
    } catch (err) {
      // Fall back to the in-memory mock ONLY if the Go server is unreachable (network / proxy 502/504)
      if (err instanceof ApiHttpError && err.status < 500) {
        throw err
      }
      // @ts-expect-error tuple forwarding
      return mockApi[method](...args)
    }
  }) as TroveApi[K]
}

export const troveApi: TroveApi = {
  checkHandle: withMockFallback('checkHandle'),
  claimSpace: withMockFallback('claimSpace'),
  loginWithPassword: withMockFallback('loginWithPassword'),
  getSpacePublic: withMockFallback('getSpacePublic'),
  verifyOwner: withMockFallback('verifyOwner'),
  accessDemo: withMockFallback('accessDemo'),
  updateSpace: withMockFallback('updateSpace'),
  seedSample: withMockFallback('seedSample'),
  getInbox: withMockFallback('getInbox'),
  createMessage: withMockFallback('createMessage'),
  patchMessage: withMockFallback('patchMessage'),
  deleteMessage: withMockFallback('deleteMessage'),
  reportMessage: withMockFallback('reportMessage'),
  createPlaylist: withMockFallback('createPlaylist'),
  likePlaylist: withMockFallback('likePlaylist'),
  deletePlaylist: withMockFallback('deletePlaylist'),
  reportPlaylist: withMockFallback('reportPlaylist'),
  resolveSpotify: withMockFallback('resolveSpotify'),
  getAdminStats: async (adminSecret: string) => {
    if (FORCE_MOCK) return mockApi.getAdminStats(adminSecret)
    return httpApi.getAdminStats(adminSecret)
  },
}
