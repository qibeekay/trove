import type { AdminStatsData } from '../types/trove'

export type AdminCardRatio = 'story' | 'portrait' | 'landscape'
export type AdminCardTemplate = 'traction' | 'psychology' | 'mixtape' | 'vibes'

export interface AdminSocialNumbers {
  usersCount: number
  notesCount: number
  playlistsCount: number
  hideFacePct: number
  cluePct: number
  fullChestPct: number
  topThemeLabel: string
  headline: string
  siteDisplay: string
}

const RATIO_DIMS: Record<AdminCardRatio, { w: number; h: number }> = {
  story: { w: 1080, h: 1920 }, // 9:16 TikTok, IG Reels/Story, FB Story, WhatsApp Status
  portrait: { w: 1080, h: 1350 }, // 4:5 Instagram Feed, LinkedIn Mobile, Facebook Feed
  landscape: { w: 1200, h: 628 }, // 1.91:1 LinkedIn & Facebook Link Banner
}

export function deriveSocialNumbers(
  stats: AdminStatsData,
  includeDemos: boolean,
  customHeadline?: string
): AdminSocialNumbers {
  const usersCount = includeDemos
    ? stats.users.totalReal + stats.users.demoCount
    : stats.users.totalReal
  const notesCount = includeDemos ? stats.notes.includingDemos : stats.notes.totalReal
  const playlistsCount = includeDemos
    ? stats.playlists.includingDemos
    : stats.playlists.totalReal

  const modeTotal =
    stats.notes.bySenderMode.anonymous +
    stats.notes.bySenderMode.clue +
    stats.notes.bySenderMode.signed

  const hideFacePct =
    modeTotal > 0 ? Math.round((stats.notes.bySenderMode.anonymous / modeTotal) * 100) : 52
  const cluePct =
    modeTotal > 0 ? Math.round((stats.notes.bySenderMode.clue / modeTotal) * 100) : 31
  const fullChestPct = Math.max(0, 100 - hideFacePct - cluePct)

  const themeLabels: Record<string, string> = {
    lanterns: 'Night Lanterns',
    receipt: 'Thermal Receipt',
    paper: 'Paper Desk',
    mixtape: 'Cassette Mixtape',
  }
  const topThemeEntry = Object.entries(stats.themes).sort((a, b) => b[1] - a[1])[0]
  const topThemeLabel =
    topThemeEntry && topThemeEntry[1] > 0 ? themeLabels[topThemeEntry[0]] : 'Night Lanterns'

  return {
    usersCount,
    notesCount,
    playlistsCount,
    hideFacePct,
    cluePct,
    fullChestPct,
    topThemeLabel,
    headline:
      customHeadline?.trim() ||
      (notesCount >= 20
        ? `${notesCount.toLocaleString()} honest notes & clues dropped on Trove.`
        : 'People are dropping honest notes, secret clues & Spotify songs.'),
    siteDisplay: 'trovepal.vercel.app',
  }
}

export async function renderAdminSocialCardCanvas(params: {
  ratio: AdminCardRatio
  template: AdminCardTemplate
  numbers: AdminSocialNumbers
}): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready.catch(() => undefined)
  }

  const { w, h } = RATIO_DIMS[params.ratio]
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D unavailable')

  if (params.template === 'mixtape') {
    drawMixtapeTractionCard(ctx, w, h, params.ratio, params.numbers)
  } else if (params.template === 'psychology') {
    drawPsychologyCard(ctx, w, h, params.ratio, params.numbers)
  } else if (params.template === 'vibes') {
    drawVibesShowcaseCard(ctx, w, h, params.ratio, params.numbers)
  } else {
    drawTractionMilestoneCard(ctx, w, h, params.ratio, params.numbers)
  }

  return canvas
}

export async function renderAdminSocialCardBlob(params: {
  ratio: AdminCardRatio
  template: AdminCardTemplate
  numbers: AdminSocialNumbers
}): Promise<Blob> {
  const canvas = await renderAdminSocialCardCanvas(params)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Could not encode PNG')
  return blob
}

function drawNightBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createLinearGradient(0, 0, w * 0.4, h)
  bg.addColorStop(0, '#12100B')
  bg.addColorStop(0.52, '#0C1617')
  bg.addColorStop(1, '#071316')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  const amber = ctx.createRadialGradient(w * 0.2, h * 0.18, 20, w * 0.2, h * 0.18, w * 0.7)
  amber.addColorStop(0, 'rgba(235, 160, 38, 0.30)')
  amber.addColorStop(1, 'transparent')
  ctx.fillStyle = amber
  ctx.fillRect(0, 0, w, h)

  const teal = ctx.createRadialGradient(w * 0.82, h * 0.8, 30, w * 0.82, h * 0.8, w * 0.65)
  teal.addColorStop(0, 'rgba(29, 185, 132, 0.24)')
  teal.addColorStop(1, 'transparent')
  ctx.fillStyle = teal
  ctx.fillRect(0, 0, w, h)

  ctx.lineWidth = 1.5
  for (let i = 0; i < 8; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(225, 174, 84, 0.16)' : 'rgba(244, 236, 216, 0.07)'
    ctx.beginPath()
    ctx.arc(w * 0.88, h * 0.16, 90 + i * 42, 0, Math.PI * 2)
    ctx.stroke()
  }
}

function drawTopAndBottomChrome(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  ratio: AdminCardRatio,
  badge: string,
  siteDisplay: string,
  ctaLine: string
) {
  const isLand = ratio === 'landscape'
  const padX = isLand ? 68 : 80
  const topY = isLand ? 58 : ratio === 'portrait' ? 86 : 112

  ctx.fillStyle = '#FFFDF8'
  ctx.textAlign = 'left'
  ctx.font = `700 ${isLand ? 34 : 46}px "Bricolage Grotesque", sans-serif`
  ctx.fillText('Trove', padX, topY)

  ctx.fillStyle = 'rgba(255, 253, 248, 0.72)'
  ctx.textAlign = 'right'
  ctx.font = `600 ${isLand ? 18 : 24}px "Martian Mono", monospace`
  ctx.fillText(badge, w - padX, topY - 4)

  // Bottom CTA Pill
  const pillW = isLand ? 470 : 680
  const pillH = isLand ? 54 : 78
  const pillY = h - (isLand ? 74 : ratio === 'portrait' ? 148 : 210)
  ctx.fillStyle = '#FFA800'
  roundRect(ctx, (w - pillW) / 2, pillY, pillW, pillH, pillH / 2)
  ctx.fill()

  ctx.fillStyle = '#14110A'
  ctx.textAlign = 'center'
  ctx.font = `700 ${isLand ? 22 : 31}px "Martian Mono", monospace`
  ctx.fillText(siteDisplay, w / 2, pillY + (isLand ? 35 : 50))

  if (!isLand) {
    ctx.fillStyle = 'rgba(255, 253, 248, 0.72)'
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif'
    ctx.fillText(ctaLine, w / 2, pillY + pillH + 42)
  }
  ctx.textAlign = 'left'
}

/**
 * TEMPLATE 1: 3D Peeled Sticky Note Live Traction Milestone
 */
