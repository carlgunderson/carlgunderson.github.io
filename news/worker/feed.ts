import { categories, sourceById } from '../shared/sources'
import { instance } from '../shared/instance'
import type { Item } from '../shared/types'

const esc = (s: string) =>
  s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!)

export const renderRss = (items: Item[], siteUrl: string, updatedAt: number | null) => {
  const entries = items
    .map(i => {
      const source = sourceById.get(i.sourceId)
      return `    <item>
      <title>${esc(i.title)}</title>
      <link>${esc(i.link)}</link>
      <guid isPermaLink="false">${esc(i.id)}</guid>
      <pubDate>${new Date(i.publishedAt).toUTCString()}</pubDate>
      <category>${esc(categories[i.category])}</category>${
        source ? `\n      <source url="${esc(source.url)}">${esc(source.name)}</source>` : ''
      }${i.summary ? `\n      <description>${esc(i.summary)}</description>` : ''}
    </item>`
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(instance.name)}</title>
    <link>${esc(siteUrl)}</link>
    <atom:link href="${esc(`${siteUrl}/feed.xml`)}" rel="self" type="application/rss+xml"/>
    <description>${esc(instance.description)}</description>
    <language>en</language>
    <lastBuildDate>${new Date(updatedAt ?? Date.now()).toUTCString()}</lastBuildDate>
    <ttl>15</ttl>
${entries}
  </channel>
</rss>
`
}
