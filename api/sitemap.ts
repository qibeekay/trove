import type { IncomingMessage, ServerResponse } from 'node:http'
import { listSitemapHandles } from './_lib/db.js'

function resolveOrigin(req: IncomingMessage): string {
  const configured = (process.env.PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '')
  if (configured) return configured
  const proto =
    (typeof req.headers['x-forwarded-proto'] === 'string' &&
      req.headers['x-forwarded-proto'].split(',')[0].trim()) ||
    'https'
  const host =
    (typeof req.headers['x-forwarded-host'] === 'string' &&
      req.headers['x-forwarded-host'].split(',')[0].trim()) ||
    req.headers.host ||
    'trovepal.vercel.app'
  return `${proto}://${host}`
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const origin = resolveOrigin(req)
  const today = new Date().toISOString().slice(0, 10)
  const handles = await listSitemapHandles(100)

  const urls: { loc: string; priority: string; freq: string }[] = [
    { loc: `${origin}/`, priority: '1.0', freq: 'daily' },
    { loc: `${origin}/claim`, priority: '0.9', freq: 'weekly' },
  ]

  for (const h of handles) {
    urls.push({ loc: `${origin}/${encodeURIComponent(h)}`, priority: '0.7', freq: 'weekly' })
    urls.push({
      loc: `${origin}/${encodeURIComponent(h)}/mixtape`,
      priority: '0.6',
      freq: 'weekly',
    })
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      (u) =>
        `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><changefreq>${u.freq}</changefreq><priority>${u.priority}</priority></url>`
    ),
    '</urlset>',
  ].join('\n')

  res.statusCode = 200
  res.setHeader('Content-Type', 'application/xml; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400')
  res.end(xml)
}
