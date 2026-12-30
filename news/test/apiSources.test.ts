import { describe, expect, it } from 'vitest'
import { toEntries } from '../worker/apiSources'

describe('Finnhub market news', () => {
  it('maps items and drops ones without a usable link', () => {
    const entries = toEntries([
      { id: 1, datetime: 1_797_000_000, headline: 'Apple pops 5% after earnings beat', summary: 'Shares &amp; more', url: 'https://example.com/a', image: '' },
      { id: 2, datetime: 1_797_000_000, headline: 'No link', summary: '', url: '', image: '' },
    ])
    expect(entries).toEqual([
      { guid: 'finnhub:1', title: 'Apple pops 5% after earnings beat', link: 'https://example.com/a', summary: 'Shares & more', image: null, publishedAt: 1_797_000_000_000, content: null },
    ])
  })
})