function drawTractionMilestoneCard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  ratio: AdminCardRatio,
  nums: AdminSocialNumbers
) {
  drawNightBackdrop(ctx, w, h)
  drawTopAndBottomChrome(
    ctx,
    w,
    h,
    ratio,
    'LIVE USAGE PULSE',
    nums.siteDisplay,
    'Claim your personal link free in 10 seconds'
  )

  const isLand = ratio === 'landscape'
  const isStory = ratio === 'story'
  const cardW = isLand ? w - 136 : w - 156
  const cardH = isLand ? 390 : isStory ? 1020 : 820
  const cardCy = isLand ? h * 0.49 : h * 0.475
  const peel = isLand ? 44 : 68

  ctx.save()
  ctx.translate(w / 2, cardCy)
  ctx.rotate(-0.018)

  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.58)'
  ctx.shadowBlur = 52
  ctx.shadowOffsetY = 24
  ctx.fillStyle = '#FFA800'
  peeledPath(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 16, peel)
  ctx.fill()
  ctx.restore()

  drawCornerFlap(ctx, cardW / 2, cardH / 2, peel, '#FFE3A1', '#CC7E00')

  // Masking tape
  ctx.fillStyle = 'rgba(255,255,255,0.28)'
  ctx.fillRect(-95, -cardH / 2 - 20, 190, 40)

  const pad = isLand ? 48 : 68
  const leftX = -cardW / 2 + pad
  const maxW = cardW - pad * 2
  const topY = -cardH / 2 + pad + (isLand ? 16 : 26)

  ctx.fillStyle = 'rgba(20, 17, 10, 0.72)'
  ctx.font = `700 ${isLand ? 17 : 23}px "Martian Mono", monospace`
  ctx.fillText('HONEST NOTES · SECRET CLUES · SPOTIFY MIXTAPES', leftX, topY)

  const hlSize = isLand ? 40 : isStory ? 62 : 54
  ctx.fillStyle = '#14110A'
  ctx.font = `700 ${hlSize}px "Bricolage Grotesque", sans-serif`
  const afterHl = wrapText(
    ctx,
    nums.headline,
    leftX,
    topY + (isLand ? 54 : 88),
    maxW,
    hlSize * 1.14,
    isLand ? 2 : 3
  )

  // 3 Bold Metric Blocks inside the sticky note
  const metrics: [string, string][] = [
    [nums.usersCount.toLocaleString(), 'LINKS CLAIMED'],
    [nums.notesCount.toLocaleString(), 'NOTES & CLUES'],
    [nums.playlistsCount.toLocaleString(), 'SPOTIFY DROPS'],
  ]

  if (isLand) {
    const colW = maxW / 3
    metrics.forEach(([val, label], i) => {
      const mx = leftX + i * colW
      const my = cardH / 2 - 74
      ctx.fillStyle = '#14110A'
      ctx.font = '800 58px "Bricolage Grotesque", sans-serif'
      ctx.fillText(val, mx, my)
      ctx.fillStyle = 'rgba(20, 17, 10, 0.72)'
      ctx.font = '700 15px "Martian Mono", monospace'
      ctx.fillText(label, mx, my + 28)
    })
  } else {
    const boxTop = Math.max(afterHl + (isStory ? 44 : 24), -20)
    const rowH = isStory ? 148 : 116
    metrics.forEach(([val, label], i) => {
      const ry = boxTop + i * (rowH + 16)
      ctx.fillStyle = 'rgba(20, 17, 10, 0.08)'
      roundRect(ctx, leftX, ry, maxW, rowH, 16)
      ctx.fill()

      ctx.fillStyle = '#14110A'
      ctx.font = `800 ${isStory ? 74 : 58}px "Bricolage Grotesque", sans-serif`
      ctx.fillText(val, leftX + 34, ry + (isStory ? 98 : 78))

      ctx.textAlign = 'right'
      ctx.fillStyle = 'rgba(20, 17, 10, 0.78)'
      ctx.font = `700 ${isStory ? 23 : 20}px "Martian Mono", monospace`
      ctx.fillText(label, leftX + maxW - 34, ry + (isStory ? 84 : 68))
      ctx.textAlign = 'left'
    })
  }

  ctx.restore()
}

/**
 * TEMPLATE 2: Sender Psychology Split (Hide Face vs Small Clue vs Full Chest)
 */
