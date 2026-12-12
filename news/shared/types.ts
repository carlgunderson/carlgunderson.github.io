import type { Category, ItemType } from './sources'

export type Item = {
  id: string
  sourceId: string
  type: ItemType
  category: Category
  title: string
  link: string
  summary: string | null
  image: string | null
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
  lastSuccess: number | null
  lastError: string | null
  itemCount: number
}

export type SourcesResponse = {
  sources: SourceStatus[]
}
