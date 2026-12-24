import fs from 'node:fs'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { getSpacePublic, RESERVED_HANDLES, sanitizeHandle } from './_lib/db.js'
import { injectMetaHtml } from './_lib/ogCard.js'

const FALLBACK_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Trove</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`

let cachedBaseHtml: string | null = null

async function loadBaseHtml(origin: string): Promise<string> {
  if (cachedBaseHtml) return cachedBaseHtml

  const distPath = path.join(process.cwd(), 'dist', 'index.html')
  if (fs.existsSync(distPath)) {
    cachedBaseHtml = fs.readFileSync(distPath, 'utf8')
    return cachedBaseHtml
  }

  try {
    const resp = await fetch(`${origin}/index.html`, {
      headers: { 'x-trove-internal': '1' },
    })
    if (resp.ok) {
      const html = await resp.text()
      if (html.includes('<div id="root">')) {
        cachedBaseHtml = html
        return html
      }
    }
  } catch {
    // fallback below
  }

  return FALLBACK_HTML
}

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
  const origin = requestOrigin(req)
  const url = new URL(req.url || '/', 'http://localhost')

  let rawHandle = url.searchParams.get('handle') || ''
  let kind: 'message' | 'mixtape' =
    url.searchParams.get('kind') === 'mixtape' ? 'mixtape' : 'message'

  if (!rawHandle) {
    const segs = url.pathname.split('/').filter(Boolean)
    if (segs.length >= 1) rawHandle = segs[0]
    if (segs.length >= 2 && segs[1].toLowerCase() === 'mixtape') kind = 'mixtape'
  }

  const handle = sanitizeHandle(rawHandle)
  const [baseHtml, space] = await Promise.all([
    loadBaseHtml(origin),
    handle && !RESERVED_HANDLES.has(handle) ? getSpacePublic(handle) : Promise.resolve(null),
  ])

  const html = injectMetaHtml(baseHtml, space, origin, kind)
  res.statusCode = 200
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=300')
  res.end(html)
}
