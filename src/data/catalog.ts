import type {
  DoodleId,
  MessageDraft,
  PlaylistDraft,
  PlaylistDrop,
  TroveMessage,
  VariantId,
  WorldId,
} from '../types/trove'

export interface WorldMeta {
  id: WorldId
  name: string
  tagline: string
  swatch: string
  celebration: string
  heroHook: string
  demoHandle: string
}

export const WORLD_LIST: WorldMeta[] = [
  {
    id: 'lanterns',
    name: 'Lanterns',
    tagline: 'Floating paper lights over a woodblock night river',
    swatch: '#FF8552',
    celebration: 'Released into the night sky',
    heroHook: 'Somebody left a light on for your 2027.',
    demoHandle: 'mara',
  },
  {
    id: 'receipt',
    name: '2026 Receipt',
    tagline: 'Dry jokes & itemized memories on thermal paper',
    swatch: '#FF5C9A',
    celebration: 'Rung up on the 2026 tab',
    heroHook: '2026, itemised. No refunds, no exchanges.',
    demoHandle: 'gerald',
  },
  {
    id: 'paper',
    name: 'Paper Desk',
    tagline: 'Warm washi graph grid, blossoms & peeled sticky notes',
    swatch: '#FFB81C',
    celebration: 'Pinned onto the desk',
    heroHook: 'Close 2026 with notes worth keeping.',
    demoHandle: 'amara',
  },
  {
    id: 'mixtape',
    name: 'Mixtape',
    tagline: 'Obsidian grooves, Side A memories & Side B wishes',
    swatch: '#EC6CA6',
    celebration: 'Pressed onto the 2027 tape',
    heroHook: 'Save the memories and the soundtrack.',
    demoHandle: 'devon',
  },
]

export const WORLD_META_MAP: Record<WorldId, WorldMeta> = {
  lanterns: WORLD_LIST[0],
  receipt: WORLD_LIST[1],
  paper: WORLD_LIST[2],
  mixtape: WORLD_LIST[3],
}

export interface VariantPalette {
  id: VariantId
  name: string
  lanternName: string
  receiptName: string
  bg: string
  back: string
  core: string
  ink: string
  muted: string
  glow: string
}

export const VARIANT_PALETTES: Record<VariantId, VariantPalette> = {
  1: {
    id: 1,
    name: 'Coral Ember',
    lanternName: 'Ember',
    receiptName: 'Solid',
    bg: '#FF6B35',
    back: '#C94114',
    core: '#FFD2A6',
    ink: '#1D0B04',
    muted: 'rgba(29, 11, 4, 0.72)',
    glow: 'rgba(255, 107, 53, 0.5)',
  },
  2: {
    id: 2,
    name: 'Electric Violet',
    lanternName: 'Hush',
    receiptName: 'Boxed',
    bg: '#BC5BFF',
    back: '#8B31D1',
    core: '#F4DCFF',
    ink: '#160824',
    muted: 'rgba(22, 8, 36, 0.72)',
    glow: 'rgba(188, 91, 255, 0.48)',
  },
  3: {
    id: 3,
    name: 'Marigold Gold',
    lanternName: 'Flicker',
    receiptName: 'Double-line',
    bg: '#FFB81C',
    back: '#D48B04',
    core: '#FFF5BF',
    ink: '#1F1402',
    muted: 'rgba(31, 20, 2, 0.72)',
    glow: 'rgba(255, 184, 28, 0.5)',
  },
  4: {
    id: 4,
    name: 'Rose Bloom',
    lanternName: 'Bloom',
    receiptName: '*Starred*',
    bg: '#FF5C8D',
    back: '#CC295B',
    core: '#FFDCE7',
    ink: '#240510',
    muted: 'rgba(36, 5, 16, 0.72)',
    glow: 'rgba(255, 92, 141, 0.5)',
  },
  5: {
    id: 5,
    name: 'Sky Cobalt',
    lanternName: 'Harbour',
    receiptName: 'Stamped',
    bg: '#4B8BFF',
    back: '#1F57C7',
    core: '#DCE9FF',
    ink: '#07152E',
    muted: 'rgba(7, 21, 46, 0.74)',
    glow: 'rgba(75, 139, 255, 0.48)',
  },
  6: {
    id: 6,
    name: 'Fresh Mint',
    lanternName: 'Jade',
    receiptName: 'Verified',
    bg: '#34D399',
    back: '#079665',
    core: '#DDFCEF',
    ink: '#042218',
    muted: 'rgba(4, 34, 24, 0.74)',
    glow: 'rgba(52, 211, 153, 0.45)',
  },
}

export const VARIANT_LIST = Object.values(VARIANT_PALETTES)

/** Maps variants 1..6 cleanly onto Lanterns' 1..4 CSS color stops */
export function lanternVariantStop(v: VariantId): 1 | 2 | 3 | 4 {
  if (v === 1) return 1
  if (v === 2 || v === 5) return 2
  if (v === 3 || v === 6) return 3
  return 4
}

