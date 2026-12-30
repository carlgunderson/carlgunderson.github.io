import { afterEach, describe, expect, it, vi } from 'vitest'
import { sourceById } from '../shared/sources'
import { assignIds, fetchSource, itemId, recentEntries } from '../worker/ingest'
import type { ParsedEntry } from '../worker/parse'

const DAY = 86_400_000
const now = 100 * DAY
const entry = (i: number, publishedAt: number | null): ParsedEntry =>
  ({ guid: `g${i}`, title: `t${i}`, link: `https://x/${i}`, summary: null, image: null, publishedAt, content: null })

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

describe('assignIds', () => {
  const bbc = (rev: number): ParsedEntry => ({ ...entry(1, now), guid: `https://bbc/a#${rev}`, link: 'https://bbc/a' })

  it('reuses the stored item when only the guid changed', async () => {
    const stored = [{ id: await itemId('bbc', bbc(0)), link: 'https://bbc/a' }]
    expect(await assignIds('bbc', [bbc(1)], [bbc(1)], stored)).toEqual([stored[0].id])
  })

  it('keeps entries that share a link apart', async () => {
    const eps = [1, 2].map(i => ({ ...entry(i, now), link: 'https://show/' }))
    const stored = [{ id: 'old', link: 'https://show/' }]
    // Only one episode is recent, but the feed shows the link is shared.
    expect(await assignIds('pod', [eps[0]], eps, stored)).toEqual([await itemId('pod', eps[0])])
  })
})

describe('fetchSource', () => {
  afterEach(() => vi.unstubAllGlobals())
  const link = (id: string, href: string) => `<entry><id>${id}</id><title>${id}</title><link rel="alternate" href="${href}"/></entry>`
  const xml = `<feed>${link('a', 'https://www.youtube.com/shorts/a')}${link('b', 'https://www.youtube.com/watch?v=b')}</feed>`

  it('skips Shorts, and treats an identical body as not modified', async () => {
    vi.stubGlobal('fetch', async () => new Response(xml))
    const source = sourceById.get('yt-ted')!
    const first = await fetchSource(source, null, {} as Env)
    expect(first.entries?.map(e => e.guid)).toEqual(['b'])
    expect((await fetchSource(source, first.validators, {} as Env)).entries).toBeNull()
  })
})
