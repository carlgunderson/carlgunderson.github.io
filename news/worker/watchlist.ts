import { watchlist, WATCHLIST_MAX } from '../shared/watchlist'
import type { MoverNews, WatchItem } from '../shared/types'
import { cleanText } from './parse'

// Finnhub free tier: 60 calls/minute. Key goes in a header so it never
// appears in URLs or logs.
const BASE = 'https://finnhub.io/api/v1'
const NEWS_DAYS = 3
const NEWS_PER_TICKER = 3

type Quote = { c: number; d: number | null; dp: number | null; pc: number; t: number }
type News = { datetime: number; headline: string; source: string; url: string }

const day = (t: number) => new Date(t).toISOString().slice(0, 10)

const get = async <T>(path: string, key: string): Promise<T> => {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'x-finnhub-token': key },
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`Finnhub HTTP ${res.status} for ${path.split('?')[0]}`)
  return res.json<T>()
}

export const toWatchItem = (ticker: string, q: Quote | null, news: News[], now: number): WatchItem => ({
  ticker,
  // Finnhub returns all zeros for unknown symbols.
  price: q && q.c ? q.c : null,
  change: q?.d ?? null,
  changePct: q?.dp ?? null,
  prevClose: q && q.pc ? q.pc : null,
  quotedAt: q && q.t ? q.t * 1000 : null,
  news: news
    .filter(n => n.headline && /^https?:\/\//.test(n.url))
    .sort((a, b) => b.datetime - a.datetime)
    .slice(0, NEWS_PER_TICKER)
    .map((n): MoverNews => ({
      title: cleanText(n.headline, 200) ?? n.headline,
      link: n.url,
      publisher: n.source || null,
      publishedAt: n.datetime * 1000,
    })),
  fetchedAt: now,
})

export const refreshWatchlist = async (env: Env) => {
  const key = env.FINNHUB_API_KEY
  if (!key) return
  const now = Date.now()
  const tickers = [...new Set(watchlist.map(t => t.trim().toUpperCase()).filter(Boolean))].slice(0, WATCHLIST_MAX)
  const from = day(now - NEWS_DAYS * 86_400_000)
  const to = day(now)

  const results = await Promise.allSettled(
    tickers.map(async ticker => {
      const [q, news] = await Promise.all([
        get<Quote>(`/quote?symbol=${ticker}`, key).catch(() => null),
        get<News[]>(`/company-news?symbol=${ticker}&from=${from}&to=${to}`, key).catch(() => []),
      ])
      return toWatchItem(ticker, q, news, now)
    }),
  )
  const items = results.flatMap(r => (r.status === 'fulfilled' ? [r.value] : []))
  const insert = env.DB.prepare(
    `INSERT INTO watchlist (ticker, data, fetched_at) VALUES (?1, ?2, ?3)
     ON CONFLICT (ticker) DO UPDATE SET data = ?2, fetched_at = ?3`,
  )
  await env.DB.batch([
    ...items.map(i => insert.bind(i.ticker, JSON.stringify(i), now)),
    // Drop tickers removed from the config.
    env.DB.prepare(`DELETE FROM watchlist WHERE ticker NOT IN (${tickers.map(() => '?').join(', ') || "''"})`).bind(...tickers),
  ])
  console.log(JSON.stringify({ event: 'watchlist', tickers: tickers.length, stored: items.length }))
}

export const readWatchlist = async (db: D1Database) => {
  const { results } = await db.prepare('SELECT data FROM watchlist').all<{ data: string }>()
  const byTicker = new Map(results.map(r => [(JSON.parse(r.data) as WatchItem).ticker, JSON.parse(r.data) as WatchItem]))
  // Keep config order.
  return watchlist.map(t => byTicker.get(t.trim().toUpperCase())).filter((i): i is WatchItem => !!i)
}

export const lastWatchlistFetch = (db: D1Database) =>
  db.prepare('SELECT MAX(fetched_at) AS t FROM watchlist').first<number | null>('t')
