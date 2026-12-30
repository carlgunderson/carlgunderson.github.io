import type { Category, ItemType } from './sources'

export type Item = {
  id: string
  sourceId: string
  type: ItemType
  category: Category
  title: string
  link: string
  summary: string | null
  // Same-origin proxy path (/api/img/<id>) when the feed supplied an image.
  image: string | null
  paywalled: boolean
  // The reader page is likely to have the full text.
  readable: boolean
  // Length of the full text, when the feed carried it.
  words: number | null
  publishedAt: number
}

export type ReadResponse = {
  item: Item
  // Untrusted: src/article.tsx rebuilds it from an allowlist before showing it.
  html: string | null
  origin: 'feed' | 'page'
}

export type ItemsResponse = {
  items: Item[]
  nextCursor: string | null
  updatedAt: number | null
}

export type SourceStatus = {
  id: string
  name: string
  homepage: string
  type: ItemType
  category: Category
  paywalled: boolean
  lastSuccess: number | null
  lastError: string | null
  itemCount: number
}

export type SourcesResponse = {
  sources: SourceStatus[]
  // D1 rows written by ingest today (UTC) and the cap where ingest pauses.
  writes: { today: number; budget: number }
}

export type MoverNews = {
  title: string
  link: string
  publisher: string | null
  publishedAt: number | null
}

export type Mover = {
  ticker: string
  price: number
  changePct: number
  volume: number
  news: MoverNews[]
}

export type MarketMovers = {
  // Trading day the data is for, YYYY-MM-DD (US/Eastern).
  day: string
  // Provider's last-updated stamp, as given.
  asOf: string
  gainers: Mover[]
  losers: Mover[]
}

export type MarketsResponse = {
  movers: MarketMovers | null
  configured: boolean
}

export type WatchItem = {
  ticker: string
  price: number | null
  change: number | null
  changePct: number | null
  prevClose: number | null
  // Quote time from Finnhub (ms).
  quotedAt: number | null
  news: MoverNews[]
  fetchedAt: number
}

export type WatchlistResponse = {
  items: WatchItem[]
  configured: boolean
}
