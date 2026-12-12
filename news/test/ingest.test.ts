import { describe, expect, it } from 'vitest'
import { recentEntries } from '../worker/ingest'
import type { ParsedEntry } from '../worker/parse'

const DAY = 86_400_000
const now = 100 * DAY
const entry = (i: number, publishedAt: number | null): ParsedEntry =>
  ({ guid: `g${i}`, title: `t${i}`, link: `https://x/${i}`, summary: null, image: null, publishedAt })

describe('recentEntries', () => {
  it('drops entries past retention and caps at the 50 newest', () => {
    const archive = Array.from({ length: 900 }, (_, i) => entry(i, now - i * 3_600_000))
    const kept = recentEntries(archive, now, 7 * DAY)
    expect(kept).toHaveLength(50)
    expect(kept[0].guid).toBe('g0')
    expect(kept.every(e => e.publishedAt >= now - 7 * DAY)).toBe(true)
  })

  it('treats undated entries as fetched now and clamps future dates', () => {
    const [a, b] = recentEntries([entry(1, null), entry(2, now + DAY)], now, 7 * DAY)
    expect(b.publishedAt).toBe(now)
    expect(a.publishedAt).toBe(now + 10 * 60_000)
  })
})
