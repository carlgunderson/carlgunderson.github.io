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
    })
    expect(items[1]).toMatchObject({ guid: null, link: 'https://example.com/b', publishedAt: null })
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

describe('reddit', () => {
  it('maps a listing and skips stickied posts', async () => {
    const { mapListing } = await import('../worker/reddit')
    const items = mapListing({
      data: {
        children: [
          { data: { id: 'x', title: 'Pinned', permalink: '/r/wsb/x', created_utc: 1, stickied: true } },
          {
            data: {
              id: 'abc', title: 'GME &amp; me', permalink: '/r/wallstreetbets/comments/abc/gme/', created_utc: 1797087600,
              score: 420, num_comments: 69, selftext: 'Diamond hands',
              preview: { images: [{ source: { url: 'https://preview.redd.it/a.jpg?w=1&amp;s=2' } }] },
            },
          },
        ],
      },
    })
    expect(items).toEqual([{
      guid: 't3_abc',
      title: 'GME & me',
      link: 'https://www.reddit.com/r/wallstreetbets/comments/abc/gme/',
      summary: '420 upvotes · 69 comments · Diamond hands',
      image: 'https://preview.redd.it/a.jpg?w=1&s=2',
      publishedAt: 1797087600000,
    }])
  })
})
