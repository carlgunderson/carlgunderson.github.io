import { DEFAULT_EVERY_MINUTES, sources, type Source } from '../shared/sources'
import { instance } from '../shared/instance'
import { fetchApiSource } from './apiSources'
import { cleanText, isShort, parseFeed, type ParsedEntry } from './parse'

const USER_AGENT = `${new URL(instance.siteUrl).host}/1.0 (personal feed reader)`
const FETCH_TIMEOUT_MS = 20_000
const MAX_FETCHES_PER_RUN = 40
// Items claiming a publish date in the future are clamped to fetch time.
const FUTURE_SKEW_MS = 10 * 60_000

const shortHash = async (data: BufferSource) => {
  const hash = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(hash).slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join('')
}

export const itemId = async (sourceId: string, e: Pick<ParsedEntry, 'guid' | 'link'>) => {
  const key = `${sourceId}\n${e.guid ?? e.link}`
  return shortHash(new TextEncoder().encode(key))
}

type StoredItem = { id: string; link: string; words?: number | null }

// Some outlets change an item's guid when they edit it (BBC appends #0, #1…),
// so an unknown guid falls back to the stored item with the same link. Links
// used by several entries (podcasts linking to their homepage) identify nothing.
// `all` is the whole feed; `stored` is newest first.
export const assignIds = async (sourceId: string, entries: ParsedEntry[], all: ParsedEntry[], stored: StoredItem[]) => {
  const uses = new Map<string, number>()
  for (const e of all) uses.set(e.link, (uses.get(e.link) ?? 0) + 1)
  const known = new Set(stored.map(s => s.id))
  const byLink = new Map(stored.toReversed().map(s => [s.link, s.id]))
  return Promise.all(entries.map(async e => {
    const id = await itemId(sourceId, e)
    return known.has(id) || uses.get(e.link) !== 1 ? id : byLink.get(e.link) ?? id
  }))
}

type Validators = { etag: string | null; last_modified: string | null; body_hash: string | null }

// Per-source cleanup: strip a fixed title suffix, and drop summaries that
// only repeat the headline (Google News descriptions do this).
export const tidy = (source: Pick<Source, 'titleSuffix'>, e: ParsedEntry): ParsedEntry => {
  const title = source.titleSuffix && e.title.endsWith(source.titleSuffix)
    ? e.title.slice(0, -source.titleSuffix.length).trim()
    : e.title
  const summary = e.summary && e.summary.toLowerCase().startsWith(title.toLowerCase()) ? null : e.summary
  return { ...e, title, summary }
}

