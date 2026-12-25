import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { initWasm, Resvg } from '@resvg/resvg-wasm'
import type { SpacePublic, ThemeId } from './db.js'

const require = createRequire(import.meta.url)

function escXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function cleanHost(origin: string): string {
  return origin.replace(/^https?:\/\//i, '').replace(/\/+$/, '') || 'trove.app'
}

function truncate(s: string, max: number): string {
  const chars = [...s]
  if (chars.length <= max) return s
  return `${chars.slice(0, max - 1).join('')}…`
}

let wasmInitPromise: Promise<void> | null = null
function ensureWasmReady(): Promise<void> {
  if (!wasmInitPromise) {
    const wasmPath = require.resolve('@resvg/resvg-wasm/index_bg.wasm')
    const wasmBytes = fs.readFileSync(wasmPath)
    wasmInitPromise = initWasm(wasmBytes).catch((err) => {
      wasmInitPromise = null
      throw err
    })
  }
  return wasmInitPromise
}

let cachedFontBuffers: Uint8Array[] | null = null
function getFontBuffers(): Uint8Array[] {
  if (cachedFontBuffers) return cachedFontBuffers
  const candidates = [
    path.join(process.cwd(), 'server', 'internal', 'og', 'fonts'),
    path.resolve('server', 'internal', 'og', 'fonts'),
  ]
  for (const dir of candidates) {
    if (fs.existsSync(dir)) {
      const buffers = ['sans-medium.ttf', 'sans-bold.ttf', 'sans-extrabold.ttf']
        .map((f) => path.join(dir, f))
        .filter((p) => fs.existsSync(p))
        .map((p) => new Uint8Array(fs.readFileSync(p)))
      if (buffers.length > 0) {
        cachedFontBuffers = buffers
        return buffers
      }
    }
  }
  cachedFontBuffers = []
  return []
}

export async function renderSpaceOgPng(
  space: SpacePublic | null,
  origin: string,
  linkKind: 'message' | 'mixtape'
): Promise<Buffer> {
  await ensureWasmReady()
  const theme: ThemeId = space?.theme ?? 'lanterns'
  const svg =
    linkKind === 'mixtape' || theme === 'mixtape'
      ? buildRecordMixSvg(space, origin, linkKind)
      : theme === 'receipt'
        ? buildReceiptSvg(space, origin)
        : buildPeeledStickySvg(space, origin, theme === 'paper')

  const fontBuffers = getFontBuffers()
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
    font: {
      fontBuffers,
      defaultFontFamily: 'Plus Jakarta Sans',
    },
  })
  const rendered = resvg.render()
  const png = Buffer.from(rendered.asPng())
  rendered.free()
  resvg.free()
  return png
}

