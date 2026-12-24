import type { IncomingMessage, ServerResponse } from 'node:http'
import { getSpacePublic, validTheme } from './_lib/db.js'
import type { SpacePublic } from './_lib/db.js'
import { renderSpaceOgPng } from './_lib/ogCard.js'

function requestOrigin(req: IncomingMessage): string {
  const proto =
    (typeof req.headers['x-forwarded-proto'] === 'string' &&
      req.headers['x-forwarded-proto'].split(',')[0].trim()) ||
    'https'
  const host =
    (typeof req.headers['x-forwarded-host'] === 'string' &&
      req.headers['x-forwarded-host'].split(',')[0].trim()) ||
    req.headers.host ||
    'trove.app'
  return `${proto}://${host}`
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const url = new URL(req.url || '/og/default.png', 'http://localhost')
    const origin = requestOrigin(req)

    let handle = (url.searchParams.get('handle') || '').trim()
    let kind: 'message' | 'mixtape' =
      url.searchParams.get('kind') === 'mixtape' ? 'mixtape' : 'message'

    if (!handle) {
      const target = (url.searchParams.get('target') || '').replace(/\.png$/i, '').trim()
      if (target) {
        handle = target
      } else {
        // Parse direct path e.g. /og/mara/mixtape.png or /og/mara.png
        const parts = url.pathname
          .replace(/^\/og\/?/, '')
          .split('/')
          .filter(Boolean)
        if (parts.length >= 2 && parts[1].toLowerCase().startsWith('mixtape')) {
          handle = parts[0]
          kind = 'mixtape'
        } else if (parts.length === 1) {
          handle = parts[0].replace(/\.png$/i, '')
        }
      }
    }

    let space: SpacePublic | null = null
    if (handle && handle !== 'default') {
      space = await getSpacePublic(handle)
      const themeOverride = url.searchParams.get('theme')
      if (space && validTheme(themeOverride)) {
        space = { ...space, theme: themeOverride }
      }
    }

    const png = await renderSpaceOgPng(space, origin, kind)
    res.statusCode = 200
    res.setHeader('Content-Type', 'image/png')
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60, stale-while-revalidate=600')
    res.end(png)
  } catch (err) {
    res.statusCode = 500
    res.setHeader('Content-Type', 'application/json')
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Failed to render OG image',
      })
    )
  }
}
