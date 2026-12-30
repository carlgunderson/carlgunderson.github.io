import { instance } from '../shared/instance'
import type { ReadResponse } from '../shared/types'
import { readableItem } from './db'

const MAX_PAGE_BYTES = 4_000_000

// schema.org flag publishers put on subscriber-only articles. Some still send
// the text in the page; the reader leaves those to the publisher's site.
export const isSubscriberOnly = (html: string) => /"isAccessibleForFree"\s*:\s*"?(?:false|no)\b/i.test(html)

// The browser does the extraction, so drop what it never needs.
export const slim = (html: string) =>
  html.replace(/<(script|style|svg|noscript|iframe)\b[\s\S]*?<\/\1\s*>/gi, '').replace(/<!--[\s\S]*?-->/g, '')

const decode = (body: ArrayBuffer, contentType: string) => {
  const charset = contentType.match(/charset=["']?([\w-]+)/i)?.[1] ?? 'utf-8'
  try {
    return new TextDecoder(charset).decode(body)
  } catch {
    return new TextDecoder().decode(body)
  }
}

export const fetchPage = async (link: string): Promise<string | null> => {
  const res = await fetch(link, {
    headers: { 'user-agent': `${new URL(instance.siteUrl).host}/1.0 (personal feed reader)`, accept: 'text/html' },
    signal: AbortSignal.timeout(12_000),
  }).catch(() => null)
  const type = res?.headers.get('content-type') ?? ''
  if (!res?.ok || !type.includes('html') || Number(res.headers.get('content-length') ?? 0) > MAX_PAGE_BYTES) {
    await res?.body?.cancel()
    return null
  }
  const body = await res.arrayBuffer().catch(() => null)
  if (!body || body.byteLength > MAX_PAGE_BYTES) return null
  const html = decode(body, type)
  return isSubscriberOnly(html) ? null : slim(html)
}

// Only stored items can be read, so this is not an open proxy.
export const readArticle = async (req: Request, env: Env, ctx: ExecutionContext, id: string) => {
  const cache = caches.default
  const hit = await cache.match(req)
  if (hit) return hit
  const found = await readableItem(env.DB, id)
  if (!found) return Response.json({ error: 'not found' }, { status: 404 })
  const { item, feedHtml } = found
  const html = feedHtml ?? (item.readable ? await fetchPage(item.link) : null)
  const body: ReadResponse = { item, html, origin: feedHtml ? 'feed' : 'page' }
  const res = Response.json(body, {
    headers: { 'cache-control': `public, max-age=${html ? 86_400 : 300}`, 'x-robots-tag': 'noindex' },
  })
  ctx.waitUntil(cache.put(req, res.clone()))
  return res
}