function buildPeeledStickySvg(
  space: SpacePublic | null,
  origin: string,
  isPaper: boolean
): string {
  const host = cleanHost(origin)
  const topInk = isPaper ? '#161310' : '#FFFFFF'
  const topMuted = isPaper ? '#5C5347' : '#B8C0BE'

  const gridLines: string[] = []
  if (isPaper) {
    for (let x = 0; x <= 1200; x += 56) {
      gridLines.push(
        `<line x1="${x}" y1="0" x2="${x}" y2="630" stroke="#705936" stroke-opacity="0.09" stroke-width="1"/>`
      )
    }
    for (let y = 0; y <= 630; y += 56) {
      gridLines.push(
        `<line x1="0" y1="${y}" x2="1200" y2="${y}" stroke="#705936" stroke-opacity="0.09" stroke-width="1"/>`
      )
    }
  }

  const rings: string[] = []
  if (!isPaper) {
    for (let i = 0; i < 8; i++) {
      const r = 90 + i * 38
      rings.push(
        `<circle cx="1060" cy="105" r="${r}" fill="none" stroke="#E1AE54" stroke-opacity="0.16" stroke-width="1.4"/>`
      )
    }
  }

  const kicker = space
    ? truncate(`FOR ${space.displayName.toUpperCase()}  ·  FULL CHEST OR HIDE FACE`, 50)
    : 'HONEST NOTES, SECRET CLUES & SPOTIFY MIXTAPES'
  const line1 = space ? 'Tell me something honest' : 'Somebody left a light on'
  const line2 = space ? '(or drop a small clue).' : 'for you.'
  const sub = space
    ? truncate(
        `Drop a good wish, sweet memory, or secret gist (${space.activity.total} sent so far).`,
        74
      )
    : 'Claim your personal link in 10 seconds — quick open or login.'
  const linkLabel = space ? `${host}/${space.handle}` : host

  // Sticky note box centered at (600, 318), size 910x412 (x=145..1055, y=112..524), bottom-right peeled corner 48px
  const x0 = 145
  const y0 = 112
  const w = 910
  const h = 412
  const r = 14
  const peel = 48
  const x1 = x0 + w
  const y1 = y0 + h

  const notePath = [
    `M ${x0 + r} ${y0}`,
    `L ${x1 - r} ${y0}`,
    `Q ${x1} ${y0} ${x1} ${y0 + r}`,
    `L ${x1} ${y1 - peel}`,
    `L ${x1 - peel} ${y1}`,
    `L ${x0 + r} ${y1}`,
    `Q ${x0} ${y1} ${x0} ${y1 - r}`,
    `L ${x0} ${y0 + r}`,
    `Q ${x0} ${y0} ${x0 + r} ${y0}`,
    'Z',
  ].join(' ')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bgDark" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0%" stop-color="#14110B"/>
      <stop offset="55%" stop-color="#0E1515"/>
      <stop offset="100%" stop-color="#091618"/>
    </linearGradient>
    <linearGradient id="bgPaper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#F6F1E7"/>
      <stop offset="100%" stop-color="#EFE8DA"/>
    </linearGradient>
    <radialGradient id="amberSpot" cx="22%" cy="19%" r="52%">
      <stop offset="0%" stop-color="#DA9426" stop-opacity="0.30"/>
      <stop offset="100%" stop-color="#DA9426" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="tealSpot" cx="82%" cy="82%" r="52%">
      <stop offset="0%" stop-color="#18766C" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="#18766C" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="flapGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFE5A8"/>
      <stop offset="100%" stop-color="#CF8000"/>
    </linearGradient>
    <filter id="noteShadow" x="-10%" y="-10%" width="120%" height="130%">
      <feDropShadow dx="0" dy="18" stdDeviation="18" flood-color="#050403" flood-opacity="${isPaper ? '0.20' : '0.46'}"/>
    </filter>
  </defs>

  <rect width="1200" height="630" fill="url(#${isPaper ? 'bgPaper' : 'bgDark'})"/>
  ${
    isPaper
      ? `${gridLines.join('')}
         <line x1="24" y1="0" x2="24" y2="630" stroke="#A88444" stroke-opacity="0.35" stroke-width="1.5"/>
         <line x1="32" y1="0" x2="32" y2="630" stroke="#A88444" stroke-opacity="0.35" stroke-width="1.5"/>
         <line x1="1168" y1="0" x2="1168" y2="630" stroke="#A88444" stroke-opacity="0.35" stroke-width="1.5"/>
         <line x1="1176" y1="0" x2="1176" y2="630" stroke="#A88444" stroke-opacity="0.35" stroke-width="1.5"/>`
      : `<rect width="1200" height="630" fill="url(#amberSpot)"/>
         <rect width="1200" height="630" fill="url(#tealSpot)"/>
         ${rings.join('')}`
  }

  <text x="74" y="58" fill="${topInk}" font-family="Plus Jakarta Sans" font-weight="700" font-size="28">Trove</text>
  <text x="1126" y="56" text-anchor="end" fill="${topMuted}" font-family="Plus Jakarta Sans" font-weight="500" font-size="19">NOTES · CLUES · MIX</text>

  <g transform="rotate(-1.35 600 318)">
    <path d="${notePath}" fill="#FFA800" filter="url(#noteShadow)"/>
    <polygon points="${x1 - peel - 8},${y1} ${x1 - peel},${y1 - peel - 6} ${x1},${y1 - peel}" fill="#000000" fill-opacity="0.15"/>
    <polygon points="${x1 - peel},${y1} ${x1 - peel + 3},${y1 - peel + 3} ${x1},${y1 - peel}" fill="url(#flapGrad)"/>

    <rect x="508" y="${y0 - 18}" width="184" height="36" rx="2" transform="rotate(0.9 600 ${y0})" fill="${isPaper ? '#DAD4C8' : '#FFFFFF'}" fill-opacity="${isPaper ? '0.74' : '0.26'}"/>

    <text x="208" y="178" fill="#4A3608" font-family="Plus Jakarta Sans" font-weight="700" font-size="17">${escXml(kicker)}</text>
    <text x="208" y="256" fill="#14110A" font-family="Plus Jakarta Sans" font-weight="800" font-size="52">${escXml(line1)}</text>
    <text x="208" y="318" fill="#14110A" font-family="Plus Jakarta Sans" font-weight="800" font-size="52">${escXml(line2)}</text>
    <text x="208" y="396" fill="#4A3608" font-family="Plus Jakarta Sans" font-weight="500" font-size="22">${escXml(sub)}</text>
  </g>

  <text x="600" y="578" text-anchor="middle" fill="${topInk}" font-family="Plus Jakarta Sans" font-weight="700" font-size="18">${escXml(truncate(linkLabel, 48))}</text>
  <text x="600" y="605" text-anchor="middle" fill="${topMuted}" font-family="Plus Jakarta Sans" font-weight="500" font-size="16">Tap the link on my status to leave a note</text>
</svg>`
}

function buildRecordMixSvg(
  space: SpacePublic | null,
  origin: string,
  linkKind: 'message' | 'mixtape'
): string {
  const host = cleanHost(origin)
  const ownerName = truncate(space?.displayName ?? 'Trove', 15)
  const handle = space?.handle ?? 'demo'
  const plCount = space?.activity.playlists ?? 0
  const totalNotes = space?.activity.total ?? 0
  const suffix = linkKind === 'mixtape' ? '/mixtape' : ''
  const linkLabel = truncate(`${host}/${handle}${suffix}`, 30)

  const chinTitle = linkKind === 'mixtape' ? 'The Mixtape' : 'Liner Notes'
  const chinSub =
    linkKind === 'mixtape'
      ? `${plCount} records · Add yours`
      : `${totalNotes} notes · Add yours`

  const grooves: string[] = []
  for (let r = 76; r <= 202; r += 3.5) {
    const bright = Math.round(r) % 2 === 0
    grooves.push(
      `<circle cx="672" cy="302" r="${r}" fill="none" stroke="${bright ? '#FFF0D6' : '#18110B'}" stroke-opacity="${bright ? '0.22' : '0.45'}" stroke-width="1.3"/>`
    )
  }

  const segs: string[] = []
  for (let i = 0; i < 8; i++) {
    const sx = 456 + i * 34
    segs.push(
      `<rect x="${sx}" y="580" width="24" height="3.5" rx="1.75" fill="#F4EFE6" fill-opacity="${i === 0 ? '0.96' : '0.24'}"/>`
    )
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="studioBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#071114"/>
      <stop offset="50%" stop-color="#0E2025"/>
      <stop offset="100%" stop-color="#050B0D"/>
    </linearGradient>
    <radialGradient id="tealGlow" cx="40%" cy="38%" r="48%">
      <stop offset="0%" stop-color="#225862" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="#225862" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="vinylMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#3B291A"/>
      <stop offset="28%" stop-color="#EED5B5"/>
      <stop offset="52%" stop-color="#7D5A38"/>
      <stop offset="78%" stop-color="#F2DAC0"/>
      <stop offset="100%" stop-color="#2E2015"/>
    </linearGradient>
    <linearGradient id="coverWindow" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stop-color="#0C2027"/>
      <stop offset="100%" stop-color="#081115"/>
    </linearGradient>
    <radialGradient id="coverWarm" cx="72%" cy="30%" r="65%">
      <stop offset="0%" stop-color="#E09B54" stop-opacity="0.30"/>
      <stop offset="100%" stop-color="#E09B54" stop-opacity="0"/>
    </radialGradient>
    <filter id="deepShadow" x="-15%" y="-15%" width="135%" height="135%">
      <feDropShadow dx="10" dy="20" stdDeviation="18" flood-color="#020405" flood-opacity="0.62"/>
    </filter>
  </defs>

  <rect width="1200" height="630" fill="url(#studioBg)"/>
  <rect width="1200" height="630" fill="url(#tealGlow)"/>

  <text x="64" y="54" fill="#F4EFE6" font-family="Plus Jakarta Sans" font-weight="700" font-size="28">Trove</text>
  <text x="1136" y="52" text-anchor="end" fill="#9BAAB0" font-family="Plus Jakarta Sans" font-weight="500" font-size="18">RECORD MIX</text>

  <!-- Peeking Metallic Bronze-Gold Grooved Vinyl Disc -->
  <g filter="url(#deepShadow)">
    <circle cx="672" cy="302" r="206" fill="url(#vinylMetal)"/>
    ${grooves.join('')}
    <circle cx="672" cy="302" r="204.5" fill="none" stroke="#FFEED6" stroke-opacity="0.32" stroke-width="2"/>
    <circle cx="672" cy="302" r="72" fill="#12100E"/>
    <circle cx="672" cy="302" r="60" fill="none" stroke="#DAB484" stroke-opacity="0.36" stroke-width="1.5"/>
    <circle cx="672" cy="302" r="12" fill="#070B0D"/>
  </g>

  <!-- Tilted Cream Polaroid Record Sleeve -->
  <g transform="rotate(-2.1 512 298)">
    <rect x="302" y="64" width="420" height="468" rx="6" fill="#F4EFE6" filter="url(#deepShadow)"/>
    <rect x="318" y="80" width="388" height="353" rx="3" fill="url(#coverWindow)"/>
    <rect x="318" y="80" width="388" height="353" rx="3" fill="url(#coverWarm)"/>

    <!-- Studio light-tube line accent -->
    <line x1="406" y1="196" x2="704" y2="146" stroke="#FFFFFF" stroke-opacity="0.72" stroke-width="3.5" stroke-linecap="round"/>

    <!-- Top-left white badge + link -->
    <rect x="334" y="96" width="18" height="18" rx="4" fill="#FFFFFF"/>
    <circle cx="343" cy="105" r="4" fill="#0C2027"/>
    <text x="360" y="111" fill="#FFFFFF" font-family="Plus Jakarta Sans" font-weight="700" font-size="16">${escXml(linkLabel)}</text>

    <!-- Hero Cover Typography -->
    <text x="336" y="344" fill="#CBD7DC" font-family="Plus Jakarta Sans" font-weight="500" font-size="21">Drop a Spotify track or playlist</text>
    <text x="336" y="404" fill="#FFFFFF" font-family="Plus Jakarta Sans" font-weight="800" font-size="50">${escXml(ownerName)}</text>

    <!-- Bottom Polaroid Chin Strip -->
    <rect x="318" y="446" width="48" height="48" rx="4" fill="#131B20"/>
    <rect x="326" y="472" width="4" height="12" rx="2" fill="#E6A95C"/>
    <rect x="333" y="462" width="4" height="22" rx="2" fill="#E6A95C"/>
    <rect x="340" y="468" width="4" height="16" rx="2" fill="#E6A95C"/>
    <rect x="347" y="458" width="4" height="26" rx="2" fill="#E6A95C"/>
    <rect x="354" y="466" width="4" height="18" rx="2" fill="#E6A95C"/>

    <text x="380" y="469" fill="#141210" font-family="Plus Jakarta Sans" font-weight="800" font-size="22">${escXml(chinTitle)}</text>
    <text x="380" y="492" fill="#5B564F" font-family="Plus Jakarta Sans" font-weight="700" font-size="16">${escXml(chinSub)}</text>
    <text x="704" y="472" text-anchor="end" fill="#141210" font-family="Plus Jakarta Sans" font-weight="700" font-size="17">Side A</text>
  </g>

  <!-- Minimal Track Progress Bar -->
  <text x="412" y="588" fill="#F4EFE6" font-family="Plus Jakarta Sans" font-weight="700" font-size="17">01</text>
  ${segs.join('')}
  <text x="738" y="588" fill="#9BAAB0" font-family="Plus Jakarta Sans" font-weight="500" font-size="17">08</text>
</svg>`
}

