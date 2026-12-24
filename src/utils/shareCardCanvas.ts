import {
  getPlaylistSenderLabel,
  getSenderLabel,
  publicLinkDisplay,
  VARIANT_PALETTES,
} from '../data/catalog'
import type {
  ActivityCounts,
  PlaylistDrop,
  ShareFormat,
  SpaceOwner,
  TroveMessage,
  VariantId,
  WorldId,
} from '../types/trove'
import { preloadWorldFonts } from './fonts'

export type SharePayload =
  | { kind: 'invite-message'; headline: string; subline: string }
  | { kind: 'invite-mixtape'; headline: string; subline: string }
  | { kind: 'message'; message: TroveMessage; includeClue: boolean }
  | { kind: 'playlist'; playlist: PlaylistDrop }
  | { kind: 'summary'; activity: ActivityCounts; messages: TroveMessage[] }

function payloadLinkKind(payload: SharePayload): 'message' | 'mixtape' {
  return payload.kind === 'invite-mixtape' || payload.kind === 'playlist'
    ? 'mixtape'
    : 'message'
}

const DIMENSIONS: Record<ShareFormat, { w: number; h: number }> = {
  story: { w: 1080, h: 1920 },
  square: { w: 1080, h: 1080 },
}

const CARD_NOTE_COLORS: Record<VariantId, { bg: string; foldUnder: string; foldCrease: string; ink: string; muted: string }> = {
  1: {
    bg: '#FF6B35',
    foldUnder: '#FFD0B8',
    foldCrease: '#D94B18',
    ink: '#160903',
    muted: 'rgba(22, 9, 3, 0.72)',
  },
  2: {
    bg: '#A855F7',
    foldUnder: '#EBD5FF',
    foldCrease: '#7E22CE',
    ink: '#140524',
    muted: 'rgba(20, 5, 36, 0.72)',
  },
  3: {
    bg: '#FFA800',
    foldUnder: '#FFE29E',
    foldCrease: '#D18200',
    ink: '#14110A',
    muted: 'rgba(20, 17, 10, 0.72)',
  },
  4: {
    bg: '#FF5C8D',
    foldUnder: '#FFCADE',
    foldCrease: '#D62E63',
    ink: '#1F0610',
    muted: 'rgba(31, 6, 16, 0.72)',
  },
  5: {
    bg: '#2E7CF6',
    foldUnder: '#BBD6FF',
    foldCrease: '#1956BF',
    ink: '#071326',
    muted: 'rgba(7, 19, 38, 0.74)',
  },
  6: {
    bg: '#22C58B',
    foldUnder: '#B8F5DD',
    foldCrease: '#0D9463',
    ink: '#041F15',
    muted: 'rgba(4, 31, 21, 0.72)',
  },
}

async function loadOptionalImage(url?: string): Promise<HTMLImageElement | null> {
  if (!url) return null
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    const timer = setTimeout(() => resolve(null), 2400)
    img.onload = () => {
      clearTimeout(timer)
      resolve(img)
    }
    img.onerror = () => {
      clearTimeout(timer)
      resolve(null)
    }
    img.src = url
  })
}

export async function renderThemedShareCardCanvas(params: {
  world: WorldId
  format: ShareFormat
  space: SpaceOwner
  payload: SharePayload
}): Promise<HTMLCanvasElement> {
  preloadWorldFonts(params.world)
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready.catch(() => undefined)
  }

  const { w, h } = DIMENSIONS[params.format]
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D unavailable')

  const isRecordMix =
    params.world === 'mixtape' ||
    params.payload.kind === 'playlist' ||
    params.payload.kind === 'invite-mixtape'

  if (isRecordMix) {
    const coverUrl =
      params.payload.kind === 'playlist' ? params.payload.playlist.thumbnailUrl : undefined
    const coverImg = await loadOptionalImage(coverUrl)
    drawRecordMixCard(ctx, w, h, params.format, params.space, params.payload, coverImg)
  } else if (params.world === 'receipt') {
    drawReceiptTicketCard(ctx, w, h, params.format, params.space, params.payload)
  } else if (params.world === 'lanterns') {
    drawPeeledStickyCard(ctx, w, h, params.format, params.space, params.payload, 'lanterns')
  } else {
    drawPeeledStickyCard(ctx, w, h, params.format, params.space, params.payload, 'paper')
  }

  return canvas
}

export async function renderThemedShareCardBlob(params: {
  world: WorldId
  format: ShareFormat
  space: SpaceOwner
  payload: SharePayload
}): Promise<Blob> {
  const canvas = await renderThemedShareCardCanvas(params)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Could not encode PNG card')
  return blob
}

/**
 * RECORD MIX DESIGN (Matches Reference Image 4):
 * Deep moody teal-obsidian studio background, tilted cream Polaroid record sleeve,
 * gleaming metallic bronze-gold concentric grooved vinyl disc peeking out on the right,
 * and sleek minimal track indicator bar below.
 */