export const DOODLE_OPTIONS: { id: DoodleId; label: string }[] = [
  { id: 'arc', label: 'Beam Arc' },
  { id: 'bounce', label: 'Cascade' },
  { id: 'spiral', label: 'Orbit' },
  { id: 'lantern', label: 'Lantern' },
  { id: 'reel', label: 'Cassette' },
  { id: 'burst', label: 'Starburst' },
]

export const CLUE_PROMPTS = [
  'How we met',
  'First letter or nickname',
  'An inside joke only we get',
  'Where we last hung out',
  'Three-emoji clue',
]

export const VIBE_OPTIONS = [
  'Late-night drive',
  'New Year reset',
  'Main character walk',
  'Rainy Sunday coffee',
  'High-energy gym',
  'Soft nostalgia',
]

export const REPORT_REASONS = [
  'Spam or automated message',
  'Harassment or unkind content',
  'Impersonation',
  'Other unwanted note',
]

export const DEFAULT_MESSAGE_DRAFT: MessageDraft = {
  kind: 'wish',
  body: '',
  senderMode: 'anonymous',
  senderName: '',
  cluePrompt: CLUE_PROMPTS[0],
  clueText: '',
  variant: 3,
  doodle: 'arc',
  songTitle: '',
}

export const DEFAULT_PLAYLIST_DRAFT: PlaylistDraft = {
  spotifyUrl: '',
  title: '',
  thumbnailUrl: '',
  note: '',
  vibe: VIBE_OPTIONS[0],
  trackCount: 12,
  senderMode: 'signed',
  senderName: '',
  clueText: '',
  variant: 4,
}

export const SAMPLE_MESSAGES: TroveMessage[] = [
  {
    id: 'priya',
    handle: 'demo',
    kind: 'memory',
    body: 'You drove two hours with a broken heater to bring me soup, and then ate half of it. Best night of my whole March.',
    senderMode: 'signed',
    senderName: 'Priya',
    variant: 1,
    doodle: 'bounce',
    songTitle: 'Heater’s Broken',
    opened: false,
    clueRevealed: true,
    keptClose: true,
    pinned: true,
    archived: false,
    reactions: 14,
    createdAt: Date.now() - 1000 * 60 * 60 * 3,
  },
  {
    id: 'august',
    handle: 'demo',
    kind: 'wish',
    body: 'I hope 2027 gives you the balcony, slow Sunday mornings, and tomatoes that actually survive you.',
    senderMode: 'clue',
    cluePrompt: 'How we met',
    clueText: 'We met in August',
    variant: 2,
    doodle: 'lantern',
    opened: false,
    clueRevealed: true,
    keptClose: false,
    pinned: true,
    archived: false,
    reactions: 19,
    createdAt: Date.now() - 1000 * 60 * 60 * 8,
  },
  {
    id: 'wedding',
    handle: 'demo',
    kind: 'memory',
    body: 'You laughed so hard at Dev’s wedding speech that the microphone picked it up. It’s on the video. I have watched it eleven times.',
    senderMode: 'anonymous',
    variant: 4,
    doodle: 'arc',
    opened: true,
    clueRevealed: false,
    keptClose: false,
    pinned: false,
    archived: false,
    reactions: 22,
    createdAt: Date.now() - 1000 * 60 * 60 * 16,
  },
  {
    id: 'dad',
    handle: 'demo',
    kind: 'wish',
    body: 'Book the dentist. Call your grandmother on Sundays. And go to Lisbon, because I already told everyone you’re going.',
    senderMode: 'signed',
    senderName: 'Dad',
    variant: 3,
    doodle: 'burst',
    opened: false,
    clueRevealed: true,
    keptClose: false,
    pinned: false,
    archived: false,
    reactions: 11,
    createdAt: Date.now() - 1000 * 60 * 60 * 27,
  },
  {
    id: 'noor',
    handle: 'demo',
    kind: 'note',
    body: 'Honestly you are the calmest person in every chaotic room. Finish the kitchen song in 2027 — I still hum the half that exists.',
    senderMode: 'signed',
    senderName: 'Noor',
    variant: 1,
    doodle: 'reel',
    songTitle: 'Kitchen, Unfinished',
    opened: false,
    clueRevealed: true,
    keptClose: false,
    pinned: false,
    archived: false,
    reactions: 17,
    createdAt: Date.now() - 1000 * 60 * 60 * 39,
  },
  {
    id: 'tomas',
    handle: 'demo',
    kind: 'memory',
    body: 'The ferry was cancelled, so we slept in the terminal and you named all the vending machines. I still say good morning to Gerald.',
    senderMode: 'signed',
    senderName: 'Tomás',
    variant: 6,
    doodle: 'spiral',
    songTitle: 'Good Morning, Gerald',
    opened: true,
    clueRevealed: true,
    keptClose: true,
    pinned: false,
    archived: false,
    reactions: 15,
    createdAt: Date.now() - 1000 * 60 * 60 * 51,
  },
]

