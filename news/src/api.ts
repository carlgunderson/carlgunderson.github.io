import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import type { ItemsResponse, MarketsResponse, ReadResponse, SourcesResponse, WatchlistResponse } from '../shared/types'
import { isMixed } from './blend'
import type { Category, ItemType, Topic } from '../shared/sources'

const get = async <T>(path: string): Promise<T> => {
  const res = await fetch(path, { headers: { accept: 'application/json' } })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  return res.json() as Promise<T>
}

export type Filters = { category?: Category; type?: ItemType; source?: string; topic?: Topic; q?: string }

const qs = (params: Record<string, string | undefined>) => {
  const s = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1])).toString()
  return s ? `?${s}` : ''
}

// The unfiltered view mixes categories within each page, so it loads the
// largest page the API allows to have something of everything to mix.
const pageSize = (f: Filters) => (isMixed(f) ? '100' : undefined)

export const itemsQuery = (f: Filters) =>
  infiniteQueryOptions({
    queryKey: ['items', f],
    queryFn: ({ pageParam }) => get<ItemsResponse>(`/api/items${qs({ ...f, limit: pageSize(f), cursor: pageParam })}`),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: last => last.nextCursor ?? undefined,
  })

export const justInQuery = queryOptions({
  queryKey: ['items', 'just-in'],
  queryFn: () => get<ItemsResponse>('/api/items?category=breaking&type=article&limit=20'),
})

export const readQuery = (id: string) =>
  queryOptions({
    queryKey: ['read', id],
    queryFn: () => get<ReadResponse>(`/api/read/${id}`),
    // Articles don't change while being read.
    staleTime: Infinity,
    refetchInterval: false,
  })

export const sourcesQuery = queryOptions({
  queryKey: ['sources'],
  queryFn: () => get<SourcesResponse>('/api/sources'),
})

export const marketsQuery = queryOptions({
  queryKey: ['markets'],
  queryFn: () => get<MarketsResponse>('/api/markets'),
  staleTime: 10 * 60_000,
})

export const watchlistQuery = queryOptions({
  queryKey: ['watchlist'],
  queryFn: () => get<WatchlistResponse>('/api/watchlist'),
})
