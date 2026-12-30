import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { cleanText, parseFeed } from '../worker/parse'

const fixture = (name: string): string => readFileSync(`${import.meta.dirname}/fixtures/${name}`, 'utf8')

describe('parseFeed', () => {
  it('parses RSS 2.0, strips HTML and drops untitled items', () => {
    const items = parseFeed(fixture('rss.xml'))
    expect(items).toHaveLength(2)
    expect(items[0]).toEqual({
      guid: 'abc-123',
      title: 'Leaders meet & agree on trade',
      link: 'https://example.com/a',
      summary: 'First paragraph — with link .',
      image: 'https://img.example.com/a.jpg',
      publishedAt: Date.parse('2026-12-12T15:00:00Z'),
      content: expect.stringContaining('<p>First paragraph'),
    })
    expect(items[1]).toMatchObject({
      guid: null,
      link: 'https://example.com/b',
      publishedAt: null,
      // first real photo in the HTML body, skipping the tracking pixel
      image: 'https://cdn.example.com/photo.jpg?w=600&h=400',
    })
  })

  it('parses YouTube Atom with media:group thumbnail and description', () => {
    const [item] = parseFeed(fixture('youtube.xml'))
    expect(item).toEqual({
      guid: 'yt:video:VIDEO123',
      title: 'A talk about ideas',
      link: 'https://www.youtube.com/watch?v=VIDEO123',
      summary: 'Ideas worth spreading.',
      image: 'https://i4.ytimg.com/vi/VIDEO123/hqdefault.jpg',
      publishedAt: Date.parse('2026-12-11T18:00:00Z'),
      content: null,
    })
  })

  it('parses Atom and prefers the alternate link', () => {
    const [item] = parseFeed(fixture('atom.xml'))
    expect(item).toMatchObject({ title: 'Release <v2>', link: 'https://example.org/post', summary: 'Short summary' })
  })

  it('parses RSS 1.0 (RDF)', () => {
    const [item] = parseFeed(fixture('rdf.xml'))
    expect(item).toMatchObject({ guid: 'https://example.net/1', title: 'RDF item', publishedAt: Date.parse('2026-12-09T08:00:00Z') })
  })

  it('returns nothing for non-feed XML', () => {
    expect(parseFeed('<html><body>nope</body></html>')).toEqual([])
  })
})

describe('cleanText', () => {
  it('truncates with an ellipsis', () => {
    expect(cleanText('a'.repeat(20), 10)).toBe(`${'a'.repeat(9)}…`)
  })
})


describe('unwrapLink', async () => {
  const { unwrapLink } = await import('../worker/parse')
  it('unwraps Bing news redirects and leaves other links alone', () => {
    expect(unwrapLink('http://www.bing.com/news/apiclick.aspx?ref=FexRss&aid=&tid=x&url=https%3a%2f%2fwww.reuters.com%2fworld%2fa%2f&c=1')).toBe('https://www.reuters.com/world/a/')
    expect(unwrapLink('https://example.com/?url=https://evil.example')).toBe('https://example.com/?url=https://evil.example')
  })
})