export const SAMPLE_PLAYLISTS: PlaylistDrop[] = [
  {
    id: 'pl-demo-1',
    handle: 'demo',
    title: 'Midnight Drive & Warm Synth',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX4dyzvuaRJ0n',
    spotifyKind: 'playlist',
    spotifyId: '37i9dQZF1DX4dyzvuaRJ0n',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX4dyzvuaRJ0n?utm_source=generator&theme=0',
    note: 'Zero skips. Windows cracked, highway lights, pure 2027 reset energy.',
    vibe: 'Late-night drive',
    trackCount: 14,
    senderMode: 'signed',
    senderName: 'Maya',
    variant: 4,
    likes: 12,
    createdAt: Date.now() - 1000 * 60 * 60 * 6,
  },
  {
    id: 'pl-demo-2',
    handle: 'demo',
    title: 'Lofi Beats for Closing 2026',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn',
    spotifyKind: 'playlist',
    spotifyId: '37i9dQZF1DWWQRwui0ExPn',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0ExPn?utm_source=generator&theme=0',
    note: 'Play this from track 3 onward while packing up the year.',
    vibe: 'Rainy Sunday coffee',
    trackCount: 11,
    senderMode: 'clue',
    clueText: 'We shared headphones on the March train 🎧',
    variant: 5,
    likes: 16,
    createdAt: Date.now() - 1000 * 60 * 60 * 19,
  },
  {
    id: 'pl-demo-3',
    handle: 'demo',
    title: 'Year-End Main Character Rotation',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M',
    spotifyKind: 'playlist',
    spotifyId: '37i9dQZF1DXcBWIGoYBM5M',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M?utm_source=generator&theme=0',
    note: 'Walk into January like you already own the whole calendar.',
    vibe: 'Main character walk',
    trackCount: 18,
    senderMode: 'signed',
    senderName: 'Tobi',
    variant: 1,
    likes: 9,
    createdAt: Date.now() - 1000 * 60 * 60 * 32,
  },
]

export function sanitizeHandle(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-_]+/g, '')
    .replace(/^[-_]+|[-_]+$/g, '')
    .slice(0, 24)
}

export function getSenderLabel(
  item: Pick<TroveMessage, 'senderMode' | 'senderName' | 'clueText' | 'clueRevealed'>,
  fallbackUnsigned = 'Anonymous',
  revealUnmasked = false
): string {
  if (item.senderMode === 'signed' && item.senderName) return item.senderName
  if (item.senderMode === 'clue' && item.clueText) {
    return item.clueRevealed || revealUnmasked ? item.clueText : 'Clue inside'
  }
  return fallbackUnsigned
}

export function getPlaylistSenderLabel(pl: PlaylistDrop, fallback = 'Anonymous'): string {
  if (pl.senderMode === 'signed' && pl.senderName) return pl.senderName
  if (pl.senderMode === 'clue' && pl.clueText) return `Clue: ${pl.clueText}`
  return fallback
}

export function formatRelativeTime(ts: number): string {
  const diff = Math.max(0, Date.now() - ts)
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return days === 1 ? 'Yesterday' : `${days}d ago`
}

export function publicLinkDisplay(handle: string, kind: 'message' | 'mixtape' = 'message'): string {
  const suffix = kind === 'mixtape' ? '/mixtape' : ''
  if (typeof window === 'undefined') return `trove.app/${handle}${suffix}`
  return `${window.location.host}/${handle}${suffix}`
}

export function publicLinkUrl(handle: string, kind: 'message' | 'mixtape' = 'message'): string {
  const suffix = kind === 'mixtape' ? '/mixtape' : ''
  if (typeof window === 'undefined') return `https://trove.app/${handle}${suffix}`
  return `${window.location.origin}/${handle}${suffix}`
}

export function parseSpotifyUrlClient(raw: string): {
  spotifyId: string
  spotifyKind: 'playlist' | 'album' | 'track'
  canonicalUrl: string
  embedUrl: string
} | null {
  const input = raw.trim()
  if (!input) return null

  const uriMatch = input.match(/^spotify:(playlist|track|album):([a-zA-Z0-9]+)$/)
  if (uriMatch) {
    const spotifyKind = uriMatch[1].toLowerCase() as 'playlist' | 'album' | 'track'
    const spotifyId = uriMatch[2]
    return {
      spotifyId,
      spotifyKind,
      canonicalUrl: `https://open.spotify.com/${spotifyKind}/${spotifyId}`,
      embedUrl: `https://open.spotify.com/embed/${spotifyKind}/${spotifyId}?utm_source=generator&theme=0`,
    }
  }

  const urlMatch = input.match(
    /open\.spotify\.com\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(playlist|track|album)\/([a-zA-Z0-9]+)/i
  )
  if (urlMatch) {
    const spotifyKind = urlMatch[1].toLowerCase() as 'playlist' | 'album' | 'track'
    const spotifyId = urlMatch[2]
    return {
      spotifyId,
      spotifyKind,
      canonicalUrl: `https://open.spotify.com/${spotifyKind}/${spotifyId}`,
      embedUrl: `https://open.spotify.com/embed/${spotifyKind}/${spotifyId}?utm_source=generator&theme=0`,
    }
  }

  return null
}
