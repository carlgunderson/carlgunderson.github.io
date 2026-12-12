import { sources, type Source } from '../shared/sources'
import { parseFeed, type ParsedEntry } from './parse'
import { fetchRedditOAuth, redditCreds } from './reddit'

const USER_AGENT = 'news.carlgunderson.com/1.0 (personal feed reader)'
const FETCH_TIMEOUT_MS = 10_000
// Items claiming a publish date in the future are clamped to fetch time.
const FUTURE_SKEW_MS = 10 * 60_000

export const itemId = async (sourceId: string, e: Pick<ParsedEntry, 'guid' | 'link'>) => {
  const key = `${sourceId}\n${e.guid ?? e.link}`
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))
  return [...new Uint8Array(hash).slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join('')
}

const fetchSource = async (source: Source, env: Env) => {
  const signal = AbortSignal.timeout(FETCH_TIMEOUT_MS)
  const creds = source.reddit ? redditCreds(env, USER_AGENT) : null
  if (source.reddit && creds) return fetchRedditOAuth({ ...source, reddit: source.reddit }, creds, signal)

  const res = await fetch(source.url, {
    headers: {
      'user-agent': USER_AGENT,
      accept: 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5',
    },
    signal,
    cf: { cacheTtl: 300 },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return parseFeed(await res.text())
}

const storeEntries = async (db: D1Database, source: Source, entries: ParsedEntry[], now: number) => {
  if (!entries.length) return
  const insert = db.prepare(
    `INSERT INTO items (id, source_id, title, link, summary, image, published_at, fetched_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET title = excluded.title, summary = excluded.summary`,
  )
  const rows = await Promise.all(
    entries.map(async e => {
      const published = Math.min(e.publishedAt ?? now, now + FUTURE_SKEW_MS)
      return insert.bind(await itemId(source.id, e), source.id, e.title, e.link, e.summary, e.image, published, now)
    }),
  )
  await db.batch(rows)
}

export const ingest = async (env: Env, now = Date.now()) => {
  const { DB } = env
  const results = await Promise.allSettled(
    sources.map(async source => {
      try {
        const entries = await fetchSource(source, env)
        await storeEntries(DB, source, entries, now)
        await DB.prepare(
          `INSERT INTO source_state (source_id, last_attempt, last_success, last_error, item_count)
           VALUES (?1, ?2, ?2, NULL, ?3)
           ON CONFLICT (source_id) DO UPDATE SET
             last_attempt = ?2, last_success = ?2, last_error = NULL, item_count = ?3`,
        ).bind(source.id, now, entries.length).run()
        return entries.length
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        await DB.prepare(
          `INSERT INTO source_state (source_id, last_attempt, last_error)
           VALUES (?1, ?2, ?3)
           ON CONFLICT (source_id) DO UPDATE SET last_attempt = ?2, last_error = ?3`,
        ).bind(source.id, now, message.slice(0, 500)).run()
        throw err
      }
    }),
  )

  const retentionMs = Number(env.RETENTION_DAYS || 7) * 86_400_000
  await DB.batch([
    DB.prepare('DELETE FROM items WHERE published_at < ?').bind(now - retentionMs),
    DB.prepare(
      `INSERT INTO meta (key, value) VALUES ('last_ingest', ?1)
       ON CONFLICT (key) DO UPDATE SET value = ?1`,
    ).bind(String(now)),
  ])

  const summary = results.map((r, i) => ({
    source: sources[i].id,
    ok: r.status === 'fulfilled',
    ...(r.status === 'fulfilled' ? { items: r.value } : { error: String(r.reason) }),
  }))
  console.log(JSON.stringify({ event: 'ingest', summary }))
  return summary
}
