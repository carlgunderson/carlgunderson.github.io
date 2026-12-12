// The single place to define what the reader aggregates.
// `id` is stored with every item, so keep it stable once in use.
// `type` and `category` are read from here at query time, so they can be
// changed freely without touching stored data.

export const itemTypes = {
  article: 'Articles',
  video: 'Video',
  audio: 'Podcasts',
} as const

export type ItemType = keyof typeof itemTypes

export const categories = {
  breaking: 'Top stories',
  tech: 'Tech',
  dev: 'Dev',
  ai: 'AI',
  geopolitics: 'Geopolitics',
  'us-politics': 'US politics',
  finance: 'Finance',
  channels: 'Channels',
} as const

export type Category = keyof typeof categories

export type Source = {
  id: string
  name: string
  url: string
  homepage: string
  type: ItemType
  category: Category
  // Headlines and summaries are free; the full article needs a subscription.
  paywalled?: boolean
  // Removed from the end of every title, e.g. ' - Reuters' on Google News feeds.
  titleSuffix?: string
  // Fetch at most this often. Default: every cron run (15 minutes).
  everyMinutes?: number
}

const feed = (
  id: string,
  name: string,
  url: string,
  homepage: string,
  category: Category,
  type: ItemType = 'article',
  opts: { paywalled?: boolean } = {},
): Source => ({ id, name, url, homepage, type, category, ...opts })

const paywalled = (id: string, name: string, url: string, homepage: string, category: Category) =>
  feed(id, name, url, homepage, category, 'article', { paywalled: true })


const youtube = (id: string, name: string, channelId: string, category: Category = 'channels'): Source => ({
  id,
  name,
  url: `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`,
  homepage: `https://www.youtube.com/channel/${channelId}`,
  type: 'video',
  category,
})

// ---------------------------------------------------------------------------
// YouTube channels you follow. TODO(Carl): add yours.
// Channel ID = the "UC..." string. Find it on the channel page via
// Share > Copy channel ID, or in the page source as "channelId".
// ---------------------------------------------------------------------------
const youtubeChannels: Source[] = [
  youtube('yt-ted', 'TED', 'UCAuUUnT6oDeKwE6v1NGQxug', 'tech'),
  // youtube('yt-example', 'Channel name', 'UCxxxxxxxxxxxxxxxxxxxxxx'),
  // Finance channels go here too, with category 'finance':
  // youtube('yt-example-fin', 'Channel name', 'UCxxxxxxxxxxxxxxxxxxxxxx', 'finance'),
]

const tech: Source[] = [
  {
    id: 'hacker-news',
    name: 'Hacker News',
    // hnrss.org mirrors the front page with points/comments and tolerates
    // polling; news.ycombinator.com/rss answered HTTP 419 to Workers.
    url: 'https://hnrss.org/frontpage',
    homepage: 'https://news.ycombinator.com/',
    type: 'article',
    category: 'tech',
  },
  {
    id: 'ars-technica',
    name: 'Ars Technica',
    url: 'https://feeds.arstechnica.com/arstechnica/index',
    homepage: 'https://arstechnica.com/',
    type: 'article',
    category: 'tech',
  },
  {
    id: 'wired',
    name: 'Wired',
    url: 'https://www.wired.com/feed/rss',
    homepage: 'https://www.wired.com/',
    type: 'article',
    category: 'tech',
    paywalled: true,
  },
  {
    id: 'techcrunch',
    name: 'TechCrunch',
    url: 'https://techcrunch.com/feed/',
    homepage: 'https://techcrunch.com/',
    type: 'article',
    category: 'tech',
  },
  {
    id: 'the-verge',
    name: 'The Verge',
    url: 'https://www.theverge.com/rss/index.xml',
    homepage: 'https://www.theverge.com/',
    type: 'article',
    category: 'tech',
  },
]

// Independent outlets: Claude's picks, adjust freely.
const geopolitics: Source[] = [
  {
    id: 'responsible-statecraft',
    name: 'Responsible Statecraft',
    url: 'https://responsiblestatecraft.org/feed/',
    homepage: 'https://responsiblestatecraft.org/',
    type: 'article',
    category: 'geopolitics',
  },
  {
    id: 'war-on-the-rocks',
    name: 'War on the Rocks',
    url: 'https://warontherocks.com/feed/',
    homepage: 'https://warontherocks.com/',
    type: 'article',
    category: 'geopolitics',
  },
  {
    id: 'the-diplomat',
    name: 'The Diplomat',
    url: 'https://thediplomat.com/feed/',
    homepage: 'https://thediplomat.com/',
    type: 'article',
    category: 'geopolitics',
  },
]