// Conditional GET: unchanged feeds answer 304 with no body, which is cheaper
// for both sides and keeps rate-limited publishers happy. Many feeds send no
// validators or ignore them, so an identical body also counts as unchanged
// and is not parsed again.
export const fetchSource = async (source: Source, prev: Validators | null, env: Env) => {
  if (source.api) return { entries: (await fetchApiSource(source, env)).map(e => tidy(source, e)), validators: null }
  const res = await fetch(source.url, {
    headers: {
      'user-agent': USER_AGENT,
      accept: 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5',
      ...(prev?.etag ? { 'if-none-match': prev.etag } : {}),
      ...(prev?.last_modified ? { 'if-modified-since': prev.last_modified } : {}),
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })
  if (res.status === 304) return { entries: null, validators: prev }
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const body = await res.arrayBuffer()
  const validators: Validators = {
    etag: res.headers.get('etag'),
    last_modified: res.headers.get('last-modified'),
    body_hash: await shortHash(body),
  }
  if (validators.body_hash === prev?.body_hash) return { entries: null, validators }
  return {
    entries: parseFeed(new TextDecoder().decode(body)).filter(e => !isShort(e.link)).map(e => tidy(source, e)),
    validators,
  }
}

// Some feeds (Hugging Face, Deno, Bun) ship their whole archive. Only the
// newest entries inside the retention window are worth writing.
const MAX_ENTRIES_PER_SOURCE = 50

export const recentEntries = (entries: ParsedEntry[], now: number, retentionMs: number) =>
  entries
    .map(e => ({ ...e, publishedAt: Math.min(e.publishedAt ?? now, now + FUTURE_SKEW_MS) }))
    .filter(e => e.publishedAt >= now - retentionMs)
    .sort((a, b) => b.publishedAt - a.publishedAt)
    .slice(0, MAX_ENTRIES_PER_SOURCE)

// Shorter bodies are teasers, not articles worth a reader page.
const MIN_ARTICLE_WORDS = 250
const MAX_ARTICLE_CHARS = 300_000

export const articleWords = (html: string | null) => {
  if (!html || html.length > MAX_ARTICLE_CHARS) return null
  const words = cleanText(html)?.split(' ').length ?? 0
  return words >= MIN_ARTICLE_WORDS ? words : null
}

const storeEntries = async (db: D1Database, source: Source, entries: ParsedEntry[], now: number, retentionMs: number) => {
  const recent = recentEntries(entries, now, retentionMs)
  if (!recent.length) return 0
  const { results: stored } = await db
    .prepare('SELECT id, link, words FROM items WHERE source_id = ? ORDER BY published_at DESC')
    .bind(source.id).all<StoredItem>()
  const ids = await assignIds(source.id, recent, entries, stored)
  const storedWords = new Map(stored.map(s => [s.id, s.words ?? null]))
  const words = recent.map((e, i) =>
    storedWords.get(ids[i]) ?? (source.type === 'article' ? articleWords(e.content) : null))
  // The WHERE keeps unchanged rows untouched, so a refetch costs no D1 writes.
  const insert = db.prepare(
    `INSERT INTO items (id, source_id, title, link, summary, image, published_at, fetched_at, words)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET title = excluded.title, summary = excluded.summary, words = excluded.words
     WHERE items.title IS NOT excluded.title OR items.summary IS NOT excluded.summary OR items.words IS NOT excluded.words`,
  )
  const insertText = db.prepare('INSERT OR REPLACE INTO article_text (item_id, html, published_at) VALUES (?, ?, ?)')
  const rows = recent.flatMap((e, i) => [
    insert.bind(ids[i], source.id, e.title, e.link, e.summary, e.image, e.publishedAt, now, words[i]),
    ...(words[i] && !storedWords.get(ids[i]) ? [insertText.bind(ids[i], e.content, e.publishedAt)] : []),
  ])
  const results = await db.batch(rows)
  return results.reduce((n, r) => n + (r.meta.rows_written ?? 0), 0)
}

// D1's free plan allows 100,000 rows written per day (UTC), counting every
// index entry, across every instance on the account. Ingest stops for the day well before that, so markets,
// watchlist and reads keep working and the account is never locked out.
export const DAILY_WRITE_BUDGET = instance.writeBudget
const writesKey = (now: number) => `writes:${new Date(now).toISOString().slice(0, 10)}`

export const writesToday = async (db: D1Database, now = Date.now()) =>
  Number(await db.prepare('SELECT value FROM meta WHERE key = ?').bind(writesKey(now)).first<string>('value') ?? 0)

export const ingest = async (env: Env, now = Date.now()) => {
  const { DB } = env
  const used = await writesToday(DB, now)
  if (used >= DAILY_WRITE_BUDGET) {
    console.log(JSON.stringify({ event: 'ingest-skipped', reason: 'daily D1 write budget reached', used }))
    return []
  }
  let written = 0
  const { results: prevRows } = await DB.prepare(
    'SELECT source_id, etag, last_modified, body_hash, last_attempt FROM source_state',
  ).all<Validators & { source_id: string; last_attempt: number }>()
  const prev = new Map(prevRows.map(r => [r.source_id, r]))
  const retentionMs = Number(env.RETENTION_DAYS || 7) * 86_400_000
  // Small slack so a 60-minute source is not skipped by a few seconds of cron jitter.
  const due = (s: (typeof sources)[number]) =>
    now - (prev.get(s.id)?.last_attempt ?? 0) >= (s.everyMinutes ?? DEFAULT_EVERY_MINUTES) * 60_000 - 60_000
  // Free Workers may make 50 outbound requests per invocation. Fetch the
  // longest-waiting sources first, up to the cap; the rest go next run.
  const batch = sources
    .filter(due)
    .sort((a, b) => (prev.get(a.id)?.last_attempt ?? 0) - (prev.get(b.id)?.last_attempt ?? 0))
    .slice(0, MAX_FETCHES_PER_RUN)
  const results = await Promise.allSettled(
    batch.map(async source => {
      try {
        const { entries, validators } = await fetchSource(source, prev.get(source.id) ?? null, env)
        if (entries) written += await storeEntries(DB, source, entries, now, retentionMs)
        const state = await DB.prepare(
          `INSERT INTO source_state (source_id, last_attempt, last_success, last_error, item_count, etag, last_modified, body_hash)
           VALUES (?1, ?2, ?2, NULL, COALESCE(?3, 0), ?4, ?5, ?6)
           ON CONFLICT (source_id) DO UPDATE SET
             last_attempt = ?2, last_success = ?2, last_error = NULL,
             item_count = COALESCE(?3, item_count), etag = ?4, last_modified = ?5, body_hash = ?6`,
        ).bind(source.id, now, entries?.length ?? null, validators?.etag ?? null, validators?.last_modified ?? null, validators?.body_hash ?? null).run()
        written += state.meta.rows_written ?? 0
        return entries?.length ?? 'not modified'
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        const state = await DB.prepare(
          `INSERT INTO source_state (source_id, last_attempt, last_error)
           VALUES (?1, ?2, ?3)
           ON CONFLICT (source_id) DO UPDATE SET last_attempt = ?2, last_error = ?3`,
        ).bind(source.id, now, message.slice(0, 500)).run()
        written += state.meta.rows_written ?? 0
        throw err
      }
    }),
  )

  const cleanup = await DB.batch([
    DB.prepare('DELETE FROM items WHERE published_at < ?').bind(now - retentionMs),
    DB.prepare('DELETE FROM article_text WHERE published_at < ?').bind(now - retentionMs),
    DB.prepare(
      `INSERT INTO meta (key, value) VALUES ('last_ingest', ?1)
       ON CONFLICT (key) DO UPDATE SET value = ?1`,
    ).bind(String(now)),
  ])
  written += cleanup.reduce((n, r) => n + (r.meta.rows_written ?? 0), 0) + 2
  await DB.batch([
    DB.prepare(
      `INSERT INTO meta (key, value) VALUES (?1, ?2)
       ON CONFLICT (key) DO UPDATE SET value = CAST(value AS INTEGER) + ?2`,
    ).bind(writesKey(now), written),
    DB.prepare("DELETE FROM meta WHERE key LIKE 'writes:%' AND key < ?").bind(writesKey(now - 2 * 86_400_000)),
  ])

  const summary = results.map((r, i) => ({
    source: batch[i].id,
    ok: r.status === 'fulfilled',
    ...(r.status === 'fulfilled' ? { items: r.value } : { error: String(r.reason) }),
  }))
  console.log(JSON.stringify({ event: 'ingest', written, writesToday: used + written, summary }))
  return summary
}
