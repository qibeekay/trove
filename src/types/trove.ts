import type { ComponentType } from 'react'

export type WorldId = 'lanterns' | 'receipt' | 'paper' | 'mixtape'

export type MessageKind = 'wish' | 'memory' | 'note'

export type SenderMode = 'anonymous' | 'signed' | 'clue'

export type VariantId = 1 | 2 | 3 | 4 | 5 | 6

export type DoodleId = 'arc' | 'bounce' | 'spiral' | 'lantern' | 'reel' | 'burst'

export type ShareFormat = 'story' | 'square'

export type ShareCardMode = 'message' | 'invite-message' | 'invite-mixtape' | 'playlist' | 'summary'

export type VisitorLinkMode = 'message' | 'mixtape'

export interface ActivityCounts {
  total: number
  unopened: number
  memories: number
  wishes: number
  notes: number
  playlists: number
}

export interface SpacePublic {
  handle: string
  displayName: string
  theme: WorldId
  signedOnly: boolean
  activity: ActivityCounts
  isDemo?: boolean
  createdAt: number
}

export interface SpaceOwner extends SpacePublic {
  email?: string
  hasEmail: boolean
  hasPassword?: boolean
}

export interface HandleCheckResult {
  handle: string
  status: 'free' | 'taken' | 'reserved' | 'short'
  isDemo?: boolean
  suggestions: string[]
}

export interface ClaimResult {
  space: SpaceOwner
  ownerKey: string
  recoveryPath: string
}

export interface TroveMessage {
  id: string
  handle: string
  kind: MessageKind
  body: string
  senderMode: SenderMode
  senderName?: string
  cluePrompt?: string
  clueText?: string
  variant: VariantId
  doodle?: DoodleId
  songTitle?: string
  opened: boolean
  clueRevealed: boolean
  keptClose: boolean
  pinned: boolean
  archived: boolean
  reactions: number
  createdAt: number
}

export interface PlaylistDrop {
  id: string
  handle: string
  title: string
  spotifyUrl: string
  spotifyKind: 'playlist' | 'album' | 'track'
  spotifyId: string
  embedUrl: string
  thumbnailUrl?: string
  note: string
  vibe: string
  trackCount: number
  senderMode: SenderMode
  senderName?: string
  clueText?: string
  variant: VariantId
  likes: number
  createdAt: number
}

export interface InboxData {
  space: SpaceOwner
  messages: TroveMessage[]
  archived: TroveMessage[]
  playlists: PlaylistDrop[]
}

export interface SpotifyMeta {
  spotifyId: string
  spotifyKind: 'playlist' | 'album' | 'track'
  canonicalUrl: string
  embedUrl: string
  title?: string
  thumbnailUrl?: string
}

export interface AdminDailyPoint {
  date: string
  users: number
  notes: number
  playlists: number
}

export interface AdminSpaceSummary {
  handle: string
  displayName: string
  theme: WorldId
  hasPassword: boolean
  notesCount: number
  unopenedCount: number
  playlistsCount: number
  createdAt: number
}

export interface AdminStatsData {
  generatedAt: number
  users: {
    totalReal: number
    demoCount: number
    last24h: number
    last7d: number
    withPassword: number
    quickOnly: number
  }
  notes: {
    totalReal: number
    includingDemos: number
    last24h: number
    last7d: number
    openedReal: number
    cluesRevealedReal: number
    reportedTotal: number
    byKind: {
      wish: number
      memory: number
      note: number
    }
    bySenderMode: {
      anonymous: number
      clue: number
      signed: number
    }
  }
  playlists: {
    totalReal: number
    includingDemos: number
    last24h: number
    last7d: number
    totalLikesReal: number
  }
  themes: Record<WorldId, number>
  daily: AdminDailyPoint[]
  recentSpaces: AdminSpaceSummary[]
}

export interface MessageDraft {
  kind: MessageKind
  body: string
  senderMode: SenderMode
  senderName: string
  cluePrompt: string
  clueText: string
  variant: VariantId
  doodle: DoodleId
  songTitle: string
}

export interface PlaylistDraft {
  spotifyUrl: string
  title: string
  thumbnailUrl: string
  note: string
  vibe: string
  trackCount: number
  senderMode: SenderMode
  senderName: string
  clueText: string
  variant: VariantId
}

/** Lightweight 60fps reactive value driven by GSAP timelines without React parent re-renders. */
export interface SignalValue {
  get: () => number
  set: (v: number) => void
  subscribe: (fn: (v: number) => void) => () => void
}

export interface ObjectProps {
  message: TroveMessage
  u: SignalValue
  open?: boolean
  favourite?: boolean
}

export type Phase = 'in' | 'under' | 'out'

export type CueName = 'arrive' | 'open' | 'close' | 'tap' | 'keep' | 'send' | 'fail' | 'needle'

export interface Blip {
  wave: OscillatorType | 'noise'
  from?: number
  to?: number
  at: number
  length: number
  gain: number
}

export interface ArrivalSpec {
  stagger: number
  fold: number
  travel: number
  hang: number
  unfold: number
  easeX: string
  easeY: string
  easeUnfold: string
  swing: number
}

export interface StageProps {
  world: WorldId
  phase: Phase
  flying: boolean
  carried: string[]
  reduced: boolean
  openId: string | null
  worlds: { id: WorldId; name: string; tagline: string; swatch: string }[]
  onSwitch: (id: WorldId) => void
  onPreloadWorld: (id: WorldId) => void
  sound: boolean
  onToggleSound: () => void
  play: (cue: CueName) => void
}

