// One codebase, several readers. The build picks the instance from
// CLOUDFLARE_ENV (see vite.config.ts), which also selects the wrangler env.

declare const __INSTANCE__: string

export type InstanceId = 'carl' | 'paige'

export type Instance = {
  id: InstanceId
  name: string
  description: string
  siteUrl: string
  // D1's free plan allows 100,000 rows written per day across the whole
  // account, shared by every instance. Ingest pauses at this many.
  writeBudget: number
  // Stock movers and watchlist (Carl's Alpha Vantage/Finnhub keys).
  markets: boolean
}

const instances: Record<InstanceId, Instance> = {
  carl: {
    id: 'carl',
    name: 'CarlNews',
    description: 'Daily current events from multiple sources.',
    siteUrl: 'https://feed.carlgunderson.com',
    writeBudget: 55_000,
    markets: true,
  },
  paige: {
    id: 'paige',
    name: 'PaigeNews',
    description: 'Spirit, plant medicine, wellness, crypto and fiber art, gathered daily.',
    siteUrl: 'https://paige.carlgunderson.com',
    writeBudget: 25_000,
    markets: false,
  },
}

const id = typeof __INSTANCE__ === 'string' && __INSTANCE__ in instances ? (__INSTANCE__ as InstanceId) : 'carl'

export const instance = instances[id]
export const instanceById = instances