function buildReceiptSvg(space: SpacePublic | null, origin: string): string {
  const host = cleanHost(origin)
  const ownerUpper = space ? `${space.displayName.toUpperCase()}’S` : 'YOUR'
  const handle = space?.handle ?? 'demo'
  const total = space?.activity.total ?? 0
  const linkLabel = `${host}/${handle}`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="roseBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FF5C9A"/>
      <stop offset="100%" stop-color="#E43879"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#roseBg)"/>
  <text x="74" y="58" fill="#14110E" font-family="Plus Jakarta Sans" font-weight="700" font-size="28">Trove</text>
  <text x="1126" y="56" text-anchor="end" fill="#14110E" font-family="Plus Jakarta Sans" font-weight="700" font-size="19">NO REFUNDS</text>

  <g transform="rotate(-1.0 600 320)">
    <rect x="164" y="128" width="900" height="412" rx="4" fill="#C22360"/>
    <rect x="150" y="114" width="900" height="412" rx="4" fill="#FBFAF2"/>
    <text x="208" y="176" fill="#5E5A52" font-family="Plus Jakarta Sans" font-weight="700" font-size="17">${escXml(truncate(`${ownerUpper} TAB  ·  NO REFUNDS, NO STORIES`, 54))}</text>
    <text x="208" y="254" fill="#14110E" font-family="Plus Jakarta Sans" font-weight="800" font-size="52">Tell me something honest</text>
    <text x="208" y="316" fill="#14110E" font-family="Plus Jakarta Sans" font-weight="800" font-size="52">(full chest or hide face).</text>
    <text x="208" y="390" fill="#5E5A52" font-family="Plus Jakarta Sans" font-weight="500" font-size="22">${escXml(`Ring up a wish, sweet memory, or secret clue (${total} items on tab).`)}</text>
    <text x="208" y="466" fill="#14110E" font-family="Plus Jakarta Sans" font-weight="700" font-size="19">${escXml(truncate(linkLabel, 48))}</text>
  </g>
</svg>`
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function injectMetaHtml(
  baseHtml: string,
  space: SpacePublic | null,
  origin: string,
  linkKind: 'message' | 'mixtape'
): string {
  let title = 'Trove — Honest Notes, Secret Clues & Spotify Mixtapes'
  let desc =
    'Claim your personal link, morph your theme, and collect honest wishes, secret clues, and Spotify playlists.'
  let imgUrl = `${origin}/og/default.png?v=4`
  let pageUrl = `${origin}/`

  if (space) {
    if (linkKind === 'mixtape') {
      title = `Drop a Spotify song or playlist on ${space.displayName}’s Mixtape — Trove`
      desc = `Recommend a Spotify song, album, or playlist for ${space.displayName}’s Mixtape (${space.activity.playlists} pressed so far) and sign the liner notes.`
      imgUrl = `${origin}/og/${space.handle}/mixtape.png?v=4&theme=${space.theme}&p=${space.activity.playlists}`
      pageUrl = `${origin}/${space.handle}/mixtape`
    } else {
      const themeLabel: Record<ThemeId, string> = {
        lanterns: 'night sky',
        receipt: 'receipt tab',
        paper: 'paper desk',
        mixtape: 'cassette crate',
      }
      title = `Leave an honest note or secret clue for ${space.displayName} — Trove`
      desc = `Talk am with full chest, drop a small clue, or hide face on ${space.displayName}’s ${themeLabel[space.theme] || 'Trove'} (${space.activity.total} notes so far).`
      imgUrl = `${origin}/og/${space.handle}.png?v=4&kind=message&theme=${space.theme}&n=${space.activity.total}`
      pageUrl = `${origin}/${space.handle}`
    }
  }

  const eTitle = escapeHtml(title)
  const eDesc = escapeHtml(desc)
  const eImg = escapeHtml(imgUrl)
  const eUrl = escapeHtml(pageUrl)

  const metaBlock = `
    <title>${eTitle}</title>
    <meta name="description" content="${eDesc}" />
    <link rel="canonical" href="${eUrl}" />
    <meta property="og:site_name" content="Trove" />
    <meta property="og:title" content="${eTitle}" />
    <meta property="og:description" content="${eDesc}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${eUrl}" />
    <meta property="og:image" content="${eImg}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${eTitle}" />
    <meta name="twitter:description" content="${eDesc}" />
    <meta name="twitter:image" content="${eImg}" />`

  let cleaned = baseHtml.replace(/<title>[\s\S]*?<\/title>/i, '')
  cleaned = cleaned.replace(/<link\s+rel="canonical"[^>]*>/gi, '')
  cleaned = cleaned.replace(/<meta\s+(?:name="description"|property="og:[^"]+"|name="twitter:[^"]+")[^>]*>/gi, '')
  return cleaned.replace('</head>', `${metaBlock}\n  </head>`)
}
