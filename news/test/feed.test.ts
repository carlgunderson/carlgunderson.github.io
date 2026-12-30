import { describe, expect, it } from 'vitest'
import { decodeCursor, encodeCursor } from '../worker/db'
import { renderRss } from '../worker/feed'
import { itemId, tidy } from '../worker/ingest'
import { parseFeed } from '../worker/parse'

describe('renderRss', () => {
  it('escapes content and round-trips through the parser', () => {
    const xml = renderRss(
      [{
        id: 'abc',
        sourceId: 'hacker-news',
        type: 'article',
        category: 'tech',
        title: 'Rust & <Go>',
        link: 'https://example.com/?a=1&b=2',
        summary: 'Quote "this"',
        image: null,
        paywalled: false,
        readable: false,
        words: null,
        publishedAt: Date.parse('2026-12-12T12:00:00Z'),
      }],
      'https://feed.carlgunderson.com',
      null,
    )
    expect(xml).toContain('<title>Rust &amp; &lt;Go&gt;</title>')
    expect(xml).toContain('<category>Tech</category>')
    const [item] = parseFeed(xml)
    expect(item).toMatchObject({ title: 'Rust & <Go>', link: 'https://example.com/?a=1&b=2', summary: 'Quote "this"' })
  })
})

describe('cursor', () => {
  it('round-trips and rejects junk', () => {
    expect(decodeCursor(encodeCursor({ publishedAt: 123, id: 'ab12' }))).toEqual({ publishedAt: 123, id: 'ab12' })
    expect(decodeCursor('1; DROP TABLE items')).toBeNull()
  })
})

describe('itemId', () => {
  it('is stable, scoped per source and falls back to link', async () => {
    const a = await itemId('s1', { guid: 'g', link: 'https://x' })
    expect(a).toMatch(/^[0-9a-f]{24}$/)
    expect(await itemId('s1', { guid: 'g', link: 'https://other' })).toBe(a)
    expect(await itemId('s2', { guid: 'g', link: 'https://x' })).not.toBe(a)
    expect(await itemId('s1', { guid: null, link: 'https://x' })).not.toBe(a)
  })
})

describe('tidy', () => {
  const e = { guid: null, link: 'https://x', image: null, publishedAt: null, content: null }
  it('strips the title suffix and drops summaries that repeat the headline', () => {
    expect(tidy({ titleSuffix: ' - Reuters' }, { ...e, title: 'Markets fall - Reuters', summary: 'Markets fall Reuters' }))
      .toMatchObject({ title: 'Markets fall', summary: null })
  })
  it('leaves other items alone', () => {
    expect(tidy({}, { ...e, title: 'A - B', summary: 'Different' })).toMatchObject({ title: 'A - B', summary: 'Different' })
  })
})
