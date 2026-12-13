import { describe, expect, it } from 'vitest'
import { parseMovers } from '../worker/markets'

const row = (ticker: string, price: string, pct: string, volume = '2000000') => ({
  ticker,
  price,
  change_amount: '1',
  change_percentage: pct,
  volume,
})

describe('parseMovers', () => {
  it('keeps real common stocks and drops warrants, units and penny stocks', () => {
    const m = parseMovers({
      last_updated: '2026-12-11 16:15:59 US/Eastern',
      top_gainers: [row('ABCDW', '0.5', '300%'), row('XYZ+', '12', '80%'), row('TINY', '2.10', '60%'), row('NVDA', '150.25', '8.5%'), row('THIN', '40', '20%', '1000')],
      top_losers: [row('DOWN', '22.10', '-14.2%')],
    })
    expect(m.day).toBe('2026-12-11')
    expect(m.gainers.map(g => g.ticker)).toEqual(['NVDA'])
    expect(m.gainers[0]).toMatchObject({ price: 150.25, changePct: 8.5, news: [] })
    expect(m.losers[0]).toMatchObject({ ticker: 'DOWN', changePct: -14.2 })
  })

  it('surfaces rate-limit and key errors', () => {
    expect(() => parseMovers({ Information: 'rate limit reached' })).toThrow(/rate limit/)
  })
})

describe('redact', async () => {
  const { redact } = await import('../worker/markets')
  it('removes the key from provider error text', () => {
    expect(redact('We have detected your API key as ABC123 and', 'ABC123')).toBe('We have detected your API key as [redacted] and')
  })
})