function drawRecordMixCard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  format: ShareFormat,
  space: SpaceOwner,
  payload: SharePayload,
  coverImg: HTMLImageElement | null
) {
  const isStory = format === 'story'

  // 1. Deep moody studio dark teal-obsidian backdrop
  const bg = ctx.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, '#071114')
  bg.addColorStop(0.48, '#0E2025')
  bg.addColorStop(1, '#050B0D')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  const spotTop = ctx.createRadialGradient(w * 0.42, h * 0.34, 40, w * 0.42, h * 0.34, w * 0.72)
  spotTop.addColorStop(0, 'rgba(34, 88, 98, 0.36)')
  spotTop.addColorStop(0.6, 'rgba(14, 38, 44, 0.14)')
  spotTop.addColorStop(1, 'transparent')
  ctx.fillStyle = spotTop
  ctx.fillRect(0, 0, w, h)

  const spotWarm = ctx.createRadialGradient(w * 0.78, h * 0.48, 20, w * 0.78, h * 0.48, w * 0.52)
  spotWarm.addColorStop(0, 'rgba(212, 158, 98, 0.18)')
  spotWarm.addColorStop(1, 'transparent')
  ctx.fillStyle = spotWarm
  ctx.fillRect(0, 0, w, h)

  // Top brand header
  const padX = 82
  const padY = isStory ? 112 : 72
  ctx.fillStyle = '#F4EFE6'
  ctx.textAlign = 'left'
  ctx.font = `700 ${isStory ? 46 : 38}px "Bricolage Grotesque", sans-serif`
  ctx.fillText('Trove', padX, padY)

  ctx.fillStyle = 'rgba(244, 239, 230, 0.62)'
  ctx.textAlign = 'right'
  ctx.font = `500 ${isStory ? 26 : 22}px "Martian Mono", monospace`
  ctx.fillText('NOTES · CLUES · MIX', w - padX, padY - 4)
  ctx.textAlign = 'left'

  // Geometry for Polaroid Sleeve + Peeking Metallic Vinyl Disc
  const sleeveW = isStory ? 720 : 570
  const sleeveH = isStory ? 840 : 665
  const sleeveCx = w * 0.41
  const sleeveCy = isStory ? h * 0.475 : h * 0.49
  const discR = isStory ? 355 : 280
  const discCx = sleeveCx + sleeveW * 0.35
  const discCy = sleeveCy + 4

  // 2. Gleaming Metallic Bronze/Gold Grooved Vinyl Disc peeking from right of sleeve
  drawMetallicVinylDisc(ctx, discCx, discCy, discR)

  // 3. Tilted Cream Polaroid Vinyl Sleeve (-4.2 deg)
  ctx.save()
  ctx.translate(sleeveCx, sleeveCy)
  ctx.rotate(-0.073)

  ctx.shadowColor = 'rgba(0, 0, 0, 0.62)'
  ctx.shadowBlur = 58
  ctx.shadowOffsetX = 14
  ctx.shadowOffsetY = 28
  ctx.fillStyle = '#F4EFE6'
  roundRect(ctx, -sleeveW / 2, -sleeveH / 2, sleeveW, sleeveH, 8)
  ctx.fill()
  ctx.shadowColor = 'transparent'

  // Inner square cover window
  const framePad = isStory ? 26 : 22
  const artW = sleeveW - framePad * 2
  const artH = artW * 0.96
  const artX = -sleeveW / 2 + framePad
  const artY = -sleeveH / 2 + framePad

  ctx.save()
  roundRect(ctx, artX, artY, artW, artH, 4)
  ctx.clip()

  const linkKind = payloadLinkKind(payload)
  const displayUrl = publicLinkDisplay(space.handle, linkKind)

  if (coverImg) {
    // Draw real Spotify album/playlist cover image with rich studio contrast vignette
    const scale = Math.max(artW / coverImg.width, artH / coverImg.height)
    const dw = coverImg.width * scale
    const dh = coverImg.height * scale
    ctx.drawImage(coverImg, artX + (artW - dw) / 2, artY + (artH - dh) / 2, dw, dh)

    const darkOverlay = ctx.createLinearGradient(0, artY, 0, artY + artH)
    darkOverlay.addColorStop(0, 'rgba(6, 14, 18, 0.52)')
    darkOverlay.addColorStop(0.45, 'rgba(6, 14, 18, 0.16)')
    darkOverlay.addColorStop(1, 'rgba(6, 14, 18, 0.82)')
    ctx.fillStyle = darkOverlay
    ctx.fillRect(artX, artY, artW, artH)
  } else {
    // Rich moody studio artwork window with neon-beam accent & atmospheric grain lines
    const coverGrad = ctx.createLinearGradient(artX, artY, artX + artW, artY + artH)
    coverGrad.addColorStop(0, '#0D2229')
    coverGrad.addColorStop(0.52, '#152F38')
    coverGrad.addColorStop(1, '#091216')
    ctx.fillStyle = coverGrad
    ctx.fillRect(artX, artY, artW, artH)

    const accentPalette =
      payload.kind === 'playlist'
        ? VARIANT_PALETTES[payload.playlist.variant]
        : payload.kind === 'message'
          ? VARIANT_PALETTES[payload.message.variant]
          : VARIANT_PALETTES[3]

    const glow = ctx.createRadialGradient(
      artX + artW * 0.72,
      artY + artH * 0.28,
      20,
      artX + artW * 0.72,
      artY + artH * 0.28,
      artW * 0.75
    )
    glow.addColorStop(0, `${accentPalette.bg}55`)
    glow.addColorStop(0.55, 'rgba(214, 164, 104, 0.18)')
    glow.addColorStop(1, 'transparent')
    ctx.fillStyle = glow
    ctx.fillRect(artX, artY, artW, artH)

    // Studio light-tube geometric line accent (homage to Image 4 studio beam)
    ctx.save()
    ctx.strokeStyle = 'rgba(244, 248, 250, 0.75)'
    ctx.shadowColor = 'rgba(255, 255, 255, 0.65)'
    ctx.shadowBlur = 18
    ctx.lineWidth = isStory ? 6 : 5
    ctx.beginPath()
    ctx.moveTo(artX + artW * 0.14, artY + artH * 0.42)
    ctx.lineTo(artX + artW * 0.34, artY + artH * 0.18)
    ctx.lineTo(artX + artW * 0.96, artY + artH * 0.11)
    ctx.stroke()
    ctx.restore()
  }

  // Top-left link badge inside cover window (like "obra.art/skaary ↗" in Image 4)
  const badgeX = artX + (isStory ? 28 : 22)
  const badgeY = artY + (isStory ? 34 : 26)
  const iconS = isStory ? 30 : 24
  ctx.fillStyle = '#FFFFFF'
  roundRect(ctx, badgeX, badgeY, iconS, iconS, 6)
  ctx.fill()
  ctx.fillStyle = '#0D2229'
  ctx.beginPath()
  ctx.arc(badgeX + iconS / 2, badgeY + iconS / 2, iconS * 0.24, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#FFFFFF'
  ctx.font = `700 ${isStory ? 25 : 20}px "Plus Jakarta Sans", sans-serif`
  ctx.fillText(`${displayUrl}  ↗`, badgeX + iconS + 14, badgeY + iconS - 5)

  // Center/bottom cover text inside the square artwork window
  const coverPad = isStory ? 32 : 26
  const coverMaxW = artW - coverPad * 2

  if (payload.kind === 'message') {
    // Message liner note inside cover window
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)'
    ctx.font = `600 ${isStory ? 22 : 18}px "Martian Mono", monospace`
    ctx.fillText(`LINER NOTE · FOR ${space.displayName.toUpperCase()}`, artX + coverPad, artY + artH * 0.36)

    const quoteSize = isStory ? 44 : 34
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `700 ${quoteSize}px "Bricolage Grotesque", sans-serif`
    drawWrappedLeft(
      ctx,
      `“${payload.message.body}”`,
      artX + coverPad,
      artY + artH * 0.48,
      coverMaxW,
      quoteSize * 1.18,
      5
    )
  } else if (payload.kind === 'playlist') {
    if (payload.playlist.note) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.86)'
      const noteSz = isStory ? 28 : 22
      ctx.font = `500 ${noteSz}px "Plus Jakarta Sans", sans-serif`
      drawWrappedLeft(
        ctx,
        `“${payload.playlist.note}”`,
        artX + coverPad,
        artY + artH * 0.5,
        coverMaxW,
        noteSz * 1.32,
        3
      )
    }
    const heroSz = isStory ? 74 : 58
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `800 ${heroSz}px "Bricolage Grotesque", sans-serif`
    ctx.fillText(
      truncateText(ctx, space.displayName, coverMaxW),
      artX + coverPad,
      artY + artH - (isStory ? 34 : 26)
    )
  } else if (payload.kind === 'summary') {
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `800 ${isStory ? 112 : 88}px "Bricolage Grotesque", sans-serif`
    ctx.fillText(
      `${payload.activity.playlists + payload.activity.total}`,
      artX + coverPad,
      artY + artH - (isStory ? 84 : 68)
    )
    ctx.font = `700 ${isStory ? 34 : 26}px "Plus Jakarta Sans", sans-serif`
    ctx.fillText(
      `${payload.activity.total} notes · ${payload.activity.playlists} records`,
      artX + coverPad,
      artY + artH - (isStory ? 34 : 26)
    )
  } else {
    // Invite Mixtape / Mixtape World Invite
    const headline = payload.headline || `Queue a song for ${space.displayName}`
    const hlSize = isStory ? 52 : 40
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `700 ${hlSize}px "Bricolage Grotesque", sans-serif`
    drawWrappedLeft(
      ctx,
      headline,
      artX + coverPad,
      artY + artH * 0.54,
      coverMaxW,
      hlSize * 1.14,
      3
    )

    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)'
    ctx.font = `500 ${isStory ? 24 : 19}px "Plus Jakarta Sans", sans-serif`
    drawWrappedLeft(
      ctx,
      payload.subline,
      artX + coverPad,
      artY + artH - (isStory ? 62 : 48),
      coverMaxW,
      isStory ? 30 : 24,
      2
    )
  }

  ctx.restore()

  // Bottom Cream Polaroid Chin Strip (Mini square thumb + Bold Title + Subtitle + Right Role)
  const chinTop = artY + artH + (isStory ? 22 : 18)
  const thumbSize = isStory ? 88 : 70
  const thumbX = artX
  const thumbY = chinTop

  // Mini album thumb square
  const thumbPal =
    payload.kind === 'playlist'
      ? VARIANT_PALETTES[payload.playlist.variant]
      : payload.kind === 'message'
        ? VARIANT_PALETTES[payload.message.variant]
        : VARIANT_PALETTES[3]

  ctx.save()
  roundRect(ctx, thumbX, thumbY, thumbSize, thumbSize, 4)
  ctx.clip()
  if (coverImg) {
    ctx.drawImage(coverImg, thumbX, thumbY, thumbSize, thumbSize)
  } else {
    ctx.fillStyle = '#141B1F'
    ctx.fillRect(thumbX, thumbY, thumbSize, thumbSize)
    ctx.fillStyle = thumbPal.bg
    const bars = [0.35, 0.75, 0.5, 0.92, 0.62]
    bars.forEach((b, idx) => {
      const bw = thumbSize * 0.1
      const bh = thumbSize * 0.55 * b
      const bx = thumbX + thumbSize * 0.16 + idx * (bw * 1.45)
      const by = thumbY + thumbSize * 0.76 - bh
      roundRect(ctx, bx, by, bw, bh, bw / 2)
      ctx.fill()
    })
  }
  ctx.restore()

  const metaX = thumbX + thumbSize + (isStory ? 22 : 18)
  const rightX = artX + artW

  let chinTitle = `${space.displayName}’s Mix`
  let chinSub = 'Drop a Spotify track or playlist'
  let chinRight = 'Side A'

  if (payload.kind === 'playlist') {
    chinTitle = payload.playlist.title
    chinSub = getPlaylistSenderLabel(payload.playlist)
    chinRight = payload.playlist.vibe || `${payload.playlist.trackCount} tracks`
  } else if (payload.kind === 'message') {
    chinTitle =
      payload.message.songTitle ||
      (payload.message.kind === 'memory' ? 'Sweet Memory' : 'Liner Note')
    chinSub = getSenderLabel(payload.message, 'No name', payload.includeClue)
    chinRight = payload.message.kind === 'memory' ? 'Side A' : 'Side B'
  } else if (payload.kind === 'summary') {
    chinTitle = `${space.displayName}’s Crate`
    chinSub = `${payload.activity.playlists} playlists · ${payload.activity.total} notes`
    chinRight = 'Trove Vault'
  }

  ctx.fillStyle = '#141210'
  ctx.textAlign = 'right'
  ctx.font = `600 ${isStory ? 22 : 17}px "Plus Jakarta Sans", sans-serif`
  const rightLabel = truncateText(ctx, chinRight, isStory ? 170 : 135)
  ctx.fillText(rightLabel, rightX, thumbY + (isStory ? 38 : 30))

  const titleMaxW = rightX - metaX - ctx.measureText(rightLabel).width - 20
  ctx.textAlign = 'left'
  ctx.fillStyle = '#141210'
  ctx.font = `800 ${isStory ? 31 : 24}px "Bricolage Grotesque", sans-serif`
  ctx.fillText(truncateText(ctx, chinTitle, titleMaxW), metaX, thumbY + (isStory ? 38 : 30))

  ctx.fillStyle = 'rgba(20, 18, 16, 0.68)'
  ctx.font = `500 ${isStory ? 23 : 18}px "Plus Jakarta Sans", sans-serif`
  ctx.fillText(
    truncateText(ctx, chinSub, rightX - metaX - 10),
    metaX,
    thumbY + (isStory ? 72 : 57)
  )

  ctx.restore()

  // 4. Sleek Minimal Player Progress Bar Below Sleeve (‹  01  ━━──────  08  ›   ▶)
  const barY = sleeveCy + sleeveH / 2 + (isStory ? 120 : 62)
  drawMinimalTrackBar(ctx, w / 2, barY, isStory ? 560 : 460, isStory)

  // 5. Clean Footer Link + Subtitle
  const footY = h - (isStory ? 132 : 52)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#F4EFE6'
  ctx.font = `700 ${isStory ? 32 : 24}px "Martian Mono", monospace`
  ctx.fillText(displayUrl, w / 2, footY)

  if (isStory) {
    ctx.fillStyle = 'rgba(244, 239, 230, 0.62)'
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif'
    ctx.fillText(
      linkKind === 'mixtape'
        ? 'Tap the link on my status to drop a Spotify song or playlist'
        : 'Tap the link on my status to leave a note or Spotify track',
      w / 2,
      footY + 42
    )
  }
}

