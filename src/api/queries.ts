import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { parseSpotifyUrlClient, sanitizeHandle } from '../data/catalog'
import type { InboxData, MessageDraft, PlaylistDraft, SpacePublic, WorldId } from '../types/trove'
import { troveApi } from './client'

export const troveKeys = {
  handleCheck: (h: string) => ['handle-check', sanitizeHandle(h)] as const,
  space: (h: string) => ['space', sanitizeHandle(h)] as const,
  inbox: (h: string) => ['inbox', sanitizeHandle(h)] as const,
  spotify: (url: string) => ['spotify-oembed', url.trim()] as const,
}

export function useHandleCheckQuery(rawHandle: string) {
  const clean = sanitizeHandle(rawHandle)
  return useQuery({
    queryKey: troveKeys.handleCheck(clean),
    queryFn: () => troveApi.checkHandle(clean),
    enabled: clean.length >= 3,
    staleTime: 10_000,
  })
}

export function useSpacePublicQuery(rawHandle: string) {
  const clean = sanitizeHandle(rawHandle)
  return useQuery({
    queryKey: troveKeys.space(clean),
    queryFn: () => troveApi.getSpacePublic(clean),
    enabled: clean.length >= 2,
    retry: false,
  })
}

export function useInboxQuery(rawHandle: string | null, ownerKey: string | null) {
  const clean = rawHandle ? sanitizeHandle(rawHandle) : ''
  return useQuery({
    queryKey: troveKeys.inbox(clean),
    queryFn: () => troveApi.getInbox(clean, ownerKey!),
    enabled: Boolean(clean && ownerKey),
    refetchInterval: 25_000,
    retry: false,
  })
}

export function useSpotifyResolveQuery(rawUrl: string) {
  const parsed = parseSpotifyUrlClient(rawUrl)
  return useQuery({
    queryKey: troveKeys.spotify(parsed?.canonicalUrl ?? ''),
    queryFn: () => troveApi.resolveSpotify(parsed!.canonicalUrl),
    enabled: Boolean(parsed),
    staleTime: 5 * 60_000,
    retry: false,
  })
}

export function useClaimSpaceMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (params: {
      handle: string
      displayName?: string
      theme: WorldId
      password?: string
      email?: string
    }) => troveApi.claimSpace(params),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: troveKeys.handleCheck(res.space.handle) })
      void qc.invalidateQueries({ queryKey: troveKeys.space(res.space.handle) })
      void qc.invalidateQueries({ queryKey: troveKeys.inbox(res.space.handle) })
    },
  })
}

export function useLoginMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (params: { handle: string; password: string }) =>
      troveApi.loginWithPassword(params),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: troveKeys.space(res.space.handle) })
      void qc.invalidateQueries({ queryKey: troveKeys.inbox(res.space.handle) })
    },
  })
}

export function useDemoAccessMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (handle: string) => troveApi.accessDemo(handle),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: troveKeys.inbox(res.space.handle) })
    },
  })
}

export function useUpdateSpaceMutation(handle: string, ownerKey: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch: {
      displayName?: string
      theme?: WorldId
      signedOnly?: boolean
      email?: string
      password?: string
    }) => troveApi.updateSpace(handle, ownerKey, patch),
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: troveKeys.inbox(handle) })
      await qc.cancelQueries({ queryKey: troveKeys.space(handle) })

      const prevInbox = qc.getQueryData<InboxData>(troveKeys.inbox(handle))
      const prevSpace = qc.getQueryData<SpacePublic>(troveKeys.space(handle))

      if (prevInbox) {
        qc.setQueryData<InboxData>(troveKeys.inbox(handle), {
          ...prevInbox,
          space: {
            ...prevInbox.space,
            ...(patch.displayName !== undefined ? { displayName: patch.displayName } : {}),
            ...(patch.theme !== undefined ? { theme: patch.theme } : {}),
            ...(patch.signedOnly !== undefined ? { signedOnly: patch.signedOnly } : {}),
          },
        })
      }
      if (prevSpace) {
        qc.setQueryData<SpacePublic>(troveKeys.space(handle), {
          ...prevSpace,
          ...(patch.displayName !== undefined ? { displayName: patch.displayName } : {}),
          ...(patch.theme !== undefined ? { theme: patch.theme } : {}),
          ...(patch.signedOnly !== undefined ? { signedOnly: patch.signedOnly } : {}),
        })
      }
      return { prevInbox, prevSpace }
    },
    onError: (_err, _patch, context) => {
      if (context?.prevInbox) {
        qc.setQueryData(troveKeys.inbox(handle), context.prevInbox)
      }
      if (context?.prevSpace) {
        qc.setQueryData(troveKeys.space(handle), context.prevSpace)
      }
    },
    onSuccess: (updatedSpace) => {
      qc.setQueryData<SpacePublic>(troveKeys.space(handle), updatedSpace)
      qc.setQueryData<InboxData | undefined>(troveKeys.inbox(handle), (old) =>
        old ? { ...old, space: updatedSpace } : old
      )
    },
  })
}

export function useCreateMessageMutation(handle: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (draft: MessageDraft) => troveApi.createMessage(handle, draft),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: troveKeys.space(handle) })
      void qc.invalidateQueries({ queryKey: troveKeys.inbox(handle) })
    },
  })
}

export function useCreatePlaylistMutation(handle: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (draft: PlaylistDraft) => troveApi.createPlaylist(handle, draft),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: troveKeys.space(handle) })
      void qc.invalidateQueries({ queryKey: troveKeys.inbox(handle) })
    },
  })
}

export function useInboxMutations(handle: string, ownerKey: string) {
  const qc = useQueryClient()
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: troveKeys.inbox(handle) })
    void qc.invalidateQueries({ queryKey: troveKeys.space(handle) })
  }

  const patchMessage = useMutation({
    mutationFn: (args: {
      id: string
      patch: {
        opened?: boolean
        clueRevealed?: boolean
        keptClose?: boolean
        pinned?: boolean
        archived?: boolean
        reactDelta?: number
      }
    }) => troveApi.patchMessage(handle, ownerKey, args.id, args.patch),
    onSuccess: invalidate,
  })

  const deleteMessage = useMutation({
    mutationFn: (id: string) => troveApi.deleteMessage(handle, ownerKey, id),
    onSuccess: invalidate,
  })

  const reportMessage = useMutation({
    mutationFn: (args: { id: string; reason: string }) =>
      troveApi.reportMessage(handle, ownerKey, args.id, args.reason),
    onSuccess: invalidate,
  })

  const likePlaylist = useMutation({
    mutationFn: (id: string) => troveApi.likePlaylist(handle, ownerKey, id),
    onSuccess: invalidate,
  })

  const deletePlaylist = useMutation({
    mutationFn: (id: string) => troveApi.deletePlaylist(handle, ownerKey, id),
    onSuccess: invalidate,
  })

  const reportPlaylist = useMutation({
    mutationFn: (args: { id: string; reason: string }) =>
      troveApi.reportPlaylist(handle, ownerKey, args.id, args.reason),
    onSuccess: invalidate,
  })

  const seedSample = useMutation({
    mutationFn: () => troveApi.seedSample(handle, ownerKey),
    onSuccess: invalidate,
  })

  return {
    patchMessage,
    deleteMessage,
    reportMessage,
    likePlaylist,
    deletePlaylist,
    reportPlaylist,
    seedSample,
  }
}
