import type { Source } from '../shared/sources'
import type { ParsedEntry } from './parse'
import { cleanText } from './parse'

// Reddit often answers 403/429 to anonymous requests from cloud IPs, which
// includes Workers. A free "script" app gives OAuth app-only access:
// https://www.reddit.com/prefs/apps  ->  set REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET.
// Without them, ingest falls back to the public .rss URL and records any error.

type Creds = { id: string; secret: string; userAgent: string }

type Listing = {
  data: {
    children: {
      data: {
        id: string
        title: string
        permalink: string
        selftext?: string
        created_utc: number
        stickied?: boolean
        score?: number
        num_comments?: number
        thumbnail?: string
        preview?: { images?: { source?: { url?: string } }[] }
      }
    }[]
  }
}

export const redditCreds = (env: Env, userAgent: string): Creds | null =>
  env.REDDIT_CLIENT_ID && env.REDDIT_CLIENT_SECRET
    ? { id: env.REDDIT_CLIENT_ID, secret: env.REDDIT_CLIENT_SECRET, userAgent }
    : null

let cachedToken: { value: string; expires: number } | null = null

const token = async ({ id, secret, userAgent }: Creds) => {
  if (cachedToken && cachedToken.expires > Date.now() + 60_000) return cachedToken.value
  const res = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: {
      authorization: `Basic ${btoa(`${id}:${secret}`)}`,
      'content-type': 'application/x-www-form-urlencoded',
      'user-agent': userAgent,
    },
    body: 'grant_type=client_credentials',
  })
  if (!res.ok) throw new Error(`Reddit token HTTP ${res.status}`)
  const { access_token, expires_in } = await res.json<{ access_token: string; expires_in: number }>()
  cachedToken = { value: access_token, expires: Date.now() + expires_in * 1000 }
  return access_token
}

export const mapListing = (listing: Listing): ParsedEntry[] =>
  listing.data.children
    .map(c => c.data)
    .filter(p => !p.stickied)
    .map(p => {
      const preview = p.preview?.images?.[0]?.source?.url?.replaceAll('&amp;', '&') ?? null
      const stats = `${p.score ?? 0} upvotes · ${p.num_comments ?? 0} comments`
      const body = cleanText(p.selftext ?? null, 300)
      return {
        guid: `t3_${p.id}`,
        title: cleanText(p.title, 300) ?? p.title,
        link: `https://www.reddit.com${p.permalink}`,
        summary: body ? `${stats} · ${body}` : stats,
        image: preview && /^https:\/\//.test(preview) ? preview : null,
        publishedAt: p.created_utc * 1000,
      }
    })

export const fetchRedditOAuth = async (source: Source & { reddit: NonNullable<Source['reddit']> }, creds: Creds, signal: AbortSignal) => {
  const { subreddit, sort, t } = source.reddit
  const url = new URL(`https://oauth.reddit.com/r/${subreddit}/${sort}`)
  url.searchParams.set('limit', '25')
  url.searchParams.set('raw_json', '1')
  if (t) url.searchParams.set('t', t)
  const res = await fetch(url, {
    headers: { authorization: `Bearer ${await token(creds)}`, 'user-agent': creds.userAgent },
    signal,
  })
  if (!res.ok) throw new Error(`Reddit HTTP ${res.status}`)
  return mapListing(await res.json<Listing>())
}