export interface HomeScreenProps extends StageProps {
  messages: TroveMessage[]
  playlists: PlaylistDrop[]
  favourites: string[]
  activeHandle: string | null
  onOpenMessage: (id: string | null) => void
  onToggleFavourite: (id: string) => void
  onClaim: () => void
  onOpenInbox: () => void
  onExploreDemo: (handle: string) => void
}

export interface ClaimScreenProps extends StageProps {
  authTab: 'create' | 'login'
  onChangeAuthTab: (tab: 'create' | 'login') => void
  claimMode: 'password' | 'quick'
  onChangeClaimMode: (mode: 'password' | 'quick') => void
  handle: string
  onChangeHandle: (v: string) => void
  displayName: string
  onChangeDisplayName: (v: string) => void
  password: string
  onChangePassword: (v: string) => void
  email: string
  onChangeEmail: (v: string) => void
  checkStatus: 'empty' | 'short' | 'checking' | 'free' | 'taken' | 'reserved'
  isDemoHandle: boolean
  suggestions: string[]
  submitting: boolean
  error: string | null
  claimed: ClaimResult | null
  onSubmitClaim: () => void
  onSubmitLogin: () => void
  onOpenDemoInbox: () => void
  onContinueToInbox: () => void
  onCopyRecovery: () => void
  copiedRecovery: boolean
  onBackHome: () => void
}

export interface VisitorLinkScreenProps extends StageProps {
  space: SpacePublic
  linkMode: VisitorLinkMode
  isOwner: boolean
  onOpenOwnerInbox: () => void
  onClaimOwn: () => void
  draft: MessageDraft
  onUpdateDraft: (patch: Partial<MessageDraft>) => void
  sendingMessage: boolean
  messageError: string | null
  onSubmitMessage: () => void
  playlistDraft: PlaylistDraft
  onUpdatePlaylistDraft: (patch: Partial<PlaylistDraft>) => void
  resolvedSpotify: SpotifyMeta | null
  resolvingSpotify: boolean
  sendingPlaylist: boolean
  playlistError: string | null
  playlistSuccess: PlaylistDrop | null
  onResetPlaylistSuccess: () => void
  onSubmitPlaylist: () => void
}

export interface SentScreenProps extends StageProps {
  space: SpacePublic
  message: TroveMessage
  onSendAnother: () => void
  onDropPlaylist: () => void
  onClaimOwn: () => void
}

export interface InboxScreenProps extends StageProps {
  space: SpaceOwner
  messages: TroveMessage[]
  archived: TroveMessage[]
  playlists: PlaylistDrop[]
  recoveryUrl: string
  messageUrl: string
  mixtapeUrl: string
  copiedKind: 'message' | 'mixtape' | null
  onCopyMessageLink: () => void
  onCopyMixtapeLink: () => void
  onNativeShareLink: (kind: 'message' | 'mixtape') => void
  onOpenMessage: (id: string | null) => void
  onRevealClue: (id: string) => void
  onToggleKeepClose: (id: string) => void
  onTogglePin: (id: string) => void
  onReactMessage: (id: string) => void
  onArchiveMessage: (id: string, archived: boolean) => void
  onDeleteMessage: (id: string) => void
  onReportMessage: (id: string, reason: string) => void
  undoBanner: { label: string; onUndo: () => void } | null
  onAddOwnerPlaylist: (draft: PlaylistDraft) => void
  addingOwnerPlaylist: boolean
  onLikePlaylist: (id: string) => void
  onDeletePlaylist: (id: string) => void
  onReportPlaylist: (id: string, reason: string) => void
  onShareMessageCard: (msg: TroveMessage) => void
  onSharePlaylistCard: (pl: PlaylistDrop) => void
  onShareMessageInvite: () => void
  onShareMixtapeInvite: () => void
  onShareSummaryCard: () => void
  onOpenShareChooser?: () => void
  onUpdateSettings: (patch: {
    displayName?: string
    signedOnly?: boolean
    email?: string
    password?: string
  }) => void
  onLogout?: () => void
  onSeedSample: () => void
  onViewVisitorPage: (kind: 'message' | 'mixtape') => void
  onSwitchLink: () => void
}

export interface ShareScreenProps extends StageProps {
  space: SpaceOwner
  messages: TroveMessage[]
  playlists: PlaylistDrop[]
  messageUrl: string
  mixtapeUrl: string
  initialMode: ShareCardMode
  hasExplicitMode?: boolean
  initialMessageId?: string | null
  initialPlaylistId?: string | null
  onBackToInbox: () => void
  onCopyMessageLink: () => void
  onCopyMixtapeLink: () => void
  copiedKind: 'message' | 'mixtape' | null
}

export interface ScreenPropsMap {
  home: HomeScreenProps
  claim: ClaimScreenProps
  link: VisitorLinkScreenProps
  sent: SentScreenProps
  inbox: InboxScreenProps
  share: ShareScreenProps
}

export type ScreenId = keyof ScreenPropsMap

export interface WorldDefinition {
  id: WorldId
  name: string
  tagline: string
  Object: ComponentType<ObjectProps>
  screens: {
    [K in ScreenId]: ComponentType<ScreenPropsMap[K]>
  }
  arrival: ArrivalSpec
  cues: Record<CueName, Blip[]>
}

export const SLIP_SIZE = { width: 142, height: 28 }

export const slotProps = (world: WorldId, id: string, rotate = 0) => ({
  'data-slot': `${world}:${id}`,
  'data-rotate': String(rotate),
})

export const openProps = (world: WorldId, id: string) => ({
  'data-open-wish': `${world}:${id}`,
})
