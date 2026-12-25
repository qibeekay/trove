import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  accessDemo,
  allowRate,
  checkHandle,
  claimSpace,
  createMessage,
  createPlaylist,
  deleteMessage,
  deletePlaylist,
  getAdminStats,
  getInbox,
  getSpacePublic,
  HttpError,
  likePlaylist,
  loginWithPassword,
  patchMessage,
  reportMessage,
  reportPlaylist,
  resolveSpotifyOEmbed,
  seedSampleForOwner,
  updateSpace,
  verifyAdminSecret,
  verifyOwner,
} from './_lib/db.js'

type VercelReq = IncomingMessage & { body?: unknown; query?: Record<string, string | string[]> }

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  const body = JSON.stringify(payload)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(body)
}

async function readJsonBody(req: VercelReq): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body) as Record<string, unknown>
  }
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)))
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim()
  if (!raw) return {}
  return JSON.parse(raw) as Record<string, unknown>
}

function bearerToken(req: IncomingMessage): string {
  const auth = req.headers.authorization || ''
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim()
  }
  return ''
}

function clientIp(req: IncomingMessage): string {
  const xf = req.headers['x-forwarded-for']
  if (typeof xf === 'string' && xf) return xf.split(',')[0].trim()
  if (Array.isArray(xf) && xf[0]) return xf[0].split(',')[0].trim()
  return req.socket?.remoteAddress || '0.0.0.0'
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

export default async function handler(req: VercelReq, res: ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS')

  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }

  try {
    const parsedUrl = new URL(req.url || '/api/v1', 'http://localhost')
    let subPath = parsedUrl.pathname.replace(/^\/api\/v1\/?/, '')
    if (!subPath || subPath === 'v1') {
      const qRoute = parsedUrl.searchParams.get('route')
      if (qRoute) subPath = qRoute.replace(/^\/+/, '')
    }
    const segs = subPath
      .split('/')
      .filter(Boolean)
      .map((s) => decodeURIComponent(s))
    const method = (req.method || 'GET').toUpperCase()
    const ip = clientIp(req)

    // GET /api/v1/health
    if (method === 'GET' && segs.length === 1 && segs[0] === 'health') {
      sendJson(res, 200, {
        ok: true,
        service: 'trove-vercel',
        tursoConfigured: Boolean(process.env.TURSO_DATABASE_URL),
      })
      return
    }

    // GET /api/v1/admin/stats (Owner-only via ADMIN_SECRET Bearer token)
    if (method === 'GET' && segs.length === 2 && segs[0] === 'admin' && segs[1] === 'stats') {
      try {
        verifyAdminSecret(bearerToken(req))
      } catch (authErr) {
        if (
          authErr instanceof HttpError &&
          authErr.status === 401 &&
          !allowRate(`admin:${ip}`, 6, 10 * 60_000)
        ) {
          sendJson(res, 429, {
            error: 'Too many failed admin attempts — wait 10 minutes.',
          })
          return
        }
        throw authErr
      }
      sendJson(res, 200, await getAdminStats())
      return
    }

    // GET /api/v1/handles/:handle/check
    if (method === 'GET' && segs.length === 3 && segs[0] === 'handles' && segs[2] === 'check') {
      sendJson(res, 200, await checkHandle(segs[1]))
      return
    }

    // GET /api/v1/spotify/oembed?url=...
    if (method === 'GET' && segs.length === 2 && segs[0] === 'spotify' && segs[1] === 'oembed') {
      const rawUrl = parsedUrl.searchParams.get('url') || ''
      const meta = await resolveSpotifyOEmbed(rawUrl)
      if (!meta) {
        sendJson(res, 400, { error: 'Unrecognized Spotify link' })
        return
      }
      sendJson(res, 200, meta)
      return
    }

    // GET /api/v1/og/preview/:handle
    if (method === 'GET' && segs.length === 3 && segs[0] === 'og' && segs[1] === 'preview') {
      const sp = await getSpacePublic(segs[2])
      if (!sp) {
        sendJson(res, 404, { error: 'Link not found' })
        return
      }
      const origin = requestOrigin(req)
      sendJson(res, 200, {
        title: `Leave an honest note or playlist for ${sp.displayName} — Trove`,
        description: `Talk am with full chest, drop a small clue, hide face, or recommend a Spotify playlist for ${sp.displayName}.`,
        image: `${origin}/og/${sp.handle}.png?v=4&theme=${sp.theme}`,
        url: `${origin}/${sp.handle}`,
        card: 'summary_large_image',
      })
      return
    }

    // POST /api/v1/spaces
    if (method === 'POST' && segs.length === 1 && segs[0] === 'spaces') {
      if (!allowRate(`claim:${ip}`, 8, 10 * 60_000)) {
        sendJson(res, 429, {
          error: 'Too many links claimed recently — please wait a few minutes.',
        })
        return
      }
      const body = await readJsonBody(req)
      const created = await claimSpace({
        handle: typeof body.handle === 'string' ? body.handle : '',
        displayName: typeof body.displayName === 'string' ? body.displayName : undefined,
        theme: typeof body.theme === 'string' ? body.theme : undefined,
        password: typeof body.password === 'string' ? body.password : undefined,
        email: typeof body.email === 'string' ? body.email : undefined,
      })
      sendJson(res, 201, created)
      return
    }

    // POST /api/v1/auth/login
    if (method === 'POST' && segs.length === 2 && segs[0] === 'auth' && segs[1] === 'login') {
      if (!allowRate(`login:${ip}`, 10, 5 * 60_000)) {
        sendJson(res, 429, { error: 'Too many login attempts — wait a minute and try again.' })
        return
      }
      const body = await readJsonBody(req)
      const loggedIn = await loginWithPassword(
        typeof body.handle === 'string' ? body.handle : '',
        typeof body.password === 'string' ? body.password : ''
      )
      sendJson(res, 200, loggedIn)
      return
    }

    if (segs[0] === 'spaces' && segs.length >= 2) {
      const handle = segs[1]

      // GET /api/v1/spaces/:handle
      if (method === 'GET' && segs.length === 2) {
        const sp = await getSpacePublic(handle)
        if (!sp) {
          sendJson(res, 404, { error: 'Link not claimed yet' })
          return
        }
        sendJson(res, 200, sp)
        return
      }

      // PATCH /api/v1/spaces/:handle
      if (method === 'PATCH' && segs.length === 2) {
        const owner = await verifyOwner(handle, bearerToken(req))
        const body = await readJsonBody(req)
        const updated = await updateSpace(owner.handle, {
          displayName: typeof body.displayName === 'string' ? body.displayName : undefined,
          theme: typeof body.theme === 'string' ? body.theme : undefined,
          signedOnly: typeof body.signedOnly === 'boolean' ? body.signedOnly : undefined,
          email: typeof body.email === 'string' ? body.email : undefined,
          password: typeof body.password === 'string' ? body.password : undefined,
        })
        sendJson(res, 200, updated)
        return
      }

      // POST /api/v1/spaces/:handle/verify
      if (method === 'POST' && segs.length === 3 && segs[2] === 'verify') {
        let key = bearerToken(req)
        if (!key) {
          const body = await readJsonBody(req).catch((): Record<string, unknown> => ({}))
          if (typeof body.key === 'string') key = body.key.trim()
        }
        const sp = await verifyOwner(handle, key)
        sendJson(res, 200, { space: sp, ownerKey: key })
        return
      }

      // POST /api/v1/spaces/:handle/demo-access
      if (method === 'POST' && segs.length === 3 && segs[2] === 'demo-access') {
        sendJson(res, 200, await accessDemo(handle))
        return
      }

      // POST /api/v1/spaces/:handle/seed
      if (method === 'POST' && segs.length === 3 && segs[2] === 'seed') {
        const owner = await verifyOwner(handle, bearerToken(req))
        await seedSampleForOwner(owner.handle)
        sendJson(res, 200, await getInbox(owner.handle))
        return
      }

      // GET /api/v1/spaces/:handle/inbox
      if (method === 'GET' && segs.length === 3 && segs[2] === 'inbox') {
        const owner = await verifyOwner(handle, bearerToken(req))
        sendJson(res, 200, await getInbox(owner.handle))
        return
      }

      // POST /api/v1/spaces/:handle/messages
      if (method === 'POST' && segs.length === 3 && segs[2] === 'messages') {
        if (!allowRate(`msg:${ip}:${handle}`, 20, 5 * 60_000)) {
          sendJson(res, 429, { error: 'Slow down — you’ve sent several notes in a row.' })
          return
        }
        const body = await readJsonBody(req)
        const msg = await createMessage(handle, body, ip)
        sendJson(res, 201, msg)
        return
      }

      // PATCH / DELETE /api/v1/spaces/:handle/messages/:id
      if (segs.length === 4 && segs[2] === 'messages') {
        const owner = await verifyOwner(handle, bearerToken(req))
        const msgId = segs[3]
        if (method === 'PATCH') {
          const body = await readJsonBody(req)
          await patchMessage(owner.handle, msgId, {
            opened: typeof body.opened === 'boolean' ? body.opened : undefined,
            clueRevealed: typeof body.clueRevealed === 'boolean' ? body.clueRevealed : undefined,
            keptClose: typeof body.keptClose === 'boolean' ? body.keptClose : undefined,
            pinned: typeof body.pinned === 'boolean' ? body.pinned : undefined,
            archived: typeof body.archived === 'boolean' ? body.archived : undefined,
            reactDelta: typeof body.reactDelta === 'number' ? body.reactDelta : undefined,
          })
          sendJson(res, 200, { ok: true })
          return
        }
        if (method === 'DELETE') {
          await deleteMessage(owner.handle, msgId)
          sendJson(res, 200, { ok: true })
          return
        }
      }

      // POST /api/v1/spaces/:handle/messages/:id/report
      if (
        method === 'POST' &&
        segs.length === 5 &&
        segs[2] === 'messages' &&
        segs[4] === 'report'
      ) {
        const owner = await verifyOwner(handle, bearerToken(req))
        const body = await readJsonBody(req).catch((): Record<string, unknown> => ({}))
        await reportMessage(
          owner.handle,
          segs[3],
          typeof body.reason === 'string' ? body.reason : ''
        )
        sendJson(res, 200, { ok: true })
        return
      }

      // POST /api/v1/spaces/:handle/playlists
      if (method === 'POST' && segs.length === 3 && segs[2] === 'playlists') {
        if (!allowRate(`pl:${ip}:${handle}`, 20, 5 * 60_000)) {
          sendJson(res, 429, { error: 'Slow down — too many playlist drops right now.' })
          return
        }
        const body = await readJsonBody(req)
        const pl = await createPlaylist(handle, body, ip)
        sendJson(res, 201, pl)
        return
      }

      // DELETE /api/v1/spaces/:handle/playlists/:id
      if (method === 'DELETE' && segs.length === 4 && segs[2] === 'playlists') {
        const owner = await verifyOwner(handle, bearerToken(req))
        await deletePlaylist(owner.handle, segs[3])
        sendJson(res, 200, { ok: true })
        return
      }

      // POST /api/v1/spaces/:handle/playlists/:id/like | report
      if (method === 'POST' && segs.length === 5 && segs[2] === 'playlists') {
        const owner = await verifyOwner(handle, bearerToken(req))
        if (segs[4] === 'like') {
          await likePlaylist(owner.handle, segs[3])
          sendJson(res, 200, { ok: true })
          return
        }
        if (segs[4] === 'report') {
          const body = await readJsonBody(req).catch((): Record<string, unknown> => ({}))
          await reportPlaylist(
            owner.handle,
            segs[3],
            typeof body.reason === 'string' ? body.reason : ''
          )
          sendJson(res, 200, { ok: true })
          return
        }
      }
    }

    sendJson(res, 404, { error: 'API route not found' })
  } catch (err) {
    if (err instanceof HttpError) {
      sendJson(res, err.status, { error: err.message })
      return
    }
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Internal server error',
    })
  }
}
