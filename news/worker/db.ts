import { pageReadable } from '../shared/readable'
import { sourceById } from '../shared/sources'
import type { Item, ItemsResponse } from '../shared/types'

type Row = {
  id: string
  source_id: string
  title: string
  link: string
  summary: string | null
  image: string | null
  published_at: number
  words: number | null
}

const COLUMNS = 'id, source_id, title, link, summary, image, items.published_at, words'

// Items from sources removed from config are dropped from responses.
const toItem = (r: Row): Item[] => {
  const source = sourceById.get(r.source_id)
  return source ? [{
  id: r.id,
  sourceId: r.source_id,
  type: source.type,
  category: source.category,
  title: r.title,
  link: r.link,
  summary: r.summary,
  // The query versions the URL so edge, service-worker and browser caches of
  // older full-size images are bypassed.
  image: r.image ? `/api/img/${r.id}?w=320` : null,
  paywalled: !!source.paywalled,
  readable: source.type === 'article' && (r.words !== null || pageReadable.has(source.id)),
  words: r.words,
  publishedAt: r.published_at,
}] : []
}

// Keyset pagination: cursor is "<published_at>.<id>" of the last item seen.
export const encodeCursor = (i: Pick<Item, 'publishedAt' | 'id'>) => `${i.publishedAt}.${i.id}`

export const decodeCursor = (c: string | null) => {
  const m = c?.match(/^(\d+)\.([0-9a-f]+)$/)
  return m ? { publishedAt: Number(m[1]), id: m[2] } : null
}

export const lastIngest = async (db: D1Database) => {
  const v = await db.prepare(`SELECT value FROM meta WHERE key = 'last_ingest'`).first<string>('value')
  return v ? Number(v) : null
}

// Most recent time any source fetched successfully, shown as "Updated …".
export const lastSuccess = (db: D1Database) =>
  db.prepare('SELECT MAX(last_success) AS t FROM source_state').first<number | null>('t')

export const searchWords = (q?: string | null) =>
  (q ?? '').trim().slice(0, 100).split(/\s+/).filter(Boolean).slice(0, 5)

export const listItems = async (
  db: D1Database,
  { sourceIds, cursor, limit, q }: { sourceIds?: string[] | null; cursor?: string | null; limit: number; q?: string | null },
): Promise<ItemsResponse> => {
  const where: string[] = []
  const params: (string | number)[] = []
  if (sourceIds) {
    if (!sourceIds.length) return { items: [], nextCursor: null, updatedAt: await lastSuccess(db) }
    // One JSON parameter: D1 allows 100 bound parameters per query, and the
    // YouTube tab alone has nearly that many sources.
    where.push('source_id IN (SELECT value FROM json_each(?))')
    params.push(JSON.stringify(sourceIds))
  }
  // Plain LIKE over a week of items: no extra index or FTS table, so search
  // costs D1 reads only, never writes. Every word must match.
  for (const word of searchWords(q)) {
    const pattern = `%${word.replace(/[\\%_]/g, m => `\\${m}`)}%`
    where.push(`(title LIKE ? ESCAPE '\\' OR summary LIKE ? ESCAPE '\\')`)
    params.push(pattern, pattern)
  }
  const c = decodeCursor(cursor ?? null)
  if (c) {
    where.push('(published_at < ? OR (published_at = ? AND id < ?))')
    params.push(c.publishedAt, c.publishedAt, c.id)
  }
  const sql = `SELECT ${COLUMNS} FROM items
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY published_at DESC, id DESC LIMIT ?`
  const { results } = await db.prepare(sql).bind(...params, limit + 1).all<Row>()
  const page = results.slice(0, limit)
  const last = page.at(-1)
  return {
    items: page.flatMap(toItem),
    nextCursor: results.length > limit && last ? encodeCursor({ publishedAt: last.published_at, id: last.id }) : null,
    updatedAt: await lastSuccess(db),
  }
}

export const readableItem = async (db: D1Database, id: string) => {
  const row = await db
    .prepare(`SELECT ${COLUMNS}, html FROM items LEFT JOIN article_text ON item_id = id WHERE id = ?`)
    .bind(id).first<Row & { html: string | null }>()
  const [item] = row ? toItem(row) : []
  return row && item ? { item, feedHtml: row.html } : null
}

export const itemImage = (db: D1Database, id: string) =>
  db.prepare('SELECT image FROM items WHERE id = ?').bind(id).first<string | null>('image')

export const sourceStates = async (db: D1Database) => {
  const { results } = await db
    .prepare('SELECT source_id, last_success, last_error, item_count FROM source_state')
    .all<{ source_id: string; last_success: number | null; last_error: string | null; item_count: number }>()
  return new Map(results.map(r => [r.source_id, r]))
}
