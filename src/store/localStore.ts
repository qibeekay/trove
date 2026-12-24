import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  DEFAULT_MESSAGE_DRAFT,
  DEFAULT_PLAYLIST_DRAFT,
  sanitizeHandle,
} from '../data/catalog'
import type { MessageDraft, PlaylistDraft, WorldId } from '../types/trove'

/**
 * Local storage is strictly limited to:
 * 1. UI preferences (playground world, sound, reduced motion override, playground starred IDs)
 * 2. Visitor drafts per handle
 * 3. Guest owner private keys per handle
 *
 * All spaces, messages, and playlists live on the Go + SQLite server via TanStack Query.
 */
interface LocalTroveState {
  playgroundWorld: WorldId
  soundEnabled: boolean
  reducedMotionOverride: boolean
  playgroundFavourites: string[]

  activeHandle: string | null
  guestKeys: Record<string, string>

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
        set((s) => ({
          activeHandle: h,
          guestKeys: { ...s.guestKeys, [h]: ownerKey },
        }))
      },

      setActiveHandle: (handle) => {
        set({ activeHandle: handle ? sanitizeHandle(handle) : null })
      },

      removeGuestKey: (handle) => {
        const h = sanitizeHandle(handle)
        set((s) => {
          const next = { ...s.guestKeys }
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
        return get().guestKeys[sanitizeHandle(handle)] ?? null
      },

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
    }
  )
)
