// The single place to define what the reader aggregates.
// `id` is stored with every item, so keep it stable once in use.
// `type` and `category` are read from here at query time, so they can be
// changed freely without touching stored data.

export const itemTypes = {
  article: 'Articles',
  video: 'Video',
  audio: 'Podcasts',
  post: 'Reddit',
} as const

export type ItemType = keyof typeof itemTypes

export const categories = {
  breaking: 'Top stories',
  tech: 'Tech',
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
  // Set for Reddit sources. With REDDIT_CLIENT_ID/SECRET configured the
  // Worker uses Reddit's OAuth API; otherwise it falls back to `url` (.rss).
  reddit?: { subreddit: string; sort: 'hot' | 'top' | 'new'; t?: 'day' | 'week' }
}

const feed = (id: string, name: string, url: string, homepage: string, category: Category, type: ItemType = 'article'): Source => ({
  id,
  name,
  url,
  homepage,
  type,
  category,
})

const reddit = (subreddit: string, category: Category, sort: 'hot' | 'top' | 'new' = 'top', t: 'day' | 'week' = 'day'): Source => ({
  id: `r-${subreddit.toLowerCase()}`,
  name: `r/${subreddit}`,
  url: `https://www.reddit.com/r/${subreddit}/${sort}/.rss${sort === 'top' ? `?t=${t}` : ''}`,
  homepage: `https://www.reddit.com/r/${subreddit}/`,
  type: 'post',
  category,
  reddit: { subreddit, sort, ...(sort === 'top' ? { t } : {}) },
})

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
    url: 'https://news.ycombinator.com/rss',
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
  feed('economist-finance', 'The Economist: Finance & economics', 'https://www.economist.com/finance-and-economics/rss.xml', 'https://www.economist.com/finance-and-economics', 'finance'),
  feed('business-insider-markets', 'Business Insider Markets', 'https://markets.businessinsider.com/rss/news', 'https://markets.businessinsider.com/', 'finance'),
  feed('coindesk', 'CoinDesk', 'https://www.coindesk.com/arc/outboundfeeds/rss/', 'https://www.coindesk.com/', 'finance'),
  feed('decrypt', 'Decrypt', 'https://decrypt.co/feed', 'https://decrypt.co/', 'finance'),
  feed('planet-money', 'Planet Money', 'https://feeds.npr.org/510289/podcast.xml', 'https://www.npr.org/podcasts/510289/planet-money', 'finance', 'audio'),
  feed('the-indicator', 'The Indicator', 'https://feeds.npr.org/510325/podcast.xml', 'https://www.npr.org/podcasts/510325/the-indicator-from-planet-money', 'finance', 'audio'),
  reddit('wallstreetbets', 'finance'),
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

export const sources: Source[] = [...breaking, ...tech, ...geopolitics, ...usPolitics, ...finance, ...youtubeChannels]

export const sourceById = new Map(sources.map(s => [s.id, s]))

export const isCategory = (v: unknown): v is Category => typeof v === 'string' && Object.hasOwn(categories, v)
export const isItemType = (v: unknown): v is ItemType => typeof v === 'string' && Object.hasOwn(itemTypes, v)
