import { describe, expect, it } from 'vitest'
import { toWatchItem } from '../worker/watchlist'

describe('toWatchItem', () => {
  it('maps a quote and keeps the newest valid headlines', () => {
    const w = toWatchItem(
      'NVDA',
      { c: 150.5, d: 3.2, dp: 2.17, pc: 147.3, t: 1797000000 },
      [
        { datetime: 1, headline: 'Old', source: 'X', url: 'https://x/1' },
        { datetime: 3, headline: 'Newest', source: 'Reuters', url: 'https://x/3' },
        { datetime: 2, headline: 'Bad link', source: 'Y', url: 'javascript:alert(1)' },
      ],
      42,
    )
    expect(w).toMatchObject({ ticker: 'NVDA', price: 150.5, change: 3.2, changePct: 2.17, quotedAt: 1797000000000, fetchedAt: 42 })
    expect(w.news.map(n => n.title)).toEqual(['Newest', 'Old'])
  })

  it('treats an all-zero quote as unknown', () => {
    expect(toWatchItem('NOPE', { c: 0, d: null, dp: null, pc: 0, t: 0 }, [], 0)).toMatchObject({ price: null, quotedAt: null })
  })
})
