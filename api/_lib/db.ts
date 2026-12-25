import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createClient } from '@libsql/client/web'
import type { Client, InValue } from '@libsql/client/web'

let dotEnvLoaded = false
function ensureDotEnvLoaded() {
  if (dotEnvLoaded) return
  dotEnvLoaded = true
  try {
    const envPath = path.join(process.cwd(), '.env')
    if (!fs.existsSync(envPath)) return
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
    for (const raw of lines) {
      const line = raw.trim()
      if (!line || line.startsWith('#')) continue
      const eq = line.indexOf('=')
      if (eq <= 0) continue
      const key = line.slice(0, eq).trim()
      const val = line
        .slice(eq + 1)
        .trim()
        .replace(/^['"]|['"]$/g, '')
      if (key && process.env[key] === undefined) {
        process.env[key] = val
      }
    }
  } catch {
    // Ignore .env read errors in serverless read-only environments
  }
}

export type ThemeId = 'lanterns' | 'receipt' | 'paper' | 'mixtape'

export interface Activity {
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
  theme: ThemeId
  signedOnly: boolean
  activity: Activity
  isDemo?: boolean
  createdAt: number
}

export interface SpaceOwner extends SpacePublic {
  email?: string
  hasEmail: boolean
  hasPassword: boolean
}

export interface TroveMessageRow {
  id: string
  handle: string
  kind: string
  body: string
  senderMode: string
  senderName?: string
  cluePrompt?: string
  clueText?: string
  variant: number
  doodle?: string
  songTitle?: string
  opened: boolean
  clueRevealed: boolean
  keptClose: boolean
  pinned: boolean
  archived: boolean
  reactions: number
  createdAt: number
}

export interface PlaylistDropRow {
  id: string
  handle: string
  title: string
  spotifyUrl: string
  spotifyKind: string
  spotifyId: string
  embedUrl: string
  thumbnailUrl?: string
  note: string
  vibe: string
  trackCount: number
  senderMode: string
  senderName?: string
  clueText?: string
  variant: number
  likes: number
  createdAt: number
}

export interface SpotifyMeta {
  spotifyId: string
  spotifyKind: string
  canonicalUrl: string
  embedUrl: string
  title?: string
  thumbnailUrl?: string
}

export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export const RESERVED_HANDLES = new Set([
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
  'explore',
  'trove',
  'about',
  'privacy',
  'terms',
  'favicon',
])

const DEMO_OWNER_KEYS: Record<string, string> = {
  mara: 'demo-key-mara-trove',
  amara: 'demo-key-amara-trove',
  gerald: 'demo-key-gerald-trove',
  devon: 'demo-key-devon-trove',
}

const VALID_THEMES = new Set<string>(['lanterns', 'receipt', 'paper', 'mixtape'])

export function validTheme(t?: string | null): t is ThemeId {
  return Boolean(t && VALID_THEMES.has(t))
}

export function sanitizeHandle(raw: string): string {
  return (raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-_]+/g, '')
    .replace(/^[-_]+|[-_]+$/g, '')
    .slice(0, 24)
}

function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex')
}

function hashPassword(password: string): string {
  const salt = randomHex(12)
  const digest = crypto.createHash('sha256').update(`${salt}:${password}`).digest('hex')
  return `${salt}$${digest}`
}

function verifyPasswordHash(stored: string, password: string): boolean {
  const idx = stored.indexOf('$')
  if (idx <= 0) return false
  const salt = stored.slice(0, idx)
  const expected = stored.slice(idx + 1)
  if (!salt || !expected) return false
  const digest = crypto.createHash('sha256').update(`${salt}:${password}`).digest('hex')
  return digest === expected
}

function randomHex(nBytes: number): string {
  return crypto.randomBytes(nBytes).toString('hex')
}

function formatDisplayName(handle: string): string {
  const parts = handle.split(/[-_]+/).filter(Boolean)
  if (parts.length === 0) return 'Friend'
  return parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')
}

// Lightweight warm-instance token bucket rate limiter
const buckets = new Map<string, { tokens: number; updatedAt: number }>()
export function allowRate(key: string, capacity: number, windowMs: number): boolean {
  const now = Date.now()
  const ratePerMs = capacity / windowMs
  const cur = buckets.get(key)
  if (!cur) {
    buckets.set(key, { tokens: capacity - 1, updatedAt: now })
    return true
  }
  const refilled = Math.min(capacity, cur.tokens + (now - cur.updatedAt) * ratePerMs)
  if (refilled < 1) {
    cur.tokens = refilled
    cur.updatedAt = now
    return false
  }
  cur.tokens = refilled - 1
  cur.updatedAt = now
  return true
}

type DbRow = Record<string, unknown>
interface DbExecutor {
  execute(stmt: { sql: string; args?: InValue[] } | string): Promise<{ rows: DbRow[] }>
  batch(stmts: ({ sql: string; args?: InValue[] } | string)[], mode?: 'write' | 'read'): Promise<void>
}

let dbClient: DbExecutor | null = null
let readyPromise: Promise<void> | null = null

async function createLocalNodeSqliteFallback(dbFile: string): Promise<DbExecutor> {
  // Node 22+ built-in zero-dependency SQLite fallback when TURSO_DATABASE_URL isn't set yet
  const sqliteMod = (await import('node:sqlite')) as {
    DatabaseSync: new (p: string) => {
      exec: (sql: string) => void
      prepare: (sql: string) => {
        all: (...params: unknown[]) => DbRow[]
        run: (...params: unknown[]) => unknown
      }
    }
  }
  const db = new sqliteMod.DatabaseSync(dbFile)
  const runOne = (stmt: { sql: string; args?: InValue[] } | string): { rows: DbRow[] } => {
    const sql = typeof stmt === 'string' ? stmt : stmt.sql
    const args = (typeof stmt === 'string' ? [] : stmt.args ?? []) as unknown[]
    const trimmed = sql.trim().toUpperCase()
    if (trimmed.startsWith('SELECT') || trimmed.startsWith('PRAGMA') || trimmed.includes('RETURNING')) {
      const rows = db.prepare(sql).all(...args)
      return { rows }
    }
    if (args.length === 0) {
      db.exec(sql)
    } else {
      db.prepare(sql).run(...args)
    }
    return { rows: [] }
  }
  return {
    async execute(stmt) {
      return runOne(stmt)
    },
    async batch(stmts) {
      for (const s of stmts) runOne(s)
    },
  }
}

