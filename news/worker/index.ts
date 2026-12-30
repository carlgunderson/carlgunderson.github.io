import { isItemType, isTopic, sources, sourceById, toCategory } from '../shared/sources'
import type { MarketsResponse, SourcesResponse, WatchlistResponse } from '../shared/types'
import { itemImage, lastIngest, listItems, sourceStates } from './db'
import { renderRss } from './feed'
import { DAILY_WRITE_BUDGET, ingest, writesToday } from './ingest'
import { readArticle } from './read'
import { latestMovers, refreshMovers } from './markets'
import { lastWatchlistFetch, readWatchlist, refreshWatchlist } from './watchlist'

// If the cron has not run for this long (fresh deploy, missed trigger),
// the next API read kicks off an ingest in the background.
const STALE_MS = 30 * 60_000
// Movers refresh on their own cron after the US close; this is the backstop.
const MOVERS_STALE_MS = 12 * 3_600_000
const MOVERS_CRON = '15 22 * * 1-5'
const WATCHLIST_CRON = '5-59/15 * * * *'
// Thumbnails render at most 160 CSS px wide; 2x for retina.
const THUMB_WIDTH = 320
// Lead image on the reader page, asked for with ?w=1440.
const LEAD_WIDTH = 1440


const json = (body: unknown, maxAge = 60) =>
  Response.json(body, { headers: { 'cache-control': `public, max-age=${maxAge}` } })

const refreshIfStale = async (env: Env, ctx: ExecutionContext) => {
  const last = await lastIngest(env.DB)
  if (!last || Date.now() - last > STALE_MS) ctx.waitUntil(ingest(env).catch(console.error))
}

// Item images are fetched by the Worker and served same-origin, so the reader
// never contacts publisher CDNs. Only URLs already stored on an item can be
// fetched, so this is not an open proxy. Responses are edge-cached.
const proxyImage = async (req: Request, env: Env, ctx: ExecutionContext, id: string) => {
  const cache = caches.default
  const hit = await cache.match(req)
  if (hit) return hit
  const src = await itemImage(env.DB, id)
  const target = src ? URL.parse(src) : null
  if (!target || !/^https?:$/.test(target.protocol)) return new Response('Not found', { status: 404 })
  const width = new URL(req.url).searchParams.get('w') === String(LEAD_WIDTH) ? LEAD_WIDTH : THUMB_WIDTH
  const headers = { accept: 'image/avif,image/webp,image/*;q=0.8' }
  // Resize to thumbnail size with Cloudflare Images transformations (free
  // plan: 5,000 unique transformations/month, enable on the zone). If they
  // are not enabled the request fails and we fall back to the original.
  const resized = await fetch(target, {
    headers,
    signal: AbortSignal.timeout(10_000),
    cf: { image: { width, fit: 'scale-down', format: 'webp', quality: 75 } },
  }).catch(() => null)
  const upstream = resized?.ok && resized.headers.get('content-type')?.startsWith('image/')
    ? resized
    : await fetch(target, { headers, signal: AbortSignal.timeout(10_000) }).catch(() => null)
  const type = upstream?.headers.get('content-type') ?? ''
  if (!upstream?.ok || !type.startsWith('image/') || type.includes('svg'))
    return new Response('Image unavailable', { status: 502, headers: { 'cache-control': 'public, max-age=3600' } })
  const res = new Response(upstream.body, {
    headers: {
      'content-type': type,
      'cache-control': 'public, max-age=604800, immutable',
      'x-content-type-options': 'nosniff',
    },
  })
  ctx.waitUntil(cache.put(req, res.clone()))
  return res
}

// Source logos: the site's favicon, looked up server-side by domain through
// Google's favicon service (DuckDuckGo as fallback) and edge-cached for a
// week, so the reader stays same-origin. Only configured sources resolve.
const LOGO_SIZE = 64
const logoUpstreams = (domain: string) => [
  `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=${LOGO_SIZE}`,
  `https://icons.duckduckgo.com/ip3/${encodeURIComponent(domain)}.ico`,
]

