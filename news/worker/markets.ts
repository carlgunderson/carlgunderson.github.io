import type { MarketMovers, Mover, MoverNews } from '../shared/types'
import { cleanText, parseFeed } from './parse'

// Daily US stock movers from Alpha Vantage's free TOP_GAINERS_LOSERS endpoint
// (one request per refresh; free keys allow 25/day), plus headlines per ticker
// from Yahoo Finance's ticker RSS, falling back to a Bing News search.
// Needs the ALPHA_VANTAGE_API_KEY secret; without it the markets panel stays hidden.

const PER_SIDE = 5
const NEWS_PER_TICKER = 2
const NEWS_MAX_AGE_MS = 4 * 86_400_000
const USER_AGENT = 'feed.carlgunderson.com/1.0 (personal feed reader)'

type AvRow = { ticker: string; price: string; change_amount: string; change_percentage: string; volume: string }
type AvResponse = {
  last_updated?: string
  top_gainers?: AvRow[]
  top_losers?: AvRow[]
  Information?: string
  Note?: string
  'Error Message'?: string
}

// The raw lists are dominated by warrants, units and sub-$5 names that swing
// hundreds of percent on no news. Keep plain common-stock tickers that trade
// at a real price with real volume.
export const isMeaningful = (r: AvRow) =>
  /^[A-Z]{1,5}$/.test(r.ticker) && Number(r.price) >= 5 && Number(r.volume) >= 500_000

export const toMover = (r: AvRow): Mover => ({
  ticker: r.ticker,
  price: Number(r.price),
  changePct: Number.parseFloat(r.change_percentage),
  volume: Number(r.volume),
  news: [],
})

const getXml = async (url: string) => {
  const res = await fetch(url, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(10_000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.text()
}

// News-search titles may end with " - Publisher".
const splitPublisher = (title: string): [string, string | null] => {
  const m = title.match(/^(.*\S)\s+-\s+([^-]{2,60})$/)
  return m ? [m[1], m[2].trim()] : [title, null]
}

export const tickerNews = async (ticker: string, now = Date.now()): Promise<MoverNews[]> => {
  const fresh = (n: MoverNews) => !n.publishedAt || now - n.publishedAt < NEWS_MAX_AGE_MS
  try {
    const xml = await getXml(`https://feeds.finance.yahoo.com/rss/2.0/headline?s=${ticker}&region=US&lang=en-US`)
    const news = parseFeed(xml)
      .map(e => ({ title: e.title, link: e.link, publisher: null, publishedAt: e.publishedAt }))
      .filter(fresh)
    if (news.length) return news.slice(0, NEWS_PER_TICKER)
  } catch {}
  try {
    // Google News answers 503 to Workers; Bing News search RSS does not.
    const q = encodeURIComponent(`"${ticker}" stock`)
    const xml = await getXml(`https://www.bing.com/news/search?q=${q}&format=rss&setlang=en-US&cc=US`)
    return parseFeed(xml)
      .map(e => {
        const [title, publisher] = splitPublisher(e.title)
        return { title: cleanText(title) ?? title, link: e.link, publisher, publishedAt: e.publishedAt }
      })
      .filter(fresh)
      .slice(0, NEWS_PER_TICKER)
  } catch {
    return []
  }
}

export const parseMovers = (body: AvResponse): Omit<MarketMovers, 'day'> & { day: string } => {
  const problem = body.Information ?? body.Note ?? body['Error Message']
  if (problem || !body.top_gainers || !body.top_losers) throw new Error(`Alpha Vantage: ${problem ?? 'unexpected response'}`)
  const asOf = body.last_updated ?? ''
  return {
    day: asOf.slice(0, 10),
    asOf,
    gainers: body.top_gainers.filter(isMeaningful).slice(0, PER_SIDE).map(toMover),
    losers: body.top_losers.filter(isMeaningful).slice(0, PER_SIDE).map(toMover),
  }
}

// Free keys allow 25 requests/day. Every attempt, failed or not, is recorded,
// and no new attempt starts within MIN_ATTEMPT_GAP_MS of the last one.
const MIN_ATTEMPT_GAP_MS = 60 * 60_000

export const claimAttempt = async (db: D1Database, now = Date.now()) => {
  // Atomic: only succeeds if the previous attempt is old enough.
  const { meta } = await db
    .prepare(
      `INSERT INTO meta (key, value) VALUES ('movers_attempt', ?1)
       ON CONFLICT (key) DO UPDATE SET value = ?1 WHERE CAST(value AS INTEGER) <= ?2`,
    )
    .bind(String(now), now - MIN_ATTEMPT_GAP_MS)
    .run()
  return meta.changes > 0
}

// Alpha Vantage echoes the API key in its error text; never log or store it.
export const redact = (message: string, key: string) => (key ? message.split(key).join('[redacted]') : message)

export const refreshMovers = async (env: Env, { force = false } = {}) => {
  const key = env.ALPHA_VANTAGE_API_KEY
  if (!key) return null
  if (!(await claimAttempt(env.DB)) && !force) return null
  try {
    return await fetchAndStore(env, key)
  } catch (err) {
    throw new Error(redact(err instanceof Error ? err.message : String(err), key))
  }
}

const fetchAndStore = async (env: Env, key: string) => {
  const res = await fetch(`https://www.alphavantage.co/query?function=TOP_GAINERS_LOSERS&apikey=${encodeURIComponent(key)}`, {
    signal: AbortSignal.timeout(15_000),
  })
  if (!res.ok) throw new Error(`Alpha Vantage HTTP ${res.status}`)
  const movers = parseMovers(await res.json<AvResponse>())
  if (!/^\d{4}-\d{2}-\d{2}$/.test(movers.day)) throw new Error(`Alpha Vantage: bad last_updated ${movers.asOf}`)

  for (const m of [...movers.gainers, ...movers.losers]) m.news = await tickerNews(m.ticker)

  const now = Date.now()
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO market_movers (day, data, fetched_at) VALUES (?1, ?2, ?3)
       ON CONFLICT (day) DO UPDATE SET data = ?2, fetched_at = ?3`,
    ).bind(movers.day, JSON.stringify(movers), now),
    env.DB.prepare(`DELETE FROM market_movers WHERE day < date(?1, '-14 days')`).bind(movers.day),
  ])
  console.log(JSON.stringify({ event: 'movers', day: movers.day, gainers: movers.gainers.length, losers: movers.losers.length }))
  return movers
}

export const latestMovers = async (db: D1Database) => {
  const row = await db
    .prepare('SELECT data, fetched_at FROM market_movers ORDER BY day DESC LIMIT 1')
    .first<{ data: string; fetched_at: number }>()
  return row ? { movers: JSON.parse(row.data) as MarketMovers, fetchedAt: row.fetched_at } : null
}