async function getClient(): Promise<DbExecutor> {
  if (!dbClient) {
    const tursoUrl = process.env.TURSO_DATABASE_URL?.trim()
    if (tursoUrl) {
      const webUrl = tursoUrl.replace(/^libsql:\/\//i, 'https://')
      const authToken = process.env.TURSO_AUTH_TOKEN?.trim() || undefined
      const rawClient: Client = createClient({ url: webUrl, authToken })
      dbClient = {
        async execute(stmt) {
          const r = await rawClient.execute(stmt as { sql: string; args?: InValue[] })
          return { rows: r.rows as unknown as DbRow[] }
        },
        async batch(stmts, mode = 'write') {
          await rawClient.batch(stmts as { sql: string; args?: InValue[] }[], mode)
        },
      }
    } else {
      dbClient = await createLocalNodeSqliteFallback(
        path.join(os.tmpdir(), 'trove-serverless.db')
      )
    }
  }
  return dbClient
}

export async function getDb(): Promise<DbExecutor> {
  const client = await getClient()
  if (!readyPromise) {
    readyPromise = initSchemaAndSeed(client).catch((err) => {
      readyPromise = null
      throw err
    })
  }
  await readyPromise
  return client
}

async function initSchemaAndSeed(db: DbExecutor): Promise<void> {
  await db.batch(
    [
      `CREATE TABLE IF NOT EXISTS spaces (
        handle TEXT PRIMARY KEY,
        display_name TEXT NOT NULL,
        theme TEXT NOT NULL DEFAULT 'lanterns',
        owner_key_hash TEXT NOT NULL,
        password_hash TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL DEFAULT '',
        signed_only INTEGER NOT NULL DEFAULT 0,
        is_demo INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        handle TEXT NOT NULL,
        created_at INTEGER NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_sessions_handle ON sessions(handle)`,
      `CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        handle TEXT NOT NULL,
        kind TEXT NOT NULL,
        body TEXT NOT NULL,
        sender_mode TEXT NOT NULL,
        sender_name TEXT NOT NULL DEFAULT '',
        clue_prompt TEXT NOT NULL DEFAULT '',
        clue_text TEXT NOT NULL DEFAULT '',
        variant INTEGER NOT NULL DEFAULT 1,
        doodle TEXT NOT NULL DEFAULT 'arc',
        song_title TEXT NOT NULL DEFAULT '',
        opened INTEGER NOT NULL DEFAULT 0,
        clue_revealed INTEGER NOT NULL DEFAULT 0,
        kept_close INTEGER NOT NULL DEFAULT 0,
        pinned INTEGER NOT NULL DEFAULT 0,
        archived INTEGER NOT NULL DEFAULT 0,
        reported INTEGER NOT NULL DEFAULT 0,
        report_reason TEXT NOT NULL DEFAULT '',
        reactions INTEGER NOT NULL DEFAULT 0,
        ip_hash TEXT NOT NULL DEFAULT '',
        created_at INTEGER NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_messages_handle ON messages(handle, created_at DESC)`,
      `CREATE TABLE IF NOT EXISTS playlists (
        id TEXT PRIMARY KEY,
        handle TEXT NOT NULL,
        title TEXT NOT NULL,
        spotify_url TEXT NOT NULL,
        spotify_kind TEXT NOT NULL,
        spotify_id TEXT NOT NULL,
        embed_url TEXT NOT NULL,
        thumbnail_url TEXT NOT NULL DEFAULT '',
        note TEXT NOT NULL,
        vibe TEXT NOT NULL,
        track_count INTEGER NOT NULL DEFAULT 10,
        sender_mode TEXT NOT NULL,
        sender_name TEXT NOT NULL DEFAULT '',
        clue_text TEXT NOT NULL DEFAULT '',
        variant INTEGER NOT NULL DEFAULT 1,
        likes INTEGER NOT NULL DEFAULT 1,
        reported INTEGER NOT NULL DEFAULT 0,
        report_reason TEXT NOT NULL DEFAULT '',
        ip_hash TEXT NOT NULL DEFAULT '',
        created_at INTEGER NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_playlists_handle ON playlists(handle, created_at DESC)`,
    ],
    'write'
  )

  // Backfill password_hash column on pre-existing Turso tables
  await db
    .execute(`ALTER TABLE spaces ADD COLUMN password_hash TEXT NOT NULL DEFAULT ''`)
    .catch(() => undefined)

  const demos: { handle: string; name: string; theme: ThemeId }[] = [
    { handle: 'mara', name: 'Mara', theme: 'lanterns' },
    { handle: 'gerald', name: 'Gerald', theme: 'receipt' },
    { handle: 'amara', name: 'Amara', theme: 'paper' },
    { handle: 'devon', name: 'Devon', theme: 'mixtape' },
  ]
  const now = Date.now()
  for (const d of demos) {
    const existing = await db.execute({
      sql: `SELECT 1 FROM spaces WHERE handle = ?`,
      args: [d.handle],
    })
    if (existing.rows.length === 0) {
      await db.execute({
        sql: `INSERT OR IGNORE INTO spaces (handle, display_name, theme, owner_key_hash, email, signed_only, is_demo, created_at)
              VALUES (?, ?, ?, ?, '', 0, 1, ?)`,
        args: [d.handle, d.name, d.theme, hashToken(DEMO_OWNER_KEYS[d.handle]), now - 86_400_000],
      })
    } else {
      await db.execute({
        sql: `UPDATE spaces SET owner_key_hash = ?, is_demo = 1 WHERE handle = ? AND is_demo = 1`,
        args: [hashToken(DEMO_OWNER_KEYS[d.handle]), d.handle],
      })
    }
    await insertSeedItems(db, d.handle, now)
  }
}

async function insertSeedItems(db: DbExecutor, handle: string, now: number): Promise<void> {
  const notes = [
    {
      suffix: 'priya',
      kind: 'memory',
      body: 'You drove two hours with a broken heater to bring me soup, and then ate half of it. Best night of my whole March.',
      mode: 'signed',
      name: 'Priya',
      prompt: '',
      clue: '',
      doodle: 'bounce',
      song: 'Heater’s Broken',
      variant: 1,
      opened: 0,
      kept: 1,
      pinned: 1,
    },
    {
      suffix: 'august',
      kind: 'wish',
      body: 'I hope life gives you the balcony, slow Sunday mornings, and tomatoes that actually survive you.',
      mode: 'clue',
      name: '',
      prompt: 'How we met',
      clue: 'We met in August',
      doodle: 'lantern',
      song: '',
      variant: 2,
      opened: 0,
      kept: 1,
      pinned: 1,
    },
    {
      suffix: 'wedding',
      kind: 'memory',
      body: 'You laughed so hard at Dev’s wedding speech that the microphone picked it up. It’s on the video. I have watched it eleven times.',
      mode: 'anonymous',
      name: '',
      prompt: '',
      clue: '',
      doodle: 'arc',
      song: '',
      variant: 4,
      opened: 1,
      kept: 0,
      pinned: 0,
    },
    {
      suffix: 'dad',
      kind: 'wish',
      body: 'Book the dentist. Call your grandmother on Sundays. And go to Lisbon, because I already told everyone you’re going.',
      mode: 'signed',
      name: 'Dad',
      prompt: '',
      clue: '',
      doodle: 'burst',
      song: '',
      variant: 3,
      opened: 0,
      kept: 0,
      pinned: 0,
    },
    {
      suffix: 'noor',
      kind: 'note',
      body: 'Honestly you are the calmest person in every chaotic room. Finish that kitchen song — I still hum the half that exists.',
      mode: 'signed',
      name: 'Noor',
      prompt: '',
      clue: '',
      doodle: 'reel',
      song: 'Kitchen, Unfinished',
      variant: 1,
      opened: 0,
      kept: 1,
      pinned: 0,
    },
    {
      suffix: 'tomas',
      kind: 'memory',
      body: 'The ferry was cancelled, so we slept in the terminal and you named all the vending machines. I still say good morning to Gerald.',
      mode: 'signed',
      name: 'Tomás',
      prompt: '',
      clue: '',
      doodle: 'spiral',
      song: 'Good Morning, Gerald',
      variant: 6,
      opened: 1,
      kept: 1,
      pinned: 0,
    },
  ]

  const stmts: { sql: string; args: InValue[] }[] = []

  notes.forEach((n, i) => {
    stmts.push({
      sql: `INSERT INTO messages (
              id, handle, kind, body, sender_mode, sender_name, clue_prompt, clue_text,
              variant, doodle, song_title, opened, clue_revealed, kept_close, pinned,
              archived, reported, reactions, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, 0, ?, ?)
            ON CONFLICT(id) DO UPDATE SET body = excluded.body`,
      args: [
        `seed_${handle}_${n.suffix}`,
        handle,
        n.kind,
        n.body,
        n.mode,
        n.name,
        n.prompt,
        n.clue,
        n.variant,
        n.doodle,
        n.song,
        n.opened,
        n.kept,
        n.pinned,
        8 + i * 3,
        now - (i + 1) * 3_600_000 * 4,
      ],
    })
  })

  const playlists = [
    {
      suffix: 'pl1',
      title: 'Midnight Drive & Warm Synth',
      sid: '37i9dQZF1DX4dyzvuaRJ0n',
      note: 'Zero skips. Windows cracked, Third Mainland lights, pure reset energy.',
      vibe: 'Late-night drive',
      mode: 'signed',
      name: 'Maya',
      clue: '',
      tracks: 14,
      variant: 1,
      likes: 12,
    },
    {
      suffix: 'pl2',
      title: 'Lofi Beats for Slow Sundays',
      sid: '37i9dQZF1DWWQRwui0ExPn',
      note: 'Play from track 3 onward when your head needs peace and quiet.',
      vibe: 'Rainy Sunday coffee',
      mode: 'clue',
      name: '',
      clue: 'We shared headphones on the March train 🎧',
      tracks: 11,
      variant: 4,
      likes: 16,
    },
    {
      suffix: 'pl3',
      title: 'Main Character Energy Rotation',
      sid: '37i9dQZF1DXcBWIGoYBM5M',
      note: 'For stepping out like you already own the whole room.',
      vibe: 'Main character walk',
      mode: 'signed',
      name: 'Tobi',
      clue: '',
      tracks: 18,
      variant: 2,
      likes: 9,
    },
  ]

  playlists.forEach((p, i) => {
    stmts.push({
      sql: `INSERT INTO playlists (
              id, handle, title, spotify_url, spotify_kind, spotify_id, embed_url,
              note, vibe, track_count, sender_mode, sender_name, clue_text, variant, likes, created_at
            ) VALUES (?, ?, ?, ?, 'playlist', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET title = excluded.title, note = excluded.note`,
      args: [
        `seed_${handle}_${p.suffix}`,
        handle,
        p.title,
        `https://open.spotify.com/playlist/${p.sid}`,
        p.sid,
        `https://open.spotify.com/embed/playlist/${p.sid}?utm_source=generator&theme=0`,
        p.note,
        p.vibe,
        p.tracks,
        p.mode,
        p.name,
        p.clue,
        p.variant,
        p.likes,
        now - (i + 1) * 3_600_000 * 6,
      ],
    })
  })

  await db.batch(stmts, 'write')
}

async function suggestHandles(db: DbExecutor, base: string): Promise<string[]> {
  const candidates = [`${base}-box`, `hey${base}`, `${base}-sky`, `${base}-trove`, `real-${base}`]
  const out: string[] = []
  for (const raw of candidates) {
    const c = sanitizeHandle(raw)
    if (c.length < 3 || RESERVED_HANDLES.has(c)) continue
    const res = await db.execute({ sql: `SELECT 1 FROM spaces WHERE handle = ?`, args: [c] })
    if (res.rows.length === 0) {
      out.push(c)
      if (out.length === 3) break
    }
  }
  return out
}

export async function checkHandle(raw: string) {
  const db = await getDb()
  const h = sanitizeHandle(raw)
  if (h.length < 3) {
    return { handle: h, status: 'short' as const, suggestions: [] as string[] }
  }
  if (RESERVED_HANDLES.has(h)) {
    return { handle: h, status: 'reserved' as const, suggestions: await suggestHandles(db, h) }
  }
  const res = await db.execute({
    sql: `SELECT is_demo FROM spaces WHERE handle = ?`,
    args: [h],
  })
  if (res.rows.length === 0) {
    return { handle: h, status: 'free' as const, suggestions: [] as string[] }
  }
  const isDemo = Number(res.rows[0].is_demo) === 1
  return {
    handle: h,
    status: 'taken' as const,
    isDemo,
    suggestions: await suggestHandles(db, h),
  }
}

async function countActivity(db: DbExecutor, handle: string): Promise<Activity> {
  const act: Activity = { total: 0, unopened: 0, memories: 0, wishes: 0, notes: 0, playlists: 0 }
  const msgRes = await db.execute({
    sql: `SELECT kind, opened FROM messages WHERE handle = ? AND archived = 0 AND reported = 0`,
    args: [handle],
  })
  for (const row of msgRes.rows) {
    act.total++
    if (Number(row.opened) === 0) act.unopened++
    const kind = String(row.kind)
    if (kind === 'memory') act.memories++
    else if (kind === 'wish') act.wishes++
    else act.notes++
  }
  const plRes = await db.execute({
    sql: `SELECT COUNT(*) AS cnt FROM playlists WHERE handle = ? AND reported = 0`,
    args: [handle],
  })
  act.playlists = Number(plRes.rows[0]?.cnt ?? 0)
  return act
}

export async function getSpacePublic(rawHandle: string): Promise<SpacePublic | null> {
  const db = await getDb()
  const h = sanitizeHandle(rawHandle)
  if (!h) return null
  const res = await db.execute({
    sql: `SELECT handle, display_name, theme, signed_only, is_demo, created_at FROM spaces WHERE handle = ?`,
    args: [h],
  })
  if (res.rows.length === 0) return null
  const r = res.rows[0]
  const rawTheme = String(r.theme)
  const activity = await countActivity(db, h)
  return {
    handle: String(r.handle),
    displayName: String(r.display_name),
    theme: validTheme(rawTheme) ? rawTheme : 'lanterns',
    signedOnly: Number(r.signed_only) === 1,
    isDemo: Number(r.is_demo) === 1,
    createdAt: Number(r.created_at),
    activity,
  }
}

export async function getSpaceOwner(rawHandle: string): Promise<SpaceOwner | null> {
  const db = await getDb()
  const pub = await getSpacePublic(rawHandle)
  if (!pub) return null
  const res = await db.execute({
    sql: `SELECT email, password_hash FROM spaces WHERE handle = ?`,
    args: [pub.handle],
  })
  const email = String(res.rows[0]?.email ?? '')
  const passwordHash = String(res.rows[0]?.password_hash ?? '')
  return {
    ...pub,
    ...(email ? { email } : {}),
    hasEmail: email.length > 0,
    hasPassword: passwordHash.length > 0,
  }
}

export async function claimSpace(input: {
  handle?: string
  displayName?: string
  theme?: string
  password?: string
  email?: string
}) {
  const db = await getDb()
  const handle = sanitizeHandle(input.handle || '')
  if (handle.length < 3) {
    throw new HttpError(400, 'Handle must be at least 3 characters')
  }
  if (RESERVED_HANDLES.has(handle)) {
    throw new HttpError(409, 'That handle is reserved — try another.')
  }
  const theme: ThemeId = validTheme(input.theme) ? input.theme : 'lanterns'
  const displayName = (input.displayName?.trim() || formatDisplayName(handle)).slice(0, 36)
  const email = (input.email || '').trim().slice(0, 120)
  const rawPass = (input.password || '').trim()
  let passwordHash = ''
  if (rawPass) {
    if ([...rawPass].length < 4) {
      throw new HttpError(400, 'Password must be at least 4 characters')
    }
    passwordHash = hashPassword(rawPass)
  }
  const ownerKey = `trv_${randomHex(20)}`
  const now = Date.now()

  try {
    await db.execute({
      sql: `INSERT INTO spaces (handle, display_name, theme, owner_key_hash, password_hash, email, signed_only, is_demo, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?)`,
      args: [handle, displayName, theme, hashToken(ownerKey), passwordHash, email, now],
    })
  } catch {
    throw new HttpError(409, 'That handle was just claimed — try another.')
  }

  const space = await getSpaceOwner(handle)
  if (!space) throw new HttpError(500, 'Could not load claimed space')
  return {
    space,
    ownerKey,
    recoveryPath: `/recover?handle=${handle}&key=${ownerKey}`,
  }
}

export async function verifyOwner(rawHandle: string, ownerKey: string): Promise<SpaceOwner> {
  const db = await getDb()
  const h = sanitizeHandle(rawHandle)
  if (!h || !ownerKey) throw new HttpError(401, 'Owner private key required')
  const res = await db.execute({
    sql: `SELECT owner_key_hash FROM spaces WHERE handle = ?`,
    args: [h],
  })
  if (res.rows.length === 0) throw new HttpError(404, 'Link not found')
  const tokenHash = hashToken(ownerKey)
  if (String(res.rows[0].owner_key_hash) !== tokenHash) {
    const sess = await db.execute({
      sql: `SELECT 1 FROM sessions WHERE token_hash = ? AND handle = ?`,
      args: [tokenHash, h],
    })
    if (sess.rows.length === 0) {
      throw new HttpError(401, 'Invalid recovery key for this link')
    }
  }
  const owner = await getSpaceOwner(h)
  if (!owner) throw new HttpError(404, 'Link not found')
  return owner
}

export async function loginWithPassword(rawHandle: string, rawPassword: string) {
  const db = await getDb()
  const h = sanitizeHandle(rawHandle)
  const pass = (rawPassword || '').trim()
  if (!h || !pass) {
    throw new HttpError(400, 'Enter both your username and password')
  }
  const res = await db.execute({
    sql: `SELECT password_hash FROM spaces WHERE handle = ?`,
    args: [h],
  })
  if (res.rows.length === 0) {
    throw new HttpError(404, 'Username not found — check spelling or claim it first')
  }
  const storedHash = String(res.rows[0].password_hash ?? '')
  if (!storedHash) {
    throw new HttpError(
      400,
      'This link was opened without a password — use your private recovery link instead'
    )
  }
  if (!verifyPasswordHash(storedHash, pass)) {
    throw new HttpError(401, 'Wrong password — try again.')
  }
  const sessionKey = `trv_s_${randomHex(20)}`
  await db.execute({
    sql: `INSERT INTO sessions (token_hash, handle, created_at) VALUES (?, ?, ?)`,
    args: [hashToken(sessionKey), h, Date.now()],
  })
  const space = await getSpaceOwner(h)
  if (!space) throw new HttpError(404, 'Link not found')
  return {
    space,
    ownerKey: sessionKey,
    recoveryPath: `/recover?handle=${h}&key=${sessionKey}`,
  }
}

export async function accessDemo(rawHandle: string) {
  const h = sanitizeHandle(rawHandle)
  const key = DEMO_OWNER_KEYS[h]
  if (!key) throw new HttpError(403, 'Not a demo profile')
  const space = await verifyOwner(h, key)
  return {
    space,
    ownerKey: key,
    recoveryPath: `/recover?handle=${space.handle}&key=${key}`,
  }
}

export async function updateSpace(
  handle: string,
  patch: {
    displayName?: string
    theme?: string
    signedOnly?: boolean
    email?: string
    password?: string
  }
): Promise<SpaceOwner> {
  const db = await getDb()
  const h = sanitizeHandle(handle)
  if (patch.displayName !== undefined) {
    const dn = (patch.displayName.trim() || formatDisplayName(h)).slice(0, 36)
    await db.execute({
      sql: `UPDATE spaces SET display_name = ? WHERE handle = ?`,
      args: [dn, h],
    })
  }
  if (patch.theme !== undefined && validTheme(patch.theme)) {
    await db.execute({
      sql: `UPDATE spaces SET theme = ? WHERE handle = ?`,
      args: [patch.theme, h],
    })
  }
  if (patch.signedOnly !== undefined) {
    await db.execute({
      sql: `UPDATE spaces SET signed_only = ? WHERE handle = ?`,
      args: [patch.signedOnly ? 1 : 0, h],
    })
  }
  if (patch.email !== undefined) {
    await db.execute({
      sql: `UPDATE spaces SET email = ? WHERE handle = ?`,
      args: [patch.email.trim().slice(0, 120), h],
    })
  }
  if (patch.password !== undefined) {
    const pw = patch.password.trim()
    if ([...pw].length >= 4) {
      await db.execute({
        sql: `UPDATE spaces SET password_hash = ? WHERE handle = ?`,
        args: [hashPassword(pw), h],
      })
    }
  }
  const updated = await getSpaceOwner(h)
  if (!updated) throw new HttpError(404, 'Space not found')
  return updated
}

export function parseSpotifyUrl(raw: string): {
  kind: string
  id: string
  canonical: string
  embed: string
} | null {
  const s = (raw || '').trim()
  if (!s) return null
  const uriMatch = s.match(/^spotify:(playlist|track|album):([a-zA-Z0-9]+)$/i)
  const urlMatch = s.match(
    /open\.spotify\.com\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(playlist|track|album)\/([a-zA-Z0-9]+)/i
  )
  const m = uriMatch ?? urlMatch
  if (!m) return null
  const kind = m[1].toLowerCase()
  const id = m[2]
  return {
    kind,
    id,
    canonical: `https://open.spotify.com/${kind}/${id}`,
    embed: `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`,
  }
}

const oembedCache = new Map<string, SpotifyMeta>()
export async function resolveSpotifyOEmbed(rawUrl: string): Promise<SpotifyMeta | null> {
  const parsed = parseSpotifyUrl(rawUrl)
  if (!parsed) return null
  const cached = oembedCache.get(parsed.canonical)
  if (cached) return cached

  const meta: SpotifyMeta = {
    spotifyId: parsed.id,
    spotifyKind: parsed.kind,
    canonicalUrl: parsed.canonical,
    embedUrl: parsed.embed,
  }

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 3500)
    const resp = await fetch(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(parsed.canonical)}`,
      {
        headers: { 'User-Agent': 'Trove/1.0' },
        signal: controller.signal,
      }
    )
    clearTimeout(timer)
    if (resp.ok) {
      const data = (await resp.json()) as { title?: string; thumbnail_url?: string }
      if (data.title) meta.title = data.title
      if (data.thumbnail_url) meta.thumbnailUrl = data.thumbnail_url
    }
  } catch {
    // Graceful fallback if Spotify oEmbed times out
  }

  oembedCache.set(parsed.canonical, meta)
  return meta
}

export async function createMessage(
  rawHandle: string,
  input: Record<string, unknown>,
  clientIp: string
): Promise<TroveMessageRow> {
  const db = await getDb()
  const sp = await getSpacePublic(rawHandle)
  if (!sp) throw new HttpError(404, 'Link not found')

  if (input.website) throw new HttpError(400, 'Spam rejected')
  const rawKind = String(input.kind || 'wish')
  const kind = rawKind === 'memory' || rawKind === 'note' ? rawKind : 'wish'
  const body = String(input.body || '').trim()
  if ([...body].length < 2) throw new HttpError(400, 'Message is too short')
  if ([...body].length > 500) throw new HttpError(400, 'Message exceeds 500 characters')

  const rawMode = String(input.senderMode || 'anonymous')
  const senderMode =
    rawMode === 'signed' || rawMode === 'clue' ? rawMode : 'anonymous'
  if (sp.signedOnly && senderMode !== 'signed') {
    throw new HttpError(400, 'This link only accepts signed messages')
  }

  const senderName = String(input.senderName || '').trim().slice(0, 48)
  const cluePrompt = String(input.cluePrompt || '').trim().slice(0, 60)
  const clueText = String(input.clueText || '').trim().slice(0, 100)
  const songTitle = String(input.songTitle || '').trim().slice(0, 80)
  const doodle = String(input.doodle || 'arc').trim() || 'arc'
  const vNum = Number(input.variant)
  const variant = vNum >= 1 && vNum <= 6 ? Math.floor(vNum) : 1

  if (senderMode === 'signed' && !senderName) {
    throw new HttpError(400, 'Please add your name')
  }
  if (senderMode === 'clue' && !clueText) {
    throw new HttpError(400, 'Please add a clue, nickname, or emoji')
  }

  const msg: TroveMessageRow = {
    id: `msg_${randomHex(8)}`,
    handle: sp.handle,
    kind,
    body,
    senderMode,
    ...(senderName ? { senderName } : {}),
    ...(cluePrompt ? { cluePrompt } : {}),
    ...(clueText ? { clueText } : {}),
    variant,
    doodle,
    ...(songTitle ? { songTitle } : {}),
    opened: false,
    clueRevealed: false,
    keptClose: false,
    pinned: false,
    archived: false,
    reactions: 1,
    createdAt: Date.now(),
  }

  await db.execute({
    sql: `INSERT INTO messages (
            id, handle, kind, body, sender_mode, sender_name, clue_prompt, clue_text,
            variant, doodle, song_title, opened, clue_revealed, kept_close, pinned,
            archived, reported, reactions, ip_hash, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, 0, 0, 1, ?, ?)`,
    args: [
      msg.id,
      msg.handle,
      msg.kind,
      msg.body,
      msg.senderMode,
      senderName,
      cluePrompt,
      clueText,
      msg.variant,
      doodle,
      songTitle,
      hashToken(clientIp).slice(0, 16),
      msg.createdAt,
    ],
  })

  return msg
}

export async function createPlaylist(
  rawHandle: string,
  input: Record<string, unknown>,
  clientIp: string
): Promise<PlaylistDropRow> {
  const db = await getDb()
  const sp = await getSpacePublic(rawHandle)
  if (!sp) throw new HttpError(404, 'Link not found')

  if (input.website) throw new HttpError(400, 'Spam rejected')
  const spotifyUrl = String(input.spotifyUrl || '').trim()
  const parsed = parseSpotifyUrl(spotifyUrl)
  if (!parsed) {
    throw new HttpError(400, 'Please paste a valid Spotify playlist, album, or track link')
  }

  let title = String(input.title || '').trim()
  let thumbnailUrl = String(input.thumbnailUrl || '').trim()
  if (!title || !thumbnailUrl) {
    const meta = await resolveSpotifyOEmbed(parsed.canonical)
    if (meta) {
      if (!title && meta.title) title = meta.title
      if (!thumbnailUrl && meta.thumbnailUrl) thumbnailUrl = meta.thumbnailUrl
    }
  }
  title = (title || 'Soundtrack Drop').slice(0, 100)
  const note = (String(input.note || '').trim() || 'Queued up for your heavy rotation.').slice(0, 180)
  const vibe = (String(input.vibe || '').trim() || 'Good vibes only').slice(0, 40)
  const rawTracks = Number(input.trackCount)
  const trackCount = rawTracks >= 1 && rawTracks <= 250 ? Math.floor(rawTracks) : 12
  const rawMode = String(input.senderMode || 'anonymous')
  const senderMode =
    rawMode === 'signed' || rawMode === 'clue' ? rawMode : 'anonymous'
  const senderName =
    senderMode === 'signed'
      ? (String(input.senderName || '').trim() || 'A friend').slice(0, 48)
      : String(input.senderName || '').trim().slice(0, 48)
  const clueText = String(input.clueText || '').trim().slice(0, 100)
  const vNum = Number(input.variant)
  const variant = vNum >= 1 && vNum <= 6 ? Math.floor(vNum) : 1

  const pl: PlaylistDropRow = {
    id: `pl_${randomHex(8)}`,
    handle: sp.handle,
    title,
    spotifyUrl: parsed.canonical,
    spotifyKind: parsed.kind,
    spotifyId: parsed.id,
    embedUrl: parsed.embed,
    ...(thumbnailUrl ? { thumbnailUrl } : {}),
    note,
    vibe,
    trackCount,
    senderMode,
    ...(senderName ? { senderName } : {}),
    ...(clueText ? { clueText } : {}),
    variant,
    likes: 1,
    createdAt: Date.now(),
  }

  await db.execute({
    sql: `INSERT INTO playlists (
            id, handle, title, spotify_url, spotify_kind, spotify_id, embed_url, thumbnail_url,
            note, vibe, track_count, sender_mode, sender_name, clue_text, variant, likes,
            reported, ip_hash, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)`,
    args: [
      pl.id,
      pl.handle,
      pl.title,
      pl.spotifyUrl,
      pl.spotifyKind,
      pl.spotifyId,
      pl.embedUrl,
      thumbnailUrl,
      pl.note,
      pl.vibe,
      pl.trackCount,
      pl.senderMode,
      senderName,
      clueText,
      pl.variant,
      hashToken(clientIp).slice(0, 16),
      pl.createdAt,
    ],
  })

  return pl
}

async function queryMessages(db: DbExecutor, handle: string, archivedOnly: boolean): Promise<TroveMessageRow[]> {
  const res = await db.execute({
    sql: `SELECT id, handle, kind, body, sender_mode, sender_name, clue_prompt, clue_text,
                 variant, doodle, song_title, opened, clue_revealed, kept_close, pinned,
                 archived, reactions, created_at
            FROM messages
           WHERE handle = ? AND archived = ? AND reported = 0
           ORDER BY pinned DESC, created_at DESC`,
    args: [handle, archivedOnly ? 1 : 0],
  })

  return res.rows.map((r) => {
    const senderName = String(r.sender_name || '')
    const cluePrompt = String(r.clue_prompt || '')
    const clueText = String(r.clue_text || '')
    const songTitle = String(r.song_title || '')
    const doodle = String(r.doodle || '')
    return {
      id: String(r.id),
      handle: String(r.handle),
      kind: String(r.kind),
      body: String(r.body),
      senderMode: String(r.sender_mode),
      ...(senderName ? { senderName } : {}),
      ...(cluePrompt ? { cluePrompt } : {}),
      ...(clueText ? { clueText } : {}),
      variant: Number(r.variant),
      ...(doodle ? { doodle } : {}),
      ...(songTitle ? { songTitle } : {}),
      opened: Number(r.opened) === 1,
      clueRevealed: Number(r.clue_revealed) === 1,
      keptClose: Number(r.kept_close) === 1,
      pinned: Number(r.pinned) === 1,
      archived: Number(r.archived) === 1,
      reactions: Number(r.reactions),
      createdAt: Number(r.created_at),
    }
  })
}

async function queryPlaylists(db: DbExecutor, handle: string): Promise<PlaylistDropRow[]> {
  const res = await db.execute({
    sql: `SELECT id, handle, title, spotify_url, spotify_kind, spotify_id, embed_url, thumbnail_url,
                 note, vibe, track_count, sender_mode, sender_name, clue_text, variant, likes, created_at
            FROM playlists
           WHERE handle = ? AND reported = 0
           ORDER BY created_at DESC`,
    args: [handle],
  })

  return res.rows.map((r) => {
    const thumbnailUrl = String(r.thumbnail_url || '')
    const senderName = String(r.sender_name || '')
    const clueText = String(r.clue_text || '')
    return {
      id: String(r.id),
      handle: String(r.handle),
      title: String(r.title),
      spotifyUrl: String(r.spotify_url),
      spotifyKind: String(r.spotify_kind),
      spotifyId: String(r.spotify_id),
      embedUrl: String(r.embed_url),
      ...(thumbnailUrl ? { thumbnailUrl } : {}),
      note: String(r.note),
      vibe: String(r.vibe),
      trackCount: Number(r.track_count),
      senderMode: String(r.sender_mode),
      ...(senderName ? { senderName } : {}),
      ...(clueText ? { clueText } : {}),
      variant: Number(r.variant),
      likes: Number(r.likes),
      createdAt: Number(r.created_at),
    }
  })
}

export async function getInbox(rawHandle: string) {
  const db = await getDb()
  const space = await getSpaceOwner(rawHandle)
  if (!space) throw new HttpError(404, 'Inbox not found')
  const [messages, archived, playlists] = await Promise.all([
    queryMessages(db, space.handle, false),
    queryMessages(db, space.handle, true),
    queryPlaylists(db, space.handle),
  ])
  return { space, messages, archived, playlists }
}

export async function patchMessage(
  rawHandle: string,
  msgId: string,
  patch: {
    opened?: boolean
    clueRevealed?: boolean
    keptClose?: boolean
    pinned?: boolean
    archived?: boolean
    reactDelta?: number
  }
) {
  const db = await getDb()
  const h = sanitizeHandle(rawHandle)
  if (patch.opened !== undefined) {
    await db.execute({
      sql: `UPDATE messages SET opened = ? WHERE id = ? AND handle = ?`,
      args: [patch.opened ? 1 : 0, msgId, h],
    })
  }
  if (patch.clueRevealed !== undefined) {
    await db.execute({
      sql: `UPDATE messages SET clue_revealed = ? WHERE id = ? AND handle = ?`,
      args: [patch.clueRevealed ? 1 : 0, msgId, h],
    })
  }
  if (patch.keptClose !== undefined) {
    await db.execute({
      sql: `UPDATE messages SET kept_close = ? WHERE id = ? AND handle = ?`,
      args: [patch.keptClose ? 1 : 0, msgId, h],
    })
  }
  if (patch.pinned !== undefined) {
    await db.execute({
      sql: `UPDATE messages SET pinned = ? WHERE id = ? AND handle = ?`,
      args: [patch.pinned ? 1 : 0, msgId, h],
    })
  }
  if (patch.archived !== undefined) {
    await db.execute({
      sql: `UPDATE messages SET archived = ? WHERE id = ? AND handle = ?`,
      args: [patch.archived ? 1 : 0, msgId, h],
    })
  }
  if (patch.reactDelta) {
    await db.execute({
      sql: `UPDATE messages SET reactions = MAX(0, reactions + ?) WHERE id = ? AND handle = ?`,
      args: [Math.floor(patch.reactDelta), msgId, h],
    })
  }
}

export async function deleteMessage(rawHandle: string, msgId: string) {
  const db = await getDb()
  await db.execute({
    sql: `DELETE FROM messages WHERE id = ? AND handle = ?`,
    args: [msgId, sanitizeHandle(rawHandle)],
  })
}

export async function reportMessage(rawHandle: string, msgId: string, reason: string) {
  const db = await getDb()
  await db.execute({
    sql: `UPDATE messages SET reported = 1, report_reason = ? WHERE id = ? AND handle = ?`,
    args: [(reason || '').trim() || 'unspecified', msgId, sanitizeHandle(rawHandle)],
  })
}

export async function likePlaylist(rawHandle: string, plId: string) {
  const db = await getDb()
  await db.execute({
    sql: `UPDATE playlists SET likes = likes + 1 WHERE id = ? AND handle = ?`,
    args: [plId, sanitizeHandle(rawHandle)],
  })
}

export async function deletePlaylist(rawHandle: string, plId: string) {
  const db = await getDb()
  await db.execute({
    sql: `DELETE FROM playlists WHERE id = ? AND handle = ?`,
    args: [plId, sanitizeHandle(rawHandle)],
  })
}

export async function reportPlaylist(rawHandle: string, plId: string, reason: string) {
  const db = await getDb()
  await db.execute({
    sql: `UPDATE playlists SET reported = 1, report_reason = ? WHERE id = ? AND handle = ?`,
    args: [(reason || '').trim() || 'unspecified', plId, sanitizeHandle(rawHandle)],
  })
}

export async function seedSampleForOwner(rawHandle: string) {
  const db = await getDb()
  const h = sanitizeHandle(rawHandle)
  const res = await db.execute({
    sql: `SELECT COUNT(*) AS cnt FROM messages WHERE handle = ?`,
    args: [h],
  })
  if (Number(res.rows[0]?.cnt ?? 0) === 0) {
    await insertSeedItems(db, h, Date.now())
  }
}

export function verifyAdminSecret(providedToken: string): void {
  ensureDotEnvLoaded()
  const expected = (process.env.ADMIN_SECRET || '').trim()
  if (!expected) {
    throw new HttpError(
      503,
      'ADMIN_SECRET is not configured yet. Add ADMIN_SECRET in Vercel → Settings → Environment Variables (or your local .env file) and redeploy.'
    )
  }
  const token = (providedToken || '').trim()
  if (!token) {
    throw new HttpError(401, 'Admin secret required')
  }
  const a = Buffer.from(token, 'utf8')
  const b = Buffer.from(expected, 'utf8')
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new HttpError(401, 'Invalid admin secret')
  }
}

export async function getAdminStats() {
  const db = await getDb()
  const now = Date.now()
  const dayAgo = now - 24 * 3_600_000
  const weekAgo = now - 7 * 24 * 3_600_000

  const utcDay = (ts: number) => new Date(ts).toISOString().slice(0, 10)
  const baseDate = new Date()
  baseDate.setUTCHours(0, 0, 0, 0)

  const daily: { date: string; users: number; notes: number; playlists: number }[] = []
  const dailyMap = new Map<string, { date: string; users: number; notes: number; playlists: number }>()
  for (let i = 13; i >= 0; i--) {
    const d = new Date(baseDate.getTime() - i * 86_400_000).toISOString().slice(0, 10)
    const pt = { date: d, users: 0, notes: 0, playlists: 0 }
    daily.push(pt)
    dailyMap.set(d, pt)
  }

  const [spRes, msgRes, plRes] = await Promise.all([
    db.execute({
      sql: `SELECT handle, display_name, theme, password_hash, is_demo, created_at FROM spaces ORDER BY created_at DESC`,
      args: [],
    }),
    db.execute({
      sql: `SELECT id, handle, kind, sender_mode, opened, clue_revealed, reported, created_at FROM messages`,
      args: [],
    }),
    db.execute({
      sql: `SELECT id, handle, likes, reported, created_at FROM playlists`,
      args: [],
    }),
  ])

  const users = {
    totalReal: 0,
    demoCount: 0,
    last24h: 0,
    last7d: 0,
    withPassword: 0,
    quickOnly: 0,
  }
  const themes: Record<ThemeId, number> = {
    lanterns: 0,
    receipt: 0,
    paper: 0,
    mixtape: 0,
  }

  const demoSet = new Set<string>()
  const realSpaces: {
    handle: string
    displayName: string
    theme: ThemeId
    hasPassword: boolean
    createdAt: number
  }[] = []

  for (const r of spRes.rows) {
    const handle = String(r.handle)
    const isDemo = Number(r.is_demo) === 1
    if (isDemo) {
      users.demoCount++
      demoSet.add(handle)
      continue
    }
    const createdAt = Number(r.created_at)
    const hasPass = String(r.password_hash || '').length > 0
    const rawTheme = String(r.theme || 'lanterns')
    const theme: ThemeId = validTheme(rawTheme) ? rawTheme : 'lanterns'

    users.totalReal++
    if (createdAt >= dayAgo) users.last24h++
    if (createdAt >= weekAgo) users.last7d++
    if (hasPass) users.withPassword++
    else users.quickOnly++
    themes[theme]++

    const pt = dailyMap.get(utcDay(createdAt))
    if (pt) pt.users++

    realSpaces.push({
      handle,
      displayName: String(r.display_name || handle),
      theme,
      hasPassword: hasPass,
      createdAt,
    })
  }

  const notes = {
    totalReal: 0,
    includingDemos: 0,
    last24h: 0,
    last7d: 0,
    openedReal: 0,
    cluesRevealedReal: 0,
    reportedTotal: 0,
    byKind: { wish: 0, memory: 0, note: 0 },
    bySenderMode: { anonymous: 0, clue: 0, signed: 0 },
  }
  const noteCounts = new Map<string, number>()
  const unopenedCounts = new Map<string, number>()

  for (const r of msgRes.rows) {
    if (Number(r.reported) === 1) {
      notes.reportedTotal++
      continue
    }
    notes.includingDemos++
    const id = String(r.id)
    const handle = String(r.handle)
    if (demoSet.has(handle) || id.startsWith('seed_')) continue

    const createdAt = Number(r.created_at)
    notes.totalReal++
    noteCounts.set(handle, (noteCounts.get(handle) || 0) + 1)
    if (Number(r.opened) === 1) notes.openedReal++
    else unopenedCounts.set(handle, (unopenedCounts.get(handle) || 0) + 1)

    if (Number(r.clue_revealed) === 1) notes.cluesRevealedReal++
    if (createdAt >= dayAgo) notes.last24h++
    if (createdAt >= weekAgo) notes.last7d++

    const kind = String(r.kind)
    if (kind === 'memory') notes.byKind.memory++
    else if (kind === 'note') notes.byKind.note++
    else notes.byKind.wish++

    const mode = String(r.sender_mode)
    if (mode === 'signed') notes.bySenderMode.signed++
    else if (mode === 'clue') notes.bySenderMode.clue++
    else notes.bySenderMode.anonymous++

    const pt = dailyMap.get(utcDay(createdAt))
    if (pt) pt.notes++
  }

  const playlists = {
    totalReal: 0,
    includingDemos: 0,
    last24h: 0,
    last7d: 0,
    totalLikesReal: 0,
  }
  const plCounts = new Map<string, number>()

  for (const r of plRes.rows) {
    if (Number(r.reported) === 1) continue
    playlists.includingDemos++
    const id = String(r.id)
    const handle = String(r.handle)
    if (demoSet.has(handle) || id.startsWith('seed_')) continue

    const createdAt = Number(r.created_at)
    playlists.totalReal++
    playlists.totalLikesReal += Number(r.likes || 0)
    plCounts.set(handle, (plCounts.get(handle) || 0) + 1)
    if (createdAt >= dayAgo) playlists.last24h++
    if (createdAt >= weekAgo) playlists.last7d++

    const pt = dailyMap.get(utcDay(createdAt))
    if (pt) pt.playlists++
  }

  const recentSpaces = realSpaces.slice(0, 25).map((sp) => ({
    ...sp,
    notesCount: noteCounts.get(sp.handle) || 0,
    unopenedCount: unopenedCounts.get(sp.handle) || 0,
    playlistsCount: plCounts.get(sp.handle) || 0,
  }))

  return {
    generatedAt: now,
    users,
    notes,
    playlists,
    themes,
    daily,
    recentSpaces,
  }
}

export async function listSitemapHandles(limit = 100): Promise<string[]> {
  try {
    const db = await getDb()
    const res = await db.execute({
      sql: `SELECT handle FROM spaces ORDER BY is_demo DESC, created_at DESC LIMIT ?`,
      args: [limit],
    })
    return res.rows.map((r) => String(r.handle)).filter(Boolean)
  } catch {
    return ['mara', 'gerald', 'amara', 'devon']
  }
}
