import { XMLParser } from 'fast-xml-parser'

// Parses RSS 2.0, RSS 1.0 (RDF) and Atom into one minimal shape.

export type ParsedEntry = {
  guid: string | null
  title: string
  link: string
  summary: string | null
  image: string | null
  publishedAt: number | null
  // Longest HTML body the feed carries, untrusted.
  content: string | null
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@',
  textNodeName: '#text',
  removeNSPrefix: false,
  processEntities: true,
  htmlEntities: true,
  parseTagValue: false,
  trimValues: true,
  isArray: name => ['item', 'entry', 'link', 'media:content', 'media:thumbnail', 'enclosure'].includes(name),
})

type Node = Record<string, unknown>

const asArray = <T>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v])

const text = (v: unknown): string | null => {
  if (v == null) return null
  if (typeof v === 'string') return v
  if (typeof v === 'number') return String(v)
  if (Array.isArray(v)) return text(v[0])
  if (typeof v === 'object') return text((v as Node)['#text'])
  return null
}

const entities: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  mdash: '—', ndash: '–', hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
  laquo: '«', raquo: '»', bull: '•', middot: '·', copy: '©', reg: '®', trade: '™',
  euro: '€', pound: '£', cent: '¢', deg: '°', times: '×', eacute: 'é', egrave: 'è',
  aacute: 'á', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü', ouml: 'ö', auml: 'ä', ccedil: 'ç',
}

// Only strip things that are real HTML tags, so titles like "Rust vs <Go>"
// or "Release <v2>" survive.
const HTML_TAG =
  /<\/?(?:a|abbr|article|aside|b|blockquote|br|caption|cite|code|dd|del|details|div|dl|dt|em|figcaption|figure|font|footer|h[1-6]|header|hr|i|iframe|img|ins|kbd|li|mark|nav|ol|p|picture|pre|q|s|section|small|source|span|strong|sub|summary|sup|table|tbody|td|tfoot|th|thead|time|tr|u|ul|video|audio)\b[^>]*>/gi

export const decodeEntities = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      return Number.isFinite(code) ? String.fromCodePoint(code) : m
    }
    return entities[e.toLowerCase()] ?? m
  })

export const cleanText = (s: string | null, max?: number): string | null => {
  if (!s) return null
  const out = decodeEntities(
    s
      .replace(/<!\[CDATA\[|\]\]>/g, '')
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(HTML_TAG, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim()
  if (!out) return null
  return max && out.length > max ? `${out.slice(0, max - 1).trimEnd()}…` : out
}

const longest = (...bodies: (string | null)[]) =>
  bodies.reduce((a, b) => ((b?.length ?? 0) > (a?.length ?? 0) ? b : a), null)

const toTime = (s: string | null) => {
  if (!s) return null
  const t = Date.parse(s)
  return Number.isNaN(t) ? null : t
}

const isHttp = (u: string | null): u is string => !!u && /^https?:\/\//i.test(u)

// Many feeds embed the lead image in the HTML body instead of media tags.
const htmlImages = (html: string | null) =>
  [...(html ?? '').matchAll(/<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi)].map(m => decodeEntities(m[1]))

// Tracking pixels and icons are not worth showing.
const looksLikePhoto = (u: string) => !/(pixel|spacer|tracking|feedburner|\b1x1\b|gravatar|\.gif(\?|$))/i.test(u)

const firstImage = (n: Node, ...html: (string | null)[]): string | null => {
  const group = (n['media:group'] ?? {}) as Node
  const candidates = [
    ...asArray(group['media:thumbnail'] as Node[]),
    ...asArray(group['media:content'] as Node[]).filter(c => String(c['@medium'] ?? c['@type'] ?? 'image').startsWith('image')),
    ...asArray(n['media:content'] as Node[]).filter(c => String(c['@medium'] ?? c['@type'] ?? 'image').startsWith('image')),
    ...asArray(n['media:thumbnail'] as Node[]),
    ...asArray(n.enclosure as Node[]).filter(e => String(e['@type'] ?? '').startsWith('image/')),
  ]
  const url = [...candidates.map(c => text(c['@url'])), ...html.flatMap(htmlImages)].find(
    (u): u is string => isHttp(u) && looksLikePhoto(u),
  )
  return url ?? null
}

const atomLink = (n: Node): string | null => {
  const links = asArray(n.link as Node[])
  const pick =
    links.find(l => !l['@rel'] || l['@rel'] === 'alternate') ?? links[0]
  return pick ? text(pick['@href']) ?? text(pick) : null
}

const rssLink = (n: Node): string | null => {
  const links = asArray(n.link as unknown[])
  for (const l of links) {
    const href = typeof l === 'object' && l ? text((l as Node)['@href']) : null
    const val = href ?? text(l)
    if (isHttp(val)) return val
  }
  return null
}

// News-search feeds wrap article links in a redirect (bing.com/news/apiclick.aspx?url=…).
// Unwrap them so links go straight to the publisher.
export const unwrapLink = (link: string) => {
  const u = URL.parse(link)
  const target = u && /(^|\.)bing\.com$/.test(u.hostname) ? u.searchParams.get('url') : null
  return target && /^https?:\/\//.test(target) ? target : link
}

// YouTube feeds link Shorts as /shorts/<id> and regular videos as /watch?v=<id>.
export const isShort = (link: string) => {
  const u = URL.parse(link)
  return !!u && /(^|\.)youtube\.com$/.test(u.hostname) && u.pathname.startsWith('/shorts/')
}

export const parseFeed = (xml: string): ParsedEntry[] => {
  const doc = parser.parse(xml) as Node
  const rss = doc.rss as Node | undefined
  const rdf = doc['rdf:RDF'] as Node | undefined
  const feed = doc.feed as Node | undefined

  const rssItems = asArray(((rss?.channel as Node | undefined)?.item ?? rdf?.item) as Node[] | undefined)
  if (rssItems.length) {
    return rssItems.flatMap(n => {
      const guid = text(n.guid) ?? text(n['@rdf:about'])
      const enclosure = asArray(n.enclosure as Node[]).map(e => text(e['@url'])).find(isHttp) ?? null
      const raw = rssLink(n) ?? (isHttp(guid) ? guid : null) ?? enclosure
      const link = raw && unwrapLink(raw)
      const title = cleanText(text(n.title), 300)
      if (!link || !title) return []
      return [{
        guid,
        title,
        link,
        summary: cleanText(text(n.description) ?? text(n['itunes:summary']) ?? text(n['content:encoded']), 400),
        image: firstImage(n, text(n.description), text(n['content:encoded'])),
        publishedAt: toTime(text(n.pubDate) ?? text(n['dc:date']) ?? text(n.published)),
        content: longest(text(n['content:encoded']), text(n.description)),
      }]
    })
  }

  return asArray(feed?.entry as Node[] | undefined).flatMap(n => {
    const link = atomLink(n)
    const title = cleanText(text(n.title), 300)
    if (!isHttp(link) || !title) return []
    return [{
      guid: text(n.id),
      title,
      link,
      summary: cleanText(
        text(n.summary) ?? text(n.content) ?? text((n['media:group'] as Node | undefined)?.['media:description']),
        400,
      ),
      image: firstImage(n, text(n.content), text(n.summary)),
      publishedAt: toTime(text(n.published) ?? text(n.updated)),
      content: longest(text(n.content), text(n.summary)),
    }]
  })
}