const proxyLogo = async (req: Request, ctx: ExecutionContext, sourceId: string) => {
  const source = sourceById.get(sourceId)
  if (!source) return new Response('Not found', { status: 404 })
  const cache = caches.default
  const hit = await cache.match(req)
  if (hit) return hit
  const domain = new URL(source.homepage).hostname.replace(/^www\./, '')
  for (const target of logoUpstreams(domain)) {
    const upstream = await fetch(target, { signal: AbortSignal.timeout(8_000) }).catch(() => null)
    const type = upstream?.headers.get('content-type') ?? ''
    if (!upstream?.ok || !type.startsWith('image/') || type.includes('svg')) continue
    const res = new Response(upstream.body, {
      headers: {
        'content-type': type,
        'cache-control': 'public, max-age=604800',
        'x-content-type-options': 'nosniff',
      },
    })
    ctx.waitUntil(cache.put(req, res.clone()))
    return res
  }
  return new Response('Logo unavailable', { status: 404, headers: { 'cache-control': 'public, max-age=86400' } })
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url)
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 })

    const img = url.pathname.match(/^\/api\/img\/([0-9a-f]{24})$/)
    if (img) return proxyImage(req, env, ctx, img[1])
    const logo = url.pathname.match(/^\/api\/logo\/([a-z0-9-]{1,64})$/)
    if (logo) return proxyLogo(req, ctx, logo[1])

    const read = url.pathname.match(/^\/api\/read\/([0-9a-f]{24})$/)
    if (read) return readArticle(req, env, ctx, read[1])

    switch (url.pathname) {
      case '/api/items': {
        await refreshIfStale(env, ctx)
        const q = url.searchParams
        const source = q.get('source')
        const category = toCategory(q.get('category'))
        const type = q.get('type')
        const topic = q.get('topic')
        if (source && !sourceById.has(source)) return json({ error: 'unknown source' }, 0)
        if (q.get('category') && !category) return json({ error: 'unknown category' }, 0)
        if (type && !isItemType(type)) return json({ error: 'unknown type' }, 0)
        if (topic && !isTopic(topic)) return json({ error: 'unknown topic' }, 0)
        const sourceIds = source || category || type || topic
          ? sources
              .filter(s =>
                (!source || s.id === source) &&
                (!category || s.category === category) &&
                (!type || s.type === type) &&
                (!topic || s.topic === topic))
              .map(s => s.id)
          : null
        const limit = Math.min(Math.max(Number(q.get('limit')) || 50, 1), 100)
        return json(await listItems(env.DB, { sourceIds, cursor: q.get('cursor'), limit, q: q.get('q') }))
      }

      case '/api/sources': {
        const states = await sourceStates(env.DB)
        const body: SourcesResponse = {
          sources: sources.map(({ id, name, homepage, type, category, paywalled }) => {
            const s = states.get(id)
            return {
              id,
              name,
              homepage,
              type,
              category,
              paywalled: !!paywalled,
              lastSuccess: s?.last_success ?? null,
              lastError: s?.last_error ?? null,
              itemCount: s?.item_count ?? 0,
            }
          }),
          writes: { today: await writesToday(env.DB), budget: DAILY_WRITE_BUDGET },
        }
        return json(body)
      }

      case '/api/markets': {
        const latest = await latestMovers(env.DB)
        const configured = !!env.ALPHA_VANTAGE_API_KEY
        if (configured && (!latest || Date.now() - latest.fetchedAt > MOVERS_STALE_MS))
          ctx.waitUntil(refreshMovers(env).catch(e => console.error(String(e))))
        const body: MarketsResponse = { movers: latest?.movers ?? null, configured }
        return json(body, 300)
      }

      case '/api/watchlist': {
        const configured = !!env.FINNHUB_API_KEY
        const last = await lastWatchlistFetch(env.DB)
        if (configured && (!last || Date.now() - last > STALE_MS))
          ctx.waitUntil(refreshWatchlist(env).catch(e => console.error(String(e))))
        const body: WatchlistResponse = { items: await readWatchlist(env.DB), configured }
        return json(body, 60)
      }

      case '/feed.xml': {
        await refreshIfStale(env, ctx)
        const { items, updatedAt } = await listItems(env.DB, { limit: 100 })
        return new Response(renderRss(items, env.SITE_URL || url.origin, updatedAt), {
          headers: {
            'content-type': 'application/rss+xml; charset=utf-8',
            'cache-control': 'public, max-age=300',
          },
        })
      }
    }

    return json({ error: 'not found' }, 0)
  },

  async scheduled(controller, env, ctx) {
    const job =
      controller.cron === MOVERS_CRON
        ? refreshMovers(env, { force: true })
        : controller.cron === WATCHLIST_CRON
          ? refreshWatchlist(env)
          : ingest(env)
    ctx.waitUntil(job.catch(e => console.error(String(e))))
  },
} satisfies ExportedHandler<Env>