function drawPsychologyCard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  ratio: AdminCardRatio,
  nums: AdminSocialNumbers
) {
  drawNightBackdrop(ctx, w, h)
  drawTopAndBottomChrome(
    ctx,
    w,
    h,
    ratio,
    'HOW FRIENDS DROP NOTES',
    nums.siteDisplay,
    'Full chest or hide face? Claim your link free'
  )

  const isLand = ratio === 'landscape'
  const isStory = ratio === 'story'
  const cardW = isLand ? w - 136 : w - 156
  const cardH = isLand ? 392 : isStory ? 1020 : 820
  const cardCy = isLand ? h * 0.49 : h * 0.475

  ctx.save()
  ctx.translate(w / 2, cardCy)

  ctx.fillStyle = '#FFFDF8'
  ctx.shadowColor = 'rgba(0,0,0,0.5)'
  ctx.shadowBlur = 48
  roundRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 24)
  ctx.fill()
  ctx.shadowColor = 'transparent'

  const pad = isLand ? 48 : 68
  const leftX = -cardW / 2 + pad
  const maxW = cardW - pad * 2
  let y = -cardH / 2 + pad + (isLand ? 16 : 30)

  ctx.fillStyle = '#6B5E4C'
  ctx.font = `700 ${isLand ? 16 : 22}px "Martian Mono", monospace`
  ctx.fillText(`ACROSS ${nums.notesCount.toLocaleString()} NOTES ON TROVE`, leftX, y)

  y += isLand ? 52 : 80
  ctx.fillStyle = '#161310'
  const titleSz = isLand ? 38 : isStory ? 58 : 48
  ctx.font = `700 ${titleSz}px "Bricolage Grotesque", sans-serif`
  y = wrapText(
    ctx,
    'When you give friends a safe link, how honest do they get?',
    leftX,
    y,
    maxW,
    titleSz * 1.15,
    2
  )

  const bars: { label: string; pct: number; color: string }[] = [
    { label: 'Hide Face (No Name)', pct: nums.hideFacePct, color: '#A855F7' },
    { label: 'Drop Small Clue / Emoji', pct: nums.cluePct, color: '#FF6B35' },
    { label: 'Full Chest (Signed Name)', pct: nums.fullChestPct, color: '#22C58B' },
  ]

  const startY = y + (isLand ? 16 : isStory ? 64 : 40)
  const stepY = isLand ? 68 : isStory ? 172 : 134

  bars.forEach((b, idx) => {
    const by = startY + idx * stepY
    ctx.fillStyle = '#161310'
    ctx.font = `700 ${isLand ? 21 : 30}px "Plus Jakarta Sans", sans-serif`
    ctx.fillText(b.label, leftX, by)

    ctx.textAlign = 'right'
    ctx.font = `800 ${isLand ? 24 : 36}px "Bricolage Grotesque", sans-serif`
    ctx.fillText(`${b.pct}%`, leftX + maxW, by)
    ctx.textAlign = 'left'

    const trackY = by + (isLand ? 12 : 22)
    const trackH = isLand ? 20 : isStory ? 44 : 34
    ctx.fillStyle = '#EFE9DC'
    roundRect(ctx, leftX, trackY, maxW, trackH, trackH / 2)
    ctx.fill()

    const fillW = Math.max(trackH, (maxW * Math.max(4, b.pct)) / 100)
    ctx.fillStyle = b.color
    roundRect(ctx, leftX, trackY, fillW, trackH, trackH / 2)
    ctx.fill()
  })

  ctx.restore()
}

/**
 * TEMPLATE 3: Metallic Vinyl Record Mix Spotify Traction Card
 */