function drawMetallicVinylDisc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number
) {
  ctx.save()

  // Deep drop shadow under disc
  ctx.shadowColor = 'rgba(0, 0, 0, 0.72)'
  ctx.shadowBlur = 54
  ctx.shadowOffsetX = 12
  ctx.shadowOffsetY = 24
  ctx.fillStyle = '#171310'
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowColor = 'transparent'

  // Clip to vinyl outer rim
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.clip()

  // Conic metallic bronze-gold sheen (matches Image 4 gleaming gold/bronze vinyl!)
  if (typeof ctx.createConicGradient === 'function') {
    const conic = ctx.createConicGradient(-0.55, cx, cy)
    conic.addColorStop(0.0, '#3D2B1C')
    conic.addColorStop(0.12, '#CFA574')
    conic.addColorStop(0.2, '#F5DEC0')
    conic.addColorStop(0.28, '#8E6842')
    conic.addColorStop(0.45, '#2A1E15')
    conic.addColorStop(0.62, '#C89E6E')
    conic.addColorStop(0.7, '#EAD0AE')
    conic.addColorStop(0.8, '#6B4E33')
    conic.addColorStop(1.0, '#3D2B1C')
    ctx.fillStyle = conic
  } else {
    const fallback = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r)
    fallback.addColorStop(0, '#3D2B1C')
    fallback.addColorStop(0.45, '#E5C69F')
    fallback.addColorStop(1, '#4A3523')
    ctx.fillStyle = fallback
  }
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2)

  // Fine concentric micro-grooves across the vinyl surface
  for (let rad = r * 0.36; rad < r - 3; rad += 4.2) {
    const bright = Math.round(rad) % 3 === 0
    ctx.strokeStyle = bright ? 'rgba(255, 242, 222, 0.22)' : 'rgba(15, 11, 8, 0.44)'
    ctx.lineWidth = bright ? 1.1 : 1.6
    ctx.beginPath()
    ctx.arc(cx, cy, rad, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Outer bevel rim
  ctx.strokeStyle = 'rgba(255, 238, 214, 0.32)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(cx, cy, r - 2, 0, Math.PI * 2)
  ctx.stroke()

  // Dark inner matrix ring & center label
  ctx.fillStyle = '#12100E'
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.35, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = 'rgba(218, 180, 132, 0.36)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.29, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = '#070B0D'
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.06, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

function drawMinimalTrackBar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  totalW: number,
  isStory: boolean
) {
  ctx.save()
  const left = cx - totalW / 2
  const fontSz = isStory ? 23 : 19
  ctx.font = `500 ${fontSz}px "Martian Mono", monospace`
  ctx.fillStyle = 'rgba(244, 239, 230, 0.55)'
  ctx.textAlign = 'left'
  ctx.fillText('‹', left, y)

  ctx.fillStyle = '#F4EFE6'
  ctx.fillText('01', left + 38, y)

  const segStart = left + 92
  const segEnd = left + totalW - 126
  const segCount = 8
  const gap = 10
  const segW = (segEnd - segStart - gap * (segCount - 1)) / segCount

  for (let i = 0; i < segCount; i++) {
    ctx.fillStyle = i === 0 ? '#FFFFFF' : 'rgba(244, 239, 230, 0.22)'
    roundRect(ctx, segStart + i * (segW + gap), y - 9, segW, 4, 2)
    ctx.fill()
  }

  ctx.fillStyle = 'rgba(244, 239, 230, 0.55)'
  ctx.fillText('08', segEnd + 18, y)
  ctx.fillText('›', segEnd + 72, y)

  // Small play triangle on far right
  const px = left + totalW - 14
  const py = y - 8
  ctx.fillStyle = 'rgba(244, 239, 230, 0.78)'
  ctx.beginPath()
  ctx.moveTo(px, py - 8)
  ctx.lineTo(px + 14, py)
  ctx.lineTo(px, py + 8)
  ctx.closePath()
  ctx.fill()

  ctx.restore()
}

/**
 * EDITORIAL PEELED STICKY NOTE DESIGN (Matches Reference Images 2 & 3):
 * - 'lanterns': Deep atmospheric night glow + concentric gold rings (Image 2 aesthetic)
 * - 'paper': Warm cream archival graph grid + double gold hairline side rails (Image 3 aesthetic)
 * Both feature the large left-aligned tilted sticky note, top translucent masking tape,
 * realistic 3D peeled bottom-right corner, and clean minimal link footer.
 */
function drawPeeledStickyCard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  format: ShareFormat,
  space: SpaceOwner,
  payload: SharePayload,
  style: 'lanterns' | 'paper'
) {
  const isStory = format === 'story'
  const isDark = style === 'lanterns'

  if (isDark) {
    // Rich moody night-lantern obsidian-amber-teal glow + delicate concentric rings (Image 2)
    const bg = ctx.createLinearGradient(0, 0, w * 0.4, h)
    bg.addColorStop(0, '#14110B')
    bg.addColorStop(0.5, '#0F1514')
    bg.addColorStop(1, '#091618')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)

    const topAmber = ctx.createRadialGradient(w * 0.22, h * 0.18, 20, w * 0.22, h * 0.18, w * 0.68)
    topAmber.addColorStop(0, 'rgba(218, 148, 38, 0.32)')
    topAmber.addColorStop(0.55, 'rgba(140, 88, 18, 0.1)')
    topAmber.addColorStop(1, 'transparent')
    ctx.fillStyle = topAmber
    ctx.fillRect(0, 0, w, h)

    const botTeal = ctx.createRadialGradient(w * 0.78, h * 0.78, 30, w * 0.78, h * 0.78, w * 0.65)
    botTeal.addColorStop(0, 'rgba(24, 118, 108, 0.34)')
    botTeal.addColorStop(1, 'transparent')
    ctx.fillStyle = botTeal
    ctx.fillRect(0, 0, w, h)

    // Concentric fine gold halo rings top-right (exact Image 2 touch)
    ctx.lineWidth = 1.6
    for (let i = 0; i < 9; i++) {
      ctx.strokeStyle =
        i % 2 === 0 ? 'rgba(225, 174, 84, 0.18)' : 'rgba(244, 236, 216, 0.08)'
      ctx.beginPath()
      ctx.arc(w * 0.87, h * 0.19, 105 + i * 44, 0, Math.PI * 2)
      ctx.stroke()
    }
  } else {
    // Warm cream archival graph grid + double vertical editorial side rails (Image 3)
    ctx.fillStyle = '#F5F0E6'
    ctx.fillRect(0, 0, w, h)

    ctx.strokeStyle = 'rgba(112, 89, 54, 0.08)'
    ctx.lineWidth = 2
    for (let x = 0; x < w; x += 72) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    for (let y = 0; y < h; y += 72) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }

    ctx.strokeStyle = 'rgba(168, 132, 68, 0.34)'
    ctx.lineWidth = 2
    ;[28, 38, w - 38, w - 28].forEach((rx) => {
      ctx.beginPath()
      ctx.moveTo(rx, 0)
      ctx.lineTo(rx, h)
      ctx.stroke()
    })
  }

  const topInk = isDark ? '#FFFFFF' : '#161310'
  const topMuted = isDark ? 'rgba(255, 255, 255, 0.72)' : '#5C5347'

  // Top Header: "Trove" left, "NOTES · CLUES · MIX" right
  const padX = 84
  const padY = isStory ? 112 : 74
  ctx.fillStyle = topInk
  ctx.textAlign = 'left'
  ctx.font = `700 ${isStory ? 48 : 40}px "Bricolage Grotesque", sans-serif`
  ctx.fillText('Trove', padX, padY)

  ctx.fillStyle = topMuted
  ctx.textAlign = 'right'
  ctx.font = `500 ${isStory ? 27 : 22}px "Martian Mono", monospace`
  ctx.fillText('NOTES · CLUES · MIX', w - padX, padY - 4)
  ctx.textAlign = 'left'

  // Select Sticky Note Variant Color
  const variantId: VariantId =
    payload.kind === 'message'
      ? payload.message.variant
      : payload.kind === 'playlist'
        ? payload.playlist.variant
        : 3
  const noteColor = CARD_NOTE_COLORS[variantId] ?? CARD_NOTE_COLORS[3]

  const cardW = w - padX * 2
  const cardH = isStory ? 970 : 620
  const cardCy = isStory ? h * 0.485 : h * 0.5
  const peelSize = isStory ? 74 : 56

  ctx.save()
  ctx.translate(w / 2, cardCy)
  ctx.rotate(-0.022)

  // Sticky Note Body clipped away at the bottom-right peeled corner
  ctx.save()
  ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(28, 20, 8, 0.22)'
  ctx.shadowBlur = 54
  ctx.shadowOffsetY = 26
  ctx.fillStyle = noteColor.bg
  peeledNotePath(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 14, peelSize)
  ctx.fill()
  ctx.restore()

  // 3D Curled / Peeled Bottom-Right Corner Flap + Soft Crease Shadow
  drawPeeledCorner3D(ctx, cardW / 2, cardH / 2, peelSize, noteColor.foldUnder, noteColor.foldCrease)

  // Top Translucent Washi Masking Tape
  ctx.save()
  ctx.rotate(0.018)
  ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.26)' : 'rgba(216, 210, 198, 0.76)'
  ctx.fillRect(-112, -cardH / 2 - 26, 224, 52)
  ctx.restore()

  // Left-Aligned Editorial Typography Inside Sticky Note
  const innerPad = isStory ? 78 : 58
  const textX = -cardW / 2 + innerPad
  const textMaxW = cardW - innerPad * 2
  const topY = -cardH / 2 + innerPad + (isStory ? 30 : 18)

  ctx.textAlign = 'left'

  if (payload.kind === 'message') {
    const kindLabel =
      payload.message.kind === 'memory'
        ? 'SWEET MEMORY'
        : payload.message.kind === 'wish'
          ? 'GOOD WISH'
          : 'CONFESSION / GIST'
    ctx.fillStyle = noteColor.muted
    ctx.font = `600 ${isStory ? 26 : 21}px "Plus Jakarta Sans", sans-serif`
    ctx.fillText(`FOR ${space.displayName.toUpperCase()} · ${kindLabel}`, textX, topY)

    const bodyLen = payload.message.body.length
    const bodySz = isStory
      ? bodyLen > 180
        ? 52
        : bodyLen > 110
          ? 60
          : 68
      : bodyLen > 160
        ? 38
        : 46

    ctx.fillStyle = noteColor.ink
    ctx.font = `600 ${bodySz}px "Bricolage Grotesque", sans-serif`
    const endY = drawWrappedLeft(
      ctx,
      `“${payload.message.body}”`,
      textX,
      topY + (isStory ? 124 : 84),
      textMaxW,
      bodySz * 1.2,
      isStory ? 8 : 6
    )

    if (
      payload.includeClue &&
      payload.message.senderMode === 'clue' &&
      payload.message.clueText
    ) {
      ctx.fillStyle = noteColor.muted
      ctx.font = `600 ${isStory ? 27 : 21}px "Plus Jakarta Sans", sans-serif`
      drawWrappedLeft(
        ctx,
        `Clue: ${payload.message.clueText}`,
        textX,
        Math.min(endY + 36, cardH / 2 - innerPad - 60),
        textMaxW,
        isStory ? 36 : 28,
        2
      )
    }

    const sender =
      payload.message.senderMode === 'clue' && !payload.includeClue
        ? 'Somebody dropped a clue'
        : getSenderLabel(payload.message, 'No name (hid face)', payload.includeClue)

    ctx.fillStyle = noteColor.ink
    ctx.font = `700 ${isStory ? 32 : 25}px "Plus Jakarta Sans", sans-serif`
    ctx.fillText(`— ${sender}`, textX, cardH / 2 - innerPad)
  } else if (payload.kind === 'summary') {
    ctx.fillStyle = noteColor.muted
    ctx.font = `600 ${isStory ? 26 : 21}px "Plus Jakarta Sans", sans-serif`
    ctx.fillText(`${space.displayName.toUpperCase()}’S TROVE VAULT`, textX, topY)

    ctx.fillStyle = noteColor.ink
    ctx.font = `800 ${isStory ? 148 : 108}px "Bricolage Grotesque", sans-serif`
    ctx.fillText(`${payload.activity.total}`, textX, topY + (isStory ? 190 : 134))

    ctx.font = `700 ${isStory ? 54 : 38}px "Bricolage Grotesque", sans-serif`
    ctx.fillText(
      'wishes, memories & secret clues.',
      textX,
      topY + (isStory ? 266 : 186)
    )

    ctx.fillStyle = noteColor.muted
    ctx.font = `600 ${isStory ? 32 : 24}px "Plus Jakarta Sans", sans-serif`
    ctx.fillText(
      `${payload.activity.wishes} wishes · ${payload.activity.memories} memories · ${payload.activity.playlists} playlists`,
      textX,
      cardH / 2 - innerPad
    )
  } else {
    // Invite Message Card (Exact Image 2 Typography & Proportions)
    const headline =
      payload.kind === 'invite-message' || payload.kind === 'invite-mixtape'
        ? payload.headline
        : payload.playlist.title
    const subline =
      payload.kind === 'invite-message' || payload.kind === 'invite-mixtape'
        ? payload.subline
        : payload.playlist.note

    ctx.fillStyle = noteColor.muted
    ctx.font = `600 ${isStory ? 26 : 21}px "Plus Jakarta Sans", sans-serif`
    ctx.fillText(
      `FOR ${space.displayName.toUpperCase()} · FULL CHEST OR HIDE FACE`,
      textX,
      topY
    )

    const hlSz = isStory ? 84 : 58
    ctx.fillStyle = noteColor.ink
    ctx.font = `700 ${hlSz}px "Bricolage Grotesque", sans-serif`
    const endY = drawWrappedLeft(
      ctx,
      headline,
      textX,
      topY + (isStory ? 136 : 92),
      textMaxW,
      hlSz * 1.12,
      4
    )

    ctx.fillStyle = noteColor.muted
    const subSz = isStory ? 36 : 26
    ctx.font = `500 ${subSz}px "Plus Jakarta Sans", sans-serif`
    drawWrappedLeft(
      ctx,
      subline,
      textX,
      endY + (isStory ? 52 : 30),
      textMaxW,
      subSz * 1.34,
      3
    )
  }

  ctx.restore()

  // Clean Minimal Footer (Exact Image 2 & 3 style — no bulky pill box!)
  const linkKind = payloadLinkKind(payload)
  const footY = h - (isStory ? 142 : 58)
  ctx.textAlign = 'center'
  ctx.fillStyle = topInk
  ctx.font = `700 ${isStory ? 35 : 26}px "Martian Mono", monospace`
  ctx.fillText(publicLinkDisplay(space.handle, linkKind), w / 2, footY)

  if (isStory) {
    ctx.fillStyle = topMuted
    ctx.font = '500 25px "Plus Jakarta Sans", sans-serif'
    ctx.fillText(
      'Tap the link on my status to leave a note',
      w / 2,
      footY + 44
    )
  }
}