// Independent outlets: Claude's picks, adjust freely.
const usPolitics: Source[] = [
  {
    id: 'propublica',
    name: 'ProPublica',
    url: 'https://www.propublica.org/feeds/propublica/main',
    homepage: 'https://www.propublica.org/',
    type: 'article',
    category: 'us-politics',
  },
  {
    id: 'the-intercept',
    name: 'The Intercept',
    url: 'https://theintercept.com/feed/?rss',
    homepage: 'https://theintercept.com/',
    type: 'article',
    category: 'us-politics',
  },
  {
    id: 'the-dispatch',
    name: 'The Dispatch',
    url: 'https://thedispatch.com/feed/',
    homepage: 'https://thedispatch.com/',
    type: 'article',
    category: 'us-politics',
  },
]

// Mix of Carl's examples and Claude's picks, adjust freely.
const finance: Source[] = [
  paywalled('economist-finance', 'The Economist: Finance & economics', 'https://www.economist.com/finance-and-economics/rss.xml', 'https://www.economist.com/finance-and-economics', 'finance'),
  paywalled('business-insider', 'Business Insider', 'https://feeds.businessinsider.com/custom/all', 'https://www.businessinsider.com/', 'finance'),
  { ...feed('coindesk', 'CoinDesk', 'https://www.coindesk.com/arc/outboundfeeds/rss/', 'https://www.coindesk.com/', 'finance'), everyMinutes: 60 }, // 429s at 15 min
  // fool.com's public "foolwatch" feed; the apikey value is a fixed public string.
  feed('motley-fool', 'The Motley Fool', 'https://www.fool.com/a/feeds/foolwatch?format=rss2&id=foolwatch&apikey=foolwatch-feed', 'https://www.fool.com/', 'finance'),
  feed('decrypt', 'Decrypt', 'https://decrypt.co/feed', 'https://decrypt.co/', 'finance'),
  feed('planet-money', 'Planet Money', 'https://feeds.npr.org/510289/podcast.xml', 'https://www.npr.org/podcasts/510289/planet-money', 'finance', 'audio'),
  feed('the-indicator', 'The Indicator', 'https://feeds.npr.org/510325/podcast.xml', 'https://www.npr.org/podcasts/510325/the-indicator-from-planet-money', 'finance', 'audio'),
  // Reddit (e.g. r/wallstreetbets) is not possible: Reddit ended RSS on
  // 2026-11-13 and closed new API access on 2026-10-31.
]

// Stretch goal: fast-moving top stories. Anything here also feeds the
// "Just in" strip, which shows items from the last hour.
const breaking: Source[] = [
  {
    id: 'bbc-world',
    name: 'BBC World',
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    homepage: 'https://www.bbc.com/news/world',
    type: 'article',
    category: 'breaking',
  },
  {
    id: 'npr',
    name: 'NPR News',
    url: 'https://feeds.npr.org/1001/rss.xml',
    homepage: 'https://www.npr.org/sections/news/',
    type: 'article',
    category: 'breaking',
  },
]

// Web development, JavaScript/TypeScript ecosystem. Primary sources
// (project blogs) plus the curated weeklies that summarize the rest.
const dev: Source[] = [
  feed('javascript-weekly', 'JavaScript Weekly', 'https://cprss.s3.amazonaws.com/javascriptweekly.com.xml', 'https://javascriptweekly.com/', 'dev'),
  feed('node-weekly', 'Node Weekly', 'https://cprss.s3.amazonaws.com/nodeweekly.com.xml', 'https://nodeweekly.com/', 'dev'),
  feed('frontend-focus', 'Frontend Focus', 'https://cprss.s3.amazonaws.com/frontendfoc.us.xml', 'https://frontendfoc.us/', 'dev'),
  feed('typescript-blog', 'TypeScript blog', 'https://devblogs.microsoft.com/typescript/feed/', 'https://devblogs.microsoft.com/typescript/', 'dev'),
  feed('react-blog', 'React blog', 'https://react.dev/rss.xml', 'https://react.dev/blog', 'dev'),
  feed('vite-blog', 'Vite blog', 'https://vite.dev/blog.rss', 'https://vite.dev/blog', 'dev'),
  feed('deno-blog', 'Deno blog', 'https://deno.com/feed', 'https://deno.com/blog', 'dev'),
  feed('bun-blog', 'Bun blog', 'https://bun.sh/rss.xml', 'https://bun.sh/blog', 'dev'),
  feed('chrome-developers', 'Chrome for Developers', 'https://developer.chrome.com/static/blog/feed.xml', 'https://developer.chrome.com/blog', 'dev'),
  feed('web-dev', 'web.dev', 'https://web.dev/static/blog/feed.xml', 'https://web.dev/blog', 'dev'),
  feed('smashing', 'Smashing Magazine', 'https://www.smashingmagazine.com/feed/', 'https://www.smashingmagazine.com/', 'dev'),
  feed('lobsters-js', 'Lobsters: javascript', 'https://lobste.rs/t/javascript.rss', 'https://lobste.rs/t/javascript', 'dev'),
]

