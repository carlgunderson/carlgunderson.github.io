// Shared vocabulary for every reader instance: item types, categories,
// topics and the helpers instance source lists are written with.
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
  finance: 'Finance',
  channels: 'YouTube',
  ideas: 'Ideas',
  // PaigeNews
  spirit: 'Spiritual',
  plants: 'Plant medicine',
  body: 'Biohacking & health',
  crypto: 'Crypto',
  fiber: 'Macramé & fiber',
} as const

export type Category = keyof typeof categories

// Categories that were merged away. Old links, bookmarks and cached app
// versions still send them.
export const mergedCategories: Record<string, Category> = { world: 'breaking', dev: 'tech', ai: 'tech' }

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
  // Not RSS: fetched through an API adapter in worker/apiSources.ts.
  api?: 'finnhub-news'
  // Fetch at most this often. Default: DEFAULT_EVERY_MINUTES.
  everyMinutes?: number
  // Sub-filter within the YouTube tab.
  topic?: Topic
}

export const DEFAULT_EVERY_MINUTES = 15

export const topics = {
  politics: 'Politics',
  comedy: 'Comedy',
  tech: 'Tech',
  business: 'Business',
  science: 'Science & ideas',
  mind: 'Mind & wellness',
  music: 'Music',
  sports: 'Sports & travel',
  other: 'Other',
} as const

export type Topic = keyof typeof topics

export const feed = (
  id: string,
  name: string,
  url: string,
  homepage: string,
  category: Category,
  type: ItemType = 'article',
  opts: { paywalled?: boolean } = {},
): Source => ({ id, name, url, homepage, type, category, ...opts })

export const paywalled = (id: string, name: string, url: string, homepage: string, category: Category) =>
  feed(id, name, url, homepage, category, 'article', { paywalled: true })


// YouTube posts a few times a week per channel; hourly is plenty.
export const youtube = (id: string, name: string, channelId: string, topic: Topic, category: Category = 'channels'): Source => ({
  id,
  name,
  url: `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`,
  homepage: `https://www.youtube.com/channel/${channelId}`,
  type: 'video',
  category,
  topic,
  everyMinutes: 60,
})

// Weekly or slower sources: hourly checks are plenty.
export const weekly = (source: Source): Source => ({ ...source, everyMinutes: 60 })

export const podcast = (id: string, name: string, url: string, homepage: string, category: Category) =>
  feed(id, name, url, homepage, category, 'audio')
