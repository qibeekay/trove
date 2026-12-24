import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  DEFAULT_MESSAGE_DRAFT,
  DEFAULT_PLAYLIST_DRAFT,
  sanitizeHandle,
} from '../data/catalog'
import type { MessageDraft, PlaylistDraft, WorldId } from '../types/trove'

export const DEMO_HANDLES = new Set(['mara', 'gerald', 'amara', 'devon'])

export function isDemoHandleName(raw?: string | null): boolean {
  if (!raw) return false
  return DEMO_HANDLES.has(sanitizeHandle(raw))
}

function stripDemoKeys(keys: Record<string, string>): Record<string, string> {
  const cleaned: Record<string, string> = {}
  for (const [k, v] of Object.entries(keys)) {
    if (!isDemoHandleName(k) && v) {
      cleaned[k] = v
    }
  }
  return cleaned
}

/**
 * Local storage is strictly limited to:
 * 1. UI preferences (playground world, sound, reduced motion override, playground starred IDs)
 * 2. Visitor drafts per handle
 * 3. Owner session / guest keys for REAL claimed accounts ONLY (never demo accounts!)
 *
 * Ephemeral `demoSession` lives in memory only and is never persisted to localStorage.
 */
interface LocalTroveState {
  playgroundWorld: WorldId
  soundEnabled: boolean
  reducedMotionOverride: boolean
  playgroundFavourites: string[]

  activeHandle: string | null
  guestKeys: Record<string, string>

  // Ephemeral in-memory demo preview session (NEVER persisted to localStorage)
  demoSession: { handle: string; ownerKey: string } | null

  messageDrafts: Record<string, MessageDraft>
  playlistDrafts: Record<string, PlaylistDraft>

  setPlaygroundWorld: (world: WorldId) => void
  setSoundEnabled: (on: boolean) => void
  setReducedMotionOverride: (on: boolean) => void
  togglePlaygroundFavourite: (id: string) => void

  saveGuestKey: (handle: string, ownerKey: string) => void
  setActiveHandle: (handle: string | null) => void
  removeGuestKey: (handle: string) => void
  getGuestKey: (handle?: string | null) => string | null

  startDemoSession: (handle: string, ownerKey: string) => void
  clearDemoSession: () => void

  getMessageDraft: (handle: string) => MessageDraft
  updateMessageDraft: (handle: string, patch: Partial<MessageDraft>) => void
  clearMessageDraft: (handle: string) => void

  getPlaylistDraft: (handle: string) => PlaylistDraft
  updatePlaylistDraft: (handle: string, patch: Partial<PlaylistDraft>) => void
  clearPlaylistDraft: (handle: string) => void
}

export const useLocalTroveStore = create<LocalTroveState>()(
  persist(
    (set, get) => ({
      playgroundWorld: 'lanterns',
      soundEnabled: true,
      reducedMotionOverride: false,
      playgroundFavourites: ['priya', 'august'],

      activeHandle: null,
      guestKeys: {},
      demoSession: null,

      messageDrafts: {},
      playlistDrafts: {},

      setPlaygroundWorld: (playgroundWorld) => set({ playgroundWorld }),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setReducedMotionOverride: (reducedMotionOverride) => set({ reducedMotionOverride }),

      togglePlaygroundFavourite: (id) =>
        set((s) => ({
          playgroundFavourites: s.playgroundFavourites.includes(id)
            ? s.playgroundFavourites.filter((x) => x !== id)
            : [...s.playgroundFavourites, id],
        })),

      saveGuestKey: (handle, ownerKey) => {
        const h = sanitizeHandle(handle)
        if (!h || !ownerKey) return
        // Never persist demo handles as the user's real account
        if (isDemoHandleName(h)) {
          set({ demoSession: { handle: h, ownerKey } })
          return
        }
        set((s) => ({
          demoSession: null,
          activeHandle: h,
          guestKeys: { ...stripDemoKeys(s.guestKeys), [h]: ownerKey },
        }))
      },

      setActiveHandle: (handle) => {
        const clean = handle ? sanitizeHandle(handle) : null
        set({ activeHandle: clean && !isDemoHandleName(clean) ? clean : null })
      },

      removeGuestKey: (handle) => {
        const h = sanitizeHandle(handle)
        set((s) => {
          const next = stripDemoKeys(s.guestKeys)
          delete next[h]
          const remaining = Object.keys(next)
          return {
            guestKeys: next,
            activeHandle: s.activeHandle === h ? (remaining[0] ?? null) : s.activeHandle,
          }
        })
      },

      getGuestKey: (handle) => {
        if (!handle) return null
        const h = sanitizeHandle(handle)
        if (isDemoHandleName(h)) return null
        return get().guestKeys[h] ?? null
      },

      startDemoSession: (handle, ownerKey) => {
        const h = sanitizeHandle(handle)
        if (!h || !ownerKey) return
        set({ demoSession: { handle: h, ownerKey } })
      },

      clearDemoSession: () => set({ demoSession: null }),

      getMessageDraft: (handle) => {
        const h = sanitizeHandle(handle)
        return get().messageDrafts[h] ?? DEFAULT_MESSAGE_DRAFT
      },

      updateMessageDraft: (handle, patch) => {
        const h = sanitizeHandle(handle)
        set((s) => {
          const prev = s.messageDrafts[h] ?? DEFAULT_MESSAGE_DRAFT
          return {
            messageDrafts: {
              ...s.messageDrafts,
              [h]: { ...prev, ...patch },
            },
          }
        })
      },

      clearMessageDraft: (handle) => {
        const h = sanitizeHandle(handle)
        set((s) => {
          const next = { ...s.messageDrafts }
          delete next[h]
          return { messageDrafts: next }
        })
      },

      getPlaylistDraft: (handle) => {
        const h = sanitizeHandle(handle)
        return get().playlistDrafts[h] ?? DEFAULT_PLAYLIST_DRAFT
      },

      updatePlaylistDraft: (handle, patch) => {
        const h = sanitizeHandle(handle)
        set((s) => {
          const prev = s.playlistDrafts[h] ?? DEFAULT_PLAYLIST_DRAFT
          return {
            playlistDrafts: {
              ...s.playlistDrafts,
              [h]: { ...prev, ...patch },
            },
          }
        })
      },

      clearPlaylistDraft: (handle) => {
        const h = sanitizeHandle(handle)
        set((s) => {
          const next = { ...s.playlistDrafts }
          delete next[h]
          return { playlistDrafts: next }
        })
      },
    }),
    {
      name: 'trove-client-prefs-v1',
      partialize: (state) => ({
        playgroundWorld: state.playgroundWorld,
        soundEnabled: state.soundEnabled,
        reducedMotionOverride: state.reducedMotionOverride,
        playgroundFavourites: state.playgroundFavourites,
        activeHandle: isDemoHandleName(state.activeHandle) ? null : state.activeHandle,
        guestKeys: stripDemoKeys(state.guestKeys),
        messageDrafts: state.messageDrafts,
        playlistDrafts: state.playlistDrafts,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<LocalTroveState>
        const cleanedKeys = stripDemoKeys(p.guestKeys ?? {})
        const rawActive = p.activeHandle ?? null
        const validActive =
          rawActive && !isDemoHandleName(rawActive) && cleanedKeys[rawActive]
            ? rawActive
            : (Object.keys(cleanedKeys)[0] ?? null)
        return {
          ...current,
          ...p,
          guestKeys: cleanedKeys,
          activeHandle: validActive,
          demoSession: null,
        }
      },
    }
  )
)