/**
 * ELEVATED RECEIPT TICKET CARD:
 * Archival serrated thermal slip over vibrant rose studio backdrop with clean editorial hierarchy.
 */
function drawReceiptTicketCard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  format: ShareFormat,
  space: SpaceOwner,
  payload: SharePayload
) {
  const isStory = format === 'story'

  const bg = ctx.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, '#FF5C9A')
  bg.addColorStop(1, '#E63B7D')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Subtle terrazzo flecks
  ctx.fillStyle = 'rgba(180, 22, 82, 0.28)'
  for (let i = 0; i < 95; i++) {
    ctx.fillRect((i * 173) % w, (i * 293) % h, 10, 5)
  }

  const padX = 84
  const padY = isStory ? 112 : 70
  ctx.fillStyle = '#14110E'
  ctx.textAlign = 'left'
  ctx.font = `700 ${isStory ? 46 : 38}px "Bricolage Grotesque", sans-serif`
  ctx.fillText('Trove', padX, padY)
  ctx.textAlign = 'right'
  ctx.font = `600 ${isStory ? 27 : 22}px "Martian Mono", monospace`
  ctx.fillText('NO REFUNDS', w - padX, padY - 4)

  const tw = w - padX * 2
  const th = isStory ? 1080 : 680
  const tx = -tw / 2
  const ty = -th / 2

  ctx.save()
  ctx.translate(w / 2, isStory ? h * 0.49 : h * 0.5)
  ctx.rotate(-0.016)

  // Hard offset + soft drop shadow
  ctx.fillStyle = '#C22360'
  ctx.fillRect(tx + 18, ty + 18, tw, th)

  ctx.fillStyle = '#FBFAF2'
  ctx.fillRect(tx, ty, tw, th)

  // Zigzag serrated bottom tear
  ctx.beginPath()
  ctx.moveTo(tx, ty + th)
  const teeth = 28
  const step = tw / teeth
  for (let i = 0; i < teeth; i++) {
    ctx.lineTo(tx + i * step + step / 2, ty + th + 18)
    ctx.lineTo(tx + (i + 1) * step, ty + th)
  }
  ctx.closePath()
  ctx.fill()

  const inPad = isStory ? 68 : 52
  const lx = tx + inPad
  const maxW = tw - inPad * 2

  ctx.fillStyle = '#14110E'
  ctx.textAlign = 'left'
  ctx.font = `${isStory ? 132 : 96}px "Six Caps", "Arial Narrow", sans-serif`
  ctx.fillText(`${space.displayName.toUpperCase()}’S TAB`, lx, ty + (isStory ? 156 : 112))

  drawDashed(ctx, lx, ty + (isStory ? 190 : 136), tx + tw - inPad)

  const bodyY = ty + (isStory ? 265 : 190)
  if (payload.kind === 'message') {
    const sender = getSenderLabel(payload.message, 'NO NAME', payload.includeClue).toUpperCase()
    ctx.fillStyle = '#5E5A52'
    ctx.font = `700 ${isStory ? 24 : 19}px "Martian Mono", monospace`
    ctx.fillText(`ITEM · ${payload.message.kind.toUpperCase()} · FROM ${sender}`, lx, bodyY)

    const sz = isStory ? 54 : 38
    ctx.fillStyle = '#14110E'
    ctx.font = `600 ${sz}px "Bricolage Grotesque", sans-serif`
    drawWrappedLeft(
      ctx,
      `“${payload.message.body}”`,
      lx,
      bodyY + (isStory ? 92 : 62),
      maxW,
      sz * 1.2,
      isStory ? 7 : 5
    )
  } else if (payload.kind === 'summary') {
    const rows: [string, string][] = [
      ['SWEET MEMORIES', `x ${payload.activity.memories}`],
      ['GOOD WISHES', `x ${payload.activity.wishes}`],
      ['SPOTIFY RECORDS', `x ${payload.activity.playlists}`],
      ['EMOTIONAL TAX', '0.00'],
    ]
    ctx.font = `700 ${isStory ? 30 : 22}px "Martian Mono", monospace`
    rows.forEach(([k, v], idx) => {
      const ry = bodyY + 30 + idx * (isStory ? 84 : 54)
      ctx.textAlign = 'left'
      ctx.fillText(k, lx, ry)
      ctx.textAlign = 'right'
      ctx.fillText(v, tx + tw - inPad, ry)
    })
    ctx.textAlign = 'left'
  } else {
    ctx.fillStyle = '#5E5A52'
    ctx.font = `700 ${isStory ? 24 : 19}px "Martian Mono", monospace`
    ctx.fillText('CUSTOMER COPY · FULL CHEST OR HIDE FACE', lx, bodyY)

    const hl = payload.kind === 'invite-message' ? payload.headline : 'Leave an honest line on my tab.'
    const sub = payload.kind === 'invite-message' ? payload.subline : ''
    const sz = isStory ? 66 : 46
    ctx.fillStyle = '#14110E'
    ctx.font = `700 ${sz}px "Bricolage Grotesque", sans-serif`
    const endY = drawWrappedLeft(ctx, hl, lx, bodyY + (isStory ? 104 : 68), maxW, sz * 1.14, 4)
    if (sub) {
      ctx.fillStyle = '#5E5A52'
      ctx.font = `500 ${isStory ? 30 : 22}px "Plus Jakarta Sans", sans-serif`
      drawWrappedLeft(ctx, sub, lx, endY + 34, maxW, isStory ? 42 : 30, 3)
    }
  }

  // Barcode at bottom of receipt slip
  const barY = ty + th - (isStory ? 140 : 98)
  drawDashed(ctx, lx, barY - (isStory ? 32 : 22), tx + tw - inPad)
  const widths = '3121123211321112231121321113221131211232112311213211'.split('').map(Number)
  const totalU = widths.reduce((a, b) => a + b, 0)
  const unit = maxW / totalU
  let bx = lx
  ctx.fillStyle = '#14110E'
  widths.forEach((u, idx) => {
    if (idx % 2 === 0) ctx.fillRect(bx, barY, u * unit, isStory ? 84 : 58)
    bx += u * unit
  })

  ctx.restore()

  // Clean Footer Link
  const linkKind = payloadLinkKind(payload)
  const footY = h - (isStory ? 132 : 46)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#14110E'
  ctx.font = `700 ${isStory ? 34 : 25}px "Martian Mono", monospace`
  ctx.fillText(publicLinkDisplay(space.handle, linkKind), w / 2, footY)
  if (isStory) {
    ctx.fillStyle = 'rgba(20, 17, 14, 0.76)'
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif'
    ctx.fillText('Tap the link on my status to ring up a note', w / 2, footY + 42)
  }
}