function drawMixtapeTractionCard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  ratio: AdminCardRatio,
  nums: AdminSocialNumbers
) {
  const bg = ctx.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, '#071114')
  bg.addColorStop(0.5, '#0E2025')
  bg.addColorStop(1, '#050B0D')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  drawTopAndBottomChrome(
    ctx,
    w,
    h,
    ratio,
    'SPOTIFY MIXTAPE DROPS',
    `${nums.siteDisplay}`,
    'Friends press playable Spotify songs onto your link'
  )

  const isLand = ratio === 'landscape'
  const isStory = ratio === 'story'
  const sleeveW = isLand ? 330 : isStory ? 650 : 540
  const sleeveH = isLand ? 370 : isStory ? 750 : 620
  const sleeveCx = isLand ? w * 0.36 : w * 0.41
  const sleeveCy = isLand ? h * 0.48 : h * 0.46
  const discR = isLand ? 168 : isStory ? 320 : 265
  const discCx = sleeveCx + sleeveW * 0.38

  // Metallic bronze-gold vinyl disc
  ctx.save()
  ctx.beginPath()
  ctx.arc(discCx, sleeveCy, discR, 0, Math.PI * 2)
  ctx.clip()
  if (typeof ctx.createConicGradient === 'function') {
    const conic = ctx.createConicGradient(-0.5, discCx, sleeveCy)
    conic.addColorStop(0, '#3D2B1C')
    conic.addColorStop(0.2, '#F5DEC0')
    conic.addColorStop(0.45, '#2A1E15')
    conic.addColorStop(0.7, '#EAD0AE')
    conic.addColorStop(1, '#3D2B1C')
    ctx.fillStyle = conic
  } else {
    ctx.fillStyle = '#C89E6E'
  }
  ctx.fillRect(discCx - discR, sleeveCy - discR, discR * 2, discR * 2)
  for (let r = discR * 0.36; r < discR - 3; r += 4.5) {
    ctx.strokeStyle = Math.round(r) % 2 === 0 ? 'rgba(255,242,222,0.2)' : 'rgba(15,11,8,0.45)'
    ctx.lineWidth = 1.3
    ctx.beginPath()
    ctx.arc(discCx, sleeveCy, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillStyle = '#12100E'
  ctx.beginPath()
  ctx.arc(discCx, sleeveCy, discR * 0.34, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Polaroid Sleeve
  ctx.save()
  ctx.translate(sleeveCx, sleeveCy)
  ctx.rotate(-0.055)
  ctx.shadowColor = 'rgba(0,0,0,0.65)'
  ctx.shadowBlur = 46
  ctx.fillStyle = '#F4EFE6'
  roundRect(ctx, -sleeveW / 2, -sleeveH / 2, sleeveW, sleeveH, 8)
  ctx.fill()
  ctx.shadowColor = 'transparent'

  const pad = isLand ? 16 : 26
  const artW = sleeveW - pad * 2
  const artH = artW * 0.92
  const artX = -sleeveW / 2 + pad
  const artY = -sleeveH / 2 + pad

  ctx.fillStyle = '#0D2229'
  roundRect(ctx, artX, artY, artW, artH, 4)
  ctx.fill()

  ctx.fillStyle = '#1DB954'
  ctx.font = `700 ${isLand ? 14 : 22}px "Martian Mono", monospace`
  ctx.fillText('PLAYABLE SPOTIFY CRATE', artX + 24, artY + (isLand ? 34 : 52))

  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 ${isLand ? 68 : isStory ? 132 : 108}px "Bricolage Grotesque", sans-serif`
  ctx.fillText(
    nums.playlistsCount.toLocaleString(),
    artX + 24,
    artY + artH - (isLand ? 70 : 112)
  )

  ctx.fillStyle = 'rgba(255,255,255,0.82)'
  ctx.font = `600 ${isLand ? 20 : 32}px "Plus Jakarta Sans", sans-serif`
  ctx.fillText('records pressed by friends', artX + 24, artY + artH - (isLand ? 28 : 48))

  ctx.fillStyle = '#141210'
  ctx.font = `800 ${isLand ? 19 : 30}px "Bricolage Grotesque", sans-serif`
  ctx.fillText(
    `${nums.usersCount.toLocaleString()} crates · ${nums.notesCount.toLocaleString()} notes`,
    artX,
    artY + artH + (isLand ? 36 : 64)
  )
  ctx.restore()
}

/**
 * TEMPLATE 4: 4 Morphing Themes Feature Showcase Card
 */
function drawVibesShowcaseCard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  ratio: AdminCardRatio,
  nums: AdminSocialNumbers
) {
  drawNightBackdrop(ctx, w, h)
  drawTopAndBottomChrome(
    ctx,
    w,
    h,
    ratio,
    '4 INTERACTIVE WORLDS',
    nums.siteDisplay,
    'Switch themes live — your notes morph in mid-air'
  )

  const isLand = ratio === 'landscape'
  const isStory = ratio === 'story'
  const gridW = isLand ? w - 136 : w - 160
  const startX = (w - gridW) / 2
  const topY = isLand ? 105 : isStory ? 240 : 175

  if (!isLand) {
    ctx.fillStyle = '#FFFDF8'
    ctx.font = `700 ${isStory ? 62 : 50}px "Bricolage Grotesque", sans-serif`
    wrapText(
      ctx,
      'Not another boring anonymous form. Pick your world:',
      startX,
      topY,
      gridW,
      isStory ? 70 : 56,
      2
    )
  }

  const cards = [
    {
      title: '1. Night Lanterns',
      sub: 'Glowing lights floating over shimmering water',
      bg: '#FF8552',
      ink: '#1A0B04',
    },
    {
      title: '2. Thermal Receipt',
      sub: 'Dry jokes & gists rung up on a cash register',
      bg: '#FF5C9A',
      ink: '#1F0610',
    },
    {
      title: '3. Paper Desk',
      sub: 'Masking-taped sticky notes with 3D peeled corners',
      bg: '#FFB81C',
      ink: '#1B1202',
    },
    {
      title: '4. Cassette Mixtape',
      sub: 'Side A memories + playable Spotify turntables',
      bg: '#EC6CA6',
      ink: '#1C0711',
    },
  ]

  const cardsTop = isLand ? 116 : isStory ? 440 : 330
  const gap = isLand ? 20 : 28
  const colW = (gridW - gap) / 2
  const rowH = isLand ? 180 : isStory ? 500 : 380

  cards.forEach((c, idx) => {
    const col = idx % 2
    const row = Math.floor(idx / 2)
    const cx = startX + col * (colW + gap)
    const cy = cardsTop + row * (rowH + gap)

    ctx.fillStyle = c.bg
    roundRect(ctx, cx, cy, colW, rowH, 22)
    ctx.fill()

    ctx.fillStyle = c.ink
    ctx.font = `800 ${isLand ? 26 : isStory ? 40 : 34}px "Bricolage Grotesque", sans-serif`
    ctx.fillText(c.title, cx + 30, cy + (isLand ? 54 : 78))

    ctx.font = `500 ${isLand ? 18 : isStory ? 28 : 24}px "Plus Jakarta Sans", sans-serif`
    wrapText(
      ctx,
      c.sub,
      cx + 30,
      cy + (isLand ? 92 : 138),
      colW - 60,
      isLand ? 24 : 36,
      3
    )

    if (!isLand && c.title.includes(nums.topThemeLabel.split(' ')[1] || 'Lanterns')) {
      ctx.fillStyle = 'rgba(0,0,0,0.82)'
      roundRect(ctx, cx + 30, cy + rowH - 72, 220, 42, 21)
      ctx.fill()
      ctx.fillStyle = '#FFFDF8'
      ctx.font = '700 17px "Martian Mono", monospace'
      ctx.fillText('★ MOST PICKED', cx + 52, cy + rowH - 45)
    }
  })
}

function peeledPath(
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

function drawCornerFlap(
  ctx: CanvasRenderingContext2D,
  rightX: number,
  botY: number,
  peel: number,
  under: string,
  crease: string
) {
  ctx.save()
  ctx.fillStyle = 'rgba(0,0,0,0.16)'
  ctx.beginPath()
  ctx.moveTo(rightX - peel - 8, botY)
  ctx.lineTo(rightX - peel, botY - peel - 6)
  ctx.lineTo(rightX, botY - peel)
  ctx.closePath()
  ctx.fill()

  const g = ctx.createLinearGradient(rightX - peel, botY - peel, rightX, botY)
  g.addColorStop(0, under)
  g.addColorStop(1, crease)
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(rightX - peel, botY)
  ctx.lineTo(rightX - peel + 4, botY - peel + 4)
  ctx.lineTo(rightX, botY - peel)
  ctx.closePath()
  ctx.fill()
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

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lineH: number,
  maxLines: number
): number {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line)
      line = word
      if (lines.length >= maxLines) break
    } else {
      line = test
    }
  }
  if (line && lines.length < maxLines) lines.push(line)
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineH))
  return y + lines.length * lineH
}

export type SocialPlatformId = 'tiktok' | 'instagram' | 'linkedin' | 'facebook'

export function buildPlatformPostCopy(
  platform: SocialPlatformId,
  nums: AdminSocialNumbers
): { hook: string; caption: string; firstComment: string; bestFormat: string } {
  const siteUrl = 'https://trovepal.vercel.app'

  if (platform === 'linkedin') {
    return {
      bestFormat: '4:5 Portrait PNG (1080×1350) + Link in First Comment',
      hook: 'What happens when you replace cold anonymous forms with tactile digital keepsakes?',
      caption: `Most anonymous message apps feel cold, disposable, and forgettable.\n\nSo I built Trove — an interactive keepsake space where friends can drop honest notes, playful clues ("we met in August ☕"), or playable Spotify song recommendations across 4 live-morphing worlds (Night Lanterns, Thermal Receipt, Paper Desk, and Cassette Mixtape).\n\nEarly usage pulse so far:\n• ${nums.usersCount.toLocaleString()} personal spaces live\n• ${nums.notesCount.toLocaleString()} notes, memories & clues sent\n• ${nums.playlistsCount.toLocaleString()} Spotify tracks & playlists pressed\n• ${nums.hideFacePct}% chose "Hide Face" (anonymous), ${nums.cluePct}% dropped a playful clue, and ${nums.fullChestPct}% signed with full chest\n• Most picked vibe: ${nums.topThemeLabel}\n\nZero app download, $0 free to claim in 10 seconds — either save with a simple password or open instantly with a username.\n\nTry the live interactive night river or claim your handle (link in first comment 👇)\n\n#BuildInPublic #WebDev #ProductDesign #IndieHacker #Trove #ConsumerTech`,
      firstComment: `Claim your personal link or test the live interactive Lanterns demo here → ${siteUrl}`,
    }
  }

  if (platform === 'instagram') {
    return {
      bestFormat: '9:16 Story with Link Sticker + 4:5 Carousel Feed Post',
      hook: 'Talk am with full chest… or drop a small clue 👀🏮',
      caption: `${nums.notesCount.toLocaleString()} honest notes, confessions & Spotify songs dropped on Trove already 👀✨\n\nInstead of boring text boxes, your friends can:\n🏮 Float a glowing lantern over your night river\n🧾 Ring up dry jokes on a thermal receipt ("No refunds")\n📝 Pin a 3D sticky note with a secret clue\n💿 Press a playable Spotify song onto your Mixtape\n\n${nums.hideFacePct}% of people are hiding face right now while ${nums.fullChestPct}% are talking with full chest 😭\n\nClaim your own free link in 10 seconds → ${siteUrl} (link in bio / story sticker!)\n\n#Trove #AnonymousMessages #SpotifyMixtape #WhatsAppStatus #NaijaTwitter #SendMeANote`,
      firstComment: `Tap my bio link or visit ${siteUrl} to claim trove/your-name in 10 seconds!`,
    }
  }

  if (platform === 'tiktok') {
    return {
      bestFormat: '12–18s Screen-Recording Video + 9:16 Card as Cover Frame',
      hook: 'On-screen text (0–2s): "POV: You put this link on your WhatsApp status and people actually get honest 😭🏮"',
      caption: `If you get mind, talk am with full chest — or hide face & drop small clue 👀🔥 ${nums.notesCount.toLocaleString()} notes & ${nums.playlistsCount.toLocaleString()} Spotify songs dropped on Trove! Claim your link free at trovepal.vercel.app #trove #anonymousmessages #whatsappstatus #naijatiktok #spotifymixtape #fyp`,
      firstComment: `Link to claim yours (takes 10 secs, no email needed): ${siteUrl}`,
    }
  }

  // Facebook
  return {
    bestFormat: '4:5 Portrait Image in Feed + Link in First Comment (avoids FB link-reach penalty)',
    hook: 'If you get mind, talk am with full chest — or hide face & drop a small clue 👀',
    caption: `People have already dropped ${nums.notesCount.toLocaleString()} honest wishes, sweet memories, confessions & ${nums.playlistsCount.toLocaleString()} playable Spotify songs on Trove!\n\nYou get TWO links in 10 seconds:\n1️⃣ Your Note & Clue link (Lanterns, Receipt, Paper Desk, or Cassette)\n2️⃣ Your dedicated Spotify Mixtape link where friends press songs for you\n\n${nums.hideFacePct}% of senders hid their face, ${nums.cluePct}% dropped a small clue, and ${nums.fullChestPct}% signed their real name 😄\n\nClaim your own free link in the first comment below 👇`,
    firstComment: `Claim your personal link free here (no email needed) → ${siteUrl}`,
  }
}
