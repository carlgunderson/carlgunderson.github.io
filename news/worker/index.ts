import { isCategory, isItemType, sources, sourceById } from '../shared/sources'
import type { SourcesResponse } from '../shared/types'
import { lastIngest, listItems, sourceStates } from './db'
import { renderRss } from './feed'
import { ingest } from './ingest'

// If the cron has not run for this long (fresh deploy, missed trigger),
// the next API read kicks off an ingest in the background.
const STALE_MS = 30 * 60_000

const IMG_HOSTS = ['ytimg.com', 'redd.it', 'redditmedia.com']

const json = (body: unknown, maxAge = 60) =>
  Response.json(body, { headers: { 'cache-control': `public, max-age=${maxAge}` } })

const refreshIfStale = async (env: Env, ctx: ExecutionContext) => {
  const last = await lastIngest(env.DB)
  if (!last || Date.now() - last > STALE_MS) ctx.waitUntil(ingest(env).catch(console.error))
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url)
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 })

    switch (url.pathname) {
      case '/api/items': {
        await refreshIfStale(env, ctx)
        const q = url.searchParams
        const source = q.get('source')
        const category = q.get('category')
        const type = q.get('type')
        if (source && !sourceById.has(source)) return json({ error: 'unknown source' }, 0)
        if (category && !isCategory(category)) return json({ error: 'unknown category' }, 0)
        if (type && !isItemType(type)) return json({ error: 'unknown type' }, 0)
        const sourceIds = source || category || type
          ? sources
              .filter(s => (!source || s.id === source) && (!category || s.category === category) && (!type || s.type === type))
              .map(s => s.id)
          : null
        const limit = Math.min(Math.max(Number(q.get('limit')) || 50, 1), 100)
        return json(await listItems(env.DB, { sourceIds, cursor: q.get('cursor'), limit }))
      }

      case '/api/sources': {
        const states = await sourceStates(env.DB)
        const body: SourcesResponse = {
          sources: sources.map(({ id, name, homepage, type, category }) => {
            const s = states.get(id)
            return {
              id,
              name,
              homepage,
              type,
              category,
              lastSuccess: s?.last_success ?? null,
              lastError: s?.last_error ?? null,
              itemCount: s?.item_count ?? 0,
            }
          }),
        }
        return json(body)
      }

      // Same-origin proxy for video thumbnails so the reader never makes
      // third-party requests. Allowlisted hosts only, so it is not an open proxy.
      case '/api/img': {
        const target = URL.parse(url.searchParams.get('u') ?? '')
        if (!target || target.protocol !== 'https:' || !IMG_HOSTS.some(h => target.hostname === h || target.hostname.endsWith(`.${h}`)))
          return new Response('Bad image url', { status: 400 })
        const upstream = await fetch(target, { cf: { cacheTtl: 86_400, cacheEverything: true } }).catch(() => null)
        if (!upstream?.ok || !upstream.headers.get('content-type')?.startsWith('image/'))
          return new Response('Image unavailable', { status: 502 })
        return new Response(upstream.body, {
          headers: {
            'content-type': upstream.headers.get('content-type')!,
            'cache-control': 'public, max-age=604800, immutable',
          },
        })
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

  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(ingest(env))
  },
} satisfies ExportedHandler<Env>