function peeledNotePath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  peel: number
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - peel)
  ctx.lineTo(x + w - peel, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function drawPeeledCorner3D(
  ctx: CanvasRenderingContext2D,
  rightX: number,
  botY: number,
  peel: number,
  underCol: string,
  creaseCol: string
) {
  ctx.save()
  // Soft shadow cast onto sticky note by curled flap
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)'
  ctx.beginPath()
  ctx.moveTo(rightX - peel - 8, botY)
  ctx.lineTo(rightX - peel, botY - peel - 6)
  ctx.lineTo(rightX, botY - peel)
  ctx.closePath()
  ctx.fill()

  // Curled paper underside flap
  const flapGrad = ctx.createLinearGradient(
    rightX - peel,
    botY - peel,
    rightX,
    botY
  )
  flapGrad.addColorStop(0, underCol)
  flapGrad.addColorStop(1, creaseCol)
  ctx.fillStyle = flapGrad
  ctx.beginPath()
  ctx.moveTo(rightX - peel, botY)
  ctx.quadraticCurveTo(rightX - peel + 6, botY - peel + 6, rightX - peel + 4, botY - peel + 4)
  ctx.lineTo(rightX, botY - peel)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawDashed(ctx: CanvasRenderingContext2D, x1: number, y: number, x2: number) {
  ctx.save()
  ctx.strokeStyle = '#14110E'
  ctx.lineWidth = 3
  ctx.setLineDash([12, 9])
  ctx.beginPath()
  ctx.moveTo(x1, y)
  ctx.lineTo(x2, y)
  ctx.stroke()
  ctx.restore()
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (maxW <= 20) return ''
  if (ctx.measureText(text).width <= maxW) return text
  let s = text
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxW) {
    s = s.slice(0, -1)
  }
  return `${s}…`
}

function drawWrappedLeft(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = word
      if (lines.length >= maxLines) break
    } else {
      line = test
    }
  }
  if (line && lines.length < maxLines) lines.push(line)
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight))
  return y + lines.length * lineHeight
}
