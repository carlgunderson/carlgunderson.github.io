import type { Source } from '../shared/sources'
import type { ParsedEntry } from './parse'
import { cleanText } from './parse'

type FinnhubNews = { id: number; datetime: number; headline: string; summary: string; url: string; image: string }

const finnhubNews = async (source: Source, env: Env): Promise<ParsedEntry[]> => {
  if (!env.FINNHUB_API_KEY) throw new Error('FINNHUB_API_KEY not set')
  // Key in a header, never the URL, so it stays out of logs.
  const res = await fetch(source.url, {
    headers: { 'x-finnhub-token': env.FINNHUB_API_KEY },
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`Finnhub HTTP ${res.status}`)
  return toEntries(await res.json<FinnhubNews[]>())
}

export const toEntries = (news: FinnhubNews[]): ParsedEntry[] =>
  news
    .filter(n => n.headline && /^https?:\/\//.test(n.url))
    .map(n => ({
      guid: `finnhub:${n.id}`,
      title: cleanText(n.headline) ?? n.headline,
      link: n.url,
      summary: cleanText(n.summary) || null,
      image: /^https?:\/\//.test(n.image) ? n.image : null,
      publishedAt: n.datetime ? n.datetime * 1000 : null,
      content: null,
    }))

export const fetchApiSource = (source: Source, env: Env) => {
  switch (source.api) {
    case 'finnhub-news':
      return finnhubNews(source, env)
    default:
      throw new Error(`unknown api ${source.api}`)
  }
}