// Open-source LLMs and the practitioners who track them.
const ai: Source[] = [
  feed('hugging-face', 'Hugging Face blog', 'https://huggingface.co/blog/feed.xml', 'https://huggingface.co/blog', 'ai'),
  feed('simon-willison', 'Simon Willison', 'https://simonwillison.net/atom/everything/', 'https://simonwillison.net/', 'ai'),
  feed('latent-space', 'Latent Space', 'https://www.latent.space/feed', 'https://www.latent.space/', 'ai'),
  feed('interconnects', 'Interconnects', 'https://www.interconnects.ai/feed', 'https://www.interconnects.ai/', 'ai'),
  feed('ahead-of-ai', 'Ahead of AI (Sebastian Raschka)', 'https://magazine.sebastianraschka.com/feed', 'https://magazine.sebastianraschka.com/', 'ai'),
  feed('lobsters-ai', 'Lobsters: ai', 'https://lobste.rs/t/ai.rss', 'https://lobste.rs/t/ai', 'ai'),
]

// Paywalled outlets: their public feeds carry headlines and summaries.
// WSJ moved feeds to feeds.content.dowjones.io (feeds.a.dj.com is stale since 2025-01).
const premium: Source[] = [
  paywalled('nyt', 'The New York Times', 'https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml', 'https://www.nytimes.com/', 'breaking'),
  paywalled('wsj-world', 'WSJ World', 'https://feeds.content.dowjones.io/public/rss/RSSWorldNews', 'https://www.wsj.com/world', 'breaking'),
  paywalled('washington-post', 'The Washington Post: Politics', 'https://feeds.washingtonpost.com/rss/politics', 'https://www.washingtonpost.com/politics/', 'us-politics'),
  paywalled('the-atlantic', 'The Atlantic', 'https://www.theatlantic.com/feed/all/', 'https://www.theatlantic.com/', 'us-politics'),
  paywalled('new-yorker', 'The New Yorker', 'https://www.newyorker.com/feed/news', 'https://www.newyorker.com/news', 'us-politics'),
  paywalled('foreign-affairs', 'Foreign Affairs', 'https://www.foreignaffairs.com/rss.xml', 'https://www.foreignaffairs.com/', 'geopolitics'),
  paywalled('wsj-markets', 'WSJ Markets', 'https://feeds.content.dowjones.io/public/rss/RSSMarketsMain', 'https://www.wsj.com/finance', 'finance'),
  paywalled('bloomberg-markets', 'Bloomberg Markets', 'https://www.bloomberg.com/feeds/markets/news.rss', 'https://www.bloomberg.com/markets', 'finance'),
  paywalled('ft', 'Financial Times', 'https://www.ft.com/rss/home', 'https://www.ft.com/', 'finance'),
]

// Reuters has had no public RSS since 2020. Bing News search RSS limited to
// reuters.com carries its headlines (Google News answers 503 to Workers).
const bingNews = (query: string) =>
  `https://www.bing.com/news/search?q=${encodeURIComponent(query)}&format=rss&setlang=en-US&cc=US`

const reuters: Source[] = [
  {
    ...feed('reuters-world', 'Reuters World', bingNews('site:reuters.com/world'), 'https://www.reuters.com/world/', 'breaking'),
    titleSuffix: ' - Reuters',
  },
  {
    ...feed('reuters-business', 'Reuters Business', bingNews('site:reuters.com/business'), 'https://www.reuters.com/business/', 'finance'),
    titleSuffix: ' - Reuters',
  },
]

export const sources: Source[] = [...reuters, ...breaking, ...tech, ...dev, ...ai, ...geopolitics, ...usPolitics, ...finance, ...premium, ...youtubeChannels]

export const sourceById = new Map(sources.map(s => [s.id, s]))

export const isCategory = (v: unknown): v is Category => typeof v === 'string' && Object.hasOwn(categories, v)
export const isItemType = (v: unknown): v is ItemType => typeof v === 'string' && Object.hasOwn(itemTypes, v)
