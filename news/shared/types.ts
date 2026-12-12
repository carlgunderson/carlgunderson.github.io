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
  publishedAt: number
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
}
