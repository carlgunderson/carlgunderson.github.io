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
  finance: 'Finance',
  channels: 'YouTube',
  ideas: 'Ideas',
} as const

export type Category = keyof typeof categories

// Categories that were merged away. Old links, bookmarks and cached app
// versions still send them.
const mergedCategories: Record<string, Category> = { world: 'breaking', dev: 'tech', ai: 'tech' }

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


// YouTube posts a few times a week per channel; hourly is plenty.
const youtube = (id: string, name: string, channelId: string, topic: Topic, category: Category = 'channels'): Source => ({
  id,
  name,
  url: `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`,
  homepage: `https://www.youtube.com/channel/${channelId}`,
  type: 'video',
  category,
  topic,
  everyMinutes: 60,
})

// ---------------------------------------------------------------------------
// YouTube channels Carl follows (Google Takeout subscriptions.csv, 2026-12-12).
// Channel ID = the "UC..." string: Share > Copy channel ID on the channel page.
// Move a channel between topics by changing its fourth argument.
// ---------------------------------------------------------------------------
const youtubeChannels: Source[] = [
  youtube('yt-ted', 'TED', 'UCAuUUnT6oDeKwE6v1NGQxug', 'science', 'tech'),
  // politics
  youtube('yt-the-majority-report-w-sam-seder', 'The Majority Report w/ Sam Seder', 'UC-3jIAlnQmbbVMV6gR7K8aQ', 'politics'),
  youtube('yt-status-coup-news', 'Status Coup News', 'UC0pCsHlEEmCfxllZSlRB2Og', 'politics'),
  youtube('yt-predictive-history', 'Predictive History', 'UC11aHtNnc5bEPLI4jf6mnYg', 'politics'),
  youtube('yt-adam-mockler', 'Adam Mockler', 'UC8DA4o0SyaGfyVaBLbF5EXg', 'politics'),
  youtube('yt-meidastouch', 'MeidasTouch', 'UC9r9HYFxEQOBXSopFS61ZWg', 'politics'),
  youtube('yt-breaking-points', 'Breaking Points', 'UCDRIjKy6eZOvKtOELtTdeUA', 'politics'),
  youtube('yt-senator-bernie-sanders', 'Senator Bernie Sanders', 'UCD_DaKNac0Ta-2PeHuoQ1uA', 'politics'),
  youtube('yt-fern', 'fern', 'UCODHrzPMGbNv67e84WDZhQQ', 'politics'),
  youtube('yt-brian-tyler-cohen', 'Brian Tyler Cohen', 'UCQANb2YPwAtK-IQJrLaaUFw', 'politics'),
  youtube('yt-the-weekly-show-with-jon-stewart', 'The Weekly Show with Jon Stewart', 'UCQlJ7XpBtiMLKNSd4RAJmRQ', 'politics'),
  youtube('yt-i-ve-had-it', "I've Had It", 'UCZ5cvDR2HhVUcdVoTvvQKLw', 'politics'),
  youtube('yt-vice-news', 'VICE News', 'UCZaT_X_mc0BI-djXOlfhqWQ', 'politics'),
  youtube('yt-more-perfect-union', 'More Perfect Union', 'UCehBVAPy-bxmnbNARF-_tvA', 'politics'),
  youtube('yt-secular-talk', 'Secular Talk', 'UCldfgbzNILYZA4dmDt4Cd6A', 'politics'),
  youtube('yt-vice', 'VICE', 'UCn8zNIfYAQNdrFRrr8oibKw', 'politics'),
  youtube('yt-heather-cox-richardson', 'Heather Cox Richardson', 'UCnbKOlm6H9njgmN-Yil90Rg', 'politics'),
  youtube('yt-hasanabi', 'HasanAbi', 'UCtoaZpBnrd0lhycxYJ4MNOQ', 'politics'),
  youtube('yt-democracy-now', 'Democracy Now!', 'UCzuqE7-t13O4NIDYJfakrhw', 'politics'),
  // comedy
  youtube('yt-lastweektonight', 'LastWeekTonight', 'UC3XTzVzaHQEd30rQbuvCtTQ', 'comedy'),
  youtube('yt-the-daily-show', 'The Daily Show', 'UCwWhs_6x42TyRM4Wstoq8HA', 'comedy'),
  youtube('yt-saturday-night-live', 'Saturday Night Live', 'UCqFzWxSCi39LnW1JKFR3efg', 'comedy'),
  // tech
  youtube('yt-langchain', 'LangChain', 'UCC-lyoTfSrcJzA1ab3APAgw', 'tech'),
  youtube('yt-orcdev', 'OrcDev', 'UCClMPKqtJ1LbRBCDP948g5Q', 'tech'),
  youtube('yt-apple', 'Apple', 'UCE_M8A5yxnLfW0KghEeajjw', 'tech'),
  youtube('yt-kevin-powell', 'Kevin Powell', 'UCJZv4d5rbIKd4QHMPkcABCw', 'tech'),
  youtube('yt-analytics-mania-google-analytics-and-tag', 'Analytics Mania - Google Analytics & Tag Manager', 'UCOEX0WT2MJZX3ev954syP3A', 'tech'),
  youtube('yt-the-browser-company', 'The Browser Company', 'UCT5qXmLacW_a4DE-3EgeOiQ', 'tech'),
  youtube('yt-the-primetime', 'The PrimeTime', 'UCUyeluBRhGPCW4rPe_UvBZQ', 'tech'),
  youtube('yt-openai', 'OpenAI', 'UCXZCJLdBC09xxGZ6gcdrc6A', 'tech'),
  youtube('yt-google-for-developers', 'Google for Developers', 'UC_x5XG1OV2P6uZZ5FSM9Ttw', 'tech'),
  youtube('yt-theo-t3-gg', 'Theo - t3.gg', 'UCbRP3c757lWg9M-U7TyEkXA', 'tech'),
  youtube('yt-chrome-for-developers', 'Chrome for Developers', 'UCnUYZLuoy1rq1aVMwx4aTzw', 'tech'),
  youtube('yt-fireship', 'Fireship', 'UCsBjURrPoezykLs9EqgamOA', 'tech'),
  youtube('yt-syntax', 'Syntax', 'UCyU5wkjgQYGRB0hIHMwm2Sg', 'tech'),
  youtube('yt-jsconf', 'JSConf', 'UCzoVCacndDCfGDf41P-z0iA', 'tech'),
  // business
  youtube('yt-the-prof-g-pod-scott-galloway', 'The Prof G Pod – Scott Galloway', 'UC1E1SVcVyU3ntWMSQEp38Yw', 'business'),
  youtube('yt-garys-economics', 'Garys Economics', 'UC5Ghe5TBQGYIOANuiNW4hDQ', 'business'),
  youtube('yt-pivot-with-kara-swisher-and-scott-gallow', 'Pivot with Kara Swisher and Scott Galloway', 'UCBHGZpDF2fsqPIPi0pNyuTg', 'business'),
  youtube('yt-the-diary-of-a-ceo', 'The Diary Of A CEO', 'UCGq-a57w-aPwyi3pW7XLiHw', 'business'),
  youtube('yt-bloomberg-television', 'Bloomberg Television', 'UCIALMKvObZNtJ6AmdCLP7Lg', 'business'),
  youtube('yt-the-wall-street-journal', 'The Wall Street Journal', 'UCK7tptUDHh-RYDsdxO1-5QQ', 'business'),
  youtube('yt-bloomberg-originals', 'Bloomberg Originals', 'UCUMZ7gohGI9HcU9VNsr2FJQ', 'business'),
  youtube('yt-keith-edwards', 'Keith Edwards', 'UCagO3YGMBqDjrWBhw7wKuGA', 'business'),
  youtube('yt-y-combinator', 'Y Combinator', 'UCcefcZRL2oaA_uBNeo5UOWg', 'business'),
  youtube('yt-neil-patel', 'Neil Patel', 'UCl-Zrl0QhF66lu1aGXaTbfw', 'business'),
  // science
  youtube('yt-lex-fridman', 'Lex Fridman', 'UCSHZKyawb77ixDdsGog4iWA', 'science'),
  youtube('yt-andrew-huberman', 'Andrew Huberman', 'UC2D2CMWXMOVWx7giW1n3LIg', 'science'),
  youtube('yt-yuval-noah-harari', 'Yuval Noah Harari', 'UC2m77KGMIKZCD0Kw35-4shQ', 'science'),
  youtube('yt-planet-wild', 'Planet Wild', 'UC6QFT2c2MJxID-vxHDeX9XQ', 'science'),
  youtube('yt-national-geographic', 'National Geographic', 'UCpVm7bg6pXKo1Pr6k5kxG9A', 'science'),
  youtube('yt-startalk', 'StarTalk', 'UCqoAEDirJPjEUFcF2FklnBA', 'science'),
  youtube('yt-bob-ross', 'Bob Ross', 'UCxcnsr1R5Ge_fbTu5ajt8DQ', 'other'),
  // mind
  youtube('yt-after-skool', 'After Skool', 'UC1KmNKYC1l0stjctkGswl6g', 'mind'),
  youtube('yt-jay-shetty-podcast', 'Jay Shetty Podcast', 'UCbk_QsfaFZG6PdQeCvaYXJQ', 'mind'),
  youtube('yt-sadhguru', 'Sadhguru', 'UCcYzLCs3zrQIBVHYA1sK2sw', 'mind'),
  // music
  youtube('yt-sam-aaron', 'Sam Aaron', 'UCQB04t2hxSBVTjxpbIHdI-w', 'music'),
  youtube('yt-colors', 'COLORS', 'UC2Qw1dzXDBAZPwS7zm37g8g', 'music'),
  youtube('yt-kendrick-lamar', 'Kendrick Lamar', 'UC3lBXcrKFnFAFkfVk5WuKcQ', 'music'),
  youtube('yt-npr-music', 'NPR Music', 'UC4eYXhJI4-7wSWc8UNRwD4A', 'music'),
  youtube('yt-lil-dicky', 'Lil Dicky', 'UC8rVJyj4zE0S9-sccMLifIA', 'music'),
  youtube('yt-mayanwarrior', 'MayanWarrior', 'UCApQT8Gkxq7RgXaKVj5eveg', 'music'),
  youtube('yt-do-lab', 'Do LaB', 'UCBHxbQ34Z_aa1m6DtDEfTAQ', 'music'),
  youtube('yt-justinguitar', 'JustinGuitar', 'UCBNkm8o5LiEVLxO8w0p2sfQ', 'music'),
  youtube('yt-coachella', 'Coachella', 'UCHF66aWLOxBW4l6VkSrS3cQ', 'music'),
  youtube('yt-anyma', 'Anyma', 'UCHXy48aYSYeRaBuMOedwxAQ', 'music'),
  youtube('yt-the-black-keys', 'The Black Keys', 'UCJL3h2-wEOB6EigQOBZ3ryg', 'music'),
  youtube('yt-diplo', 'Diplo', 'UCKp7UVaoVuiW1qtyPLPVFMQ', 'music'),
  youtube('yt-cercle', 'Cercle', 'UCPKT_csvP72boVX0XrMtagQ', 'music'),
  youtube('yt-da-moda-jaka', 'Da Moda Jaka', 'UCRB041sRYqOiMieBjr1sEoA', 'music'),
  youtube('yt-joyner-lucas', 'Joyner Lucas', 'UCUebubwSuTHfHjWJI4gCS9A', 'music'),
  youtube('yt-odesza', 'ODESZA', 'UCW935N0msb0eDy4zQmxTwQg', 'music'),
  youtube('yt-tycho', 'Tycho', 'UCWzGCSf-1fluXYvVOuh-aVA', 'music'),
  youtube('yt-flume', 'Flume', 'UCXAhoI7XO2kafTMjocm0jCg', 'music'),
  youtube('yt-malte-marten', 'Malte Marten', 'UCXs4k986CY3jHkJ8XfOataQ', 'music'),
  youtube('yt-keinemusik', 'keinemusik', 'UCYzx8QoAiRb69fEgyBInAug', 'music'),
  youtube('yt-skrillex', 'Skrillex', 'UC_TVqp_SyG6j5hG-xVRy95A', 'music'),
  youtube('yt-iniko', 'Iniko', 'UCdSPZH0aSr9VDItsFHJZAlA', 'music'),
  youtube('yt-chris-luno', 'Chris Luno', 'UCjNpCOBtNDyk7kcs-wrX_dg', 'music'),
  youtube('yt-griz', 'GRiZ', 'UCkEsnx-qZuVMwRJrH-GXmVg', 'music'),
  youtube('yt-alina-baraz', 'Alina Baraz', 'UCoRvM0gtxkoQw489UoHEiNQ', 'music'),
  youtube('yt-this-never-happened', 'This Never Happened', 'UCozj7uHtfr48i6yX6vkJzsA', 'music'),
  youtube('yt-tomorrowland', 'Tomorrowland', 'UCsN8M73DMWa8SPp5o_0IAQQ', 'music'),
  youtube('yt-zhu', 'ZHU', 'UCuolJRKmlevmTqz-tUV0LCQ', 'music'),
  youtube('yt-close-friends-only', 'Close Friends Only', 'UCxF6MwUgiq0of0-JWhYWByg', 'music'),
  youtube('yt-pretty-lights', 'Pretty Lights', 'UCyNworDpSylZcjRNRWYljCg', 'music'),
  youtube('yt-burning-man-project', 'Burning Man Project', 'UCfVAyiqfH6gUq5FwzfoP2YA', 'music'),
  // sports
  youtube('yt-kurt-caz', 'Kurt Caz', 'UC29vLPlafHcsqZu3L-Rk_pA', 'sports'),
  youtube('yt-dunkademics-official', 'Dunkademics Official', 'UCJJdLK4NpV4jMuMjOzJKe0A', 'sports'),
  youtube('yt-faraway-village', 'Faraway Village', 'UCR663pmUEI0fZuwof_UIY-g', 'sports'),
  youtube('yt-luna-wolf-sanctuary', 'Luna Wolf Sanctuary', 'UCWdyY1nlmbR19Ix7cjuaNsQ', 'science'),
  youtube('yt-fearless-and-far', 'Fearless & Far', 'UC_DmOS_FBvO4H27U7X0OtRg', 'sports'),
  youtube('yt-red-bull', 'Red Bull', 'UCblfuW_4rakIf2h6aqANefA', 'sports'),
  youtube('yt-gopro', 'GoPro', 'UCqhnX4jA0A5paNd1v-zEysw', 'sports'),
  // other
  youtube('yt-security-down', 'Security down', 'UC14wDioDFIBaBwEsK0KsrxQ', 'other'),
  youtube('yt-blueprint', 'Blueprint', 'UCJqo83iPTdpMNOT-3O-RnKA', 'other'),
  youtube('yt-goobie-and-doobie', 'Goobie and Doobie', 'UC_y3QBXWKWan2c5fm4-nfqQ', 'other'),
]

const tech: Source[] = [
  { ...feed('xkcd', 'xkcd', 'https://xkcd.com/atom.xml', 'https://xkcd.com/', 'tech'), everyMinutes: 60 },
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
    category: 'breaking',
  },
  {
    id: 'war-on-the-rocks',
    name: 'War on the Rocks',
    url: 'https://warontherocks.com/feed/',
    homepage: 'https://warontherocks.com/',
    type: 'article',
    category: 'breaking',
  },
  {
    id: 'the-diplomat',
    name: 'The Diplomat',
    url: 'https://thediplomat.com/feed/',
    homepage: 'https://thediplomat.com/',
    type: 'article',
    category: 'breaking',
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
    category: 'breaking',
  },
  {
    id: 'the-intercept',
    name: 'The Intercept',
    url: 'https://theintercept.com/feed/?rss',
    homepage: 'https://theintercept.com/',
    type: 'article',
    category: 'breaking',
  },
  {
    id: 'the-dispatch',
    name: 'The Dispatch',
    url: 'https://thedispatch.com/feed/',
    homepage: 'https://thedispatch.com/',
    type: 'article',
    category: 'breaking',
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
  // Short "XYZ jumps 8% after..." market blips; full stories need a subscription.
  // The feed holds only ~7 items, so it keeps the default 15-minute polling.
  paywalled('seeking-alpha-currents', 'Seeking Alpha Market Currents', 'https://seekingalpha.com/market_currents.xml', 'https://seekingalpha.com/market-news', 'finance'),
  // Finnhub's market-wide wire (Reuters, CNBC, MarketWatch...), via the
  // FINNHUB_API_KEY that also powers the watchlist.
  { ...feed('finnhub-market-news', 'Market news (Finnhub)', 'https://finnhub.io/api/v1/news?category=general', 'https://finnhub.io/', 'finance'), api: 'finnhub-news' },
  feed('nasdaq-earnings', 'Nasdaq: Earnings', 'https://www.nasdaq.com/feed/rssoutbound?category=Earnings', 'https://www.nasdaq.com/news-and-insights/topic/markets/earnings', 'finance'),
  // Movers and "stocks to watch"; many articles are IBD Digital only.
  paywalled('ibd', "Investor's Business Daily", 'https://www.investors.com/feed/', 'https://www.investors.com/', 'finance'),
  feed('benzinga', 'Benzinga', 'https://www.benzinga.com/feed', 'https://www.benzinga.com/', 'finance'),
  // Reddit (e.g. r/wallstreetbets) is not possible: Reddit ended RSS on
  // 2026-11-13 and closed new API access on 2026-10-31.
]

// Fast-moving top stories. Articles in this category also feed the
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
  feed('javascript-weekly', 'JavaScript Weekly', 'https://cprss.s3.amazonaws.com/javascriptweekly.com.xml', 'https://javascriptweekly.com/', 'tech'),
  feed('node-weekly', 'Node Weekly', 'https://cprss.s3.amazonaws.com/nodeweekly.com.xml', 'https://nodeweekly.com/', 'tech'),
  feed('frontend-focus', 'Frontend Focus', 'https://cprss.s3.amazonaws.com/frontendfoc.us.xml', 'https://frontendfoc.us/', 'tech'),
  feed('typescript-blog', 'TypeScript blog', 'https://devblogs.microsoft.com/typescript/feed/', 'https://devblogs.microsoft.com/typescript/', 'tech'),
  feed('react-blog', 'React blog', 'https://react.dev/rss.xml', 'https://react.dev/blog', 'tech'),
  feed('vite-blog', 'Vite blog', 'https://vite.dev/blog.rss', 'https://vite.dev/blog', 'tech'),
  feed('deno-blog', 'Deno blog', 'https://deno.com/feed', 'https://deno.com/blog', 'tech'),
  feed('bun-blog', 'Bun blog', 'https://bun.sh/rss.xml', 'https://bun.sh/blog', 'tech'),
  feed('chrome-developers', 'Chrome for Developers', 'https://developer.chrome.com/static/blog/feed.xml', 'https://developer.chrome.com/blog', 'tech'),
  feed('web-dev', 'web.dev', 'https://web.dev/static/blog/feed.xml', 'https://web.dev/blog', 'tech'),
  feed('smashing', 'Smashing Magazine', 'https://www.smashingmagazine.com/feed/', 'https://www.smashingmagazine.com/', 'tech'),
  feed('lobsters-js', 'Lobsters: javascript', 'https://lobste.rs/t/javascript.rss', 'https://lobste.rs/t/javascript', 'tech'),
]

// Open-source LLMs and the practitioners who track them.
const ai: Source[] = [
  feed('hugging-face', 'Hugging Face blog', 'https://huggingface.co/blog/feed.xml', 'https://huggingface.co/blog', 'tech'),
  feed('simon-willison', 'Simon Willison', 'https://simonwillison.net/atom/everything/', 'https://simonwillison.net/', 'tech'),
  feed('latent-space', 'Latent Space', 'https://www.latent.space/feed', 'https://www.latent.space/', 'tech'),
  feed('interconnects', 'Interconnects', 'https://www.interconnects.ai/feed', 'https://www.interconnects.ai/', 'tech'),
  feed('ahead-of-ai', 'Ahead of AI (Sebastian Raschka)', 'https://magazine.sebastianraschka.com/feed', 'https://magazine.sebastianraschka.com/', 'tech'),
  feed('lobsters-ai', 'Lobsters: ai', 'https://lobste.rs/t/ai.rss', 'https://lobste.rs/t/ai', 'tech'),
]

// Paywalled outlets: their public feeds carry headlines and summaries.
// WSJ moved feeds to feeds.content.dowjones.io (feeds.a.dj.com is stale since 2025-01).
const premium: Source[] = [
  paywalled('nyt', 'The New York Times', 'https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml', 'https://www.nytimes.com/', 'breaking'),
  paywalled('wsj-world', 'WSJ World', 'https://feeds.content.dowjones.io/public/rss/RSSWorldNews', 'https://www.wsj.com/world', 'breaking'),
  paywalled('washington-post', 'The Washington Post: Politics', 'https://feeds.washingtonpost.com/rss/politics', 'https://www.washingtonpost.com/politics/', 'breaking'),
  paywalled('the-atlantic', 'The Atlantic', 'https://www.theatlantic.com/feed/all/', 'https://www.theatlantic.com/', 'breaking'),
  paywalled('new-yorker', 'The New Yorker', 'https://www.newyorker.com/feed/news', 'https://www.newyorker.com/news', 'breaking'),
  paywalled('foreign-affairs', 'Foreign Affairs', 'https://www.foreignaffairs.com/rss.xml', 'https://www.foreignaffairs.com/', 'breaking'),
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

// ---------------------------------------------------------------------------
// Newsletters and blogs from Carl's Gmail "weeklies" label (2026-12-12).
// Weekly or slower, so hourly checks are plenty.
// Not available as feeds: Fireship's newsletter, The Rundown by Public, dub.
// ---------------------------------------------------------------------------
const weekly = (source: Source): Source => ({ ...source, everyMinutes: 60 })

const weeklies: Source[] = [
  feed('react-status', 'React Status', 'https://react.statuscode.com/rss', 'https://react.statuscode.com/', 'tech'),
  feed('css-weekly', 'CSS Weekly', 'https://css-weekly.com/feed/', 'https://css-weekly.com/', 'tech'),
  feed('josh-comeau', 'Josh W. Comeau', 'https://www.joshwcomeau.com/rss.xml', 'https://www.joshwcomeau.com/', 'tech'),
  feed('high-growth-engineer', 'High Growth Engineer', 'https://read.highgrowthengineer.com/feed', 'https://read.highgrowthengineer.com/', 'tech'),
  feed('posthog-build-mode', 'build mode by PostHog', 'https://newsletter.posthog.com/feed', 'https://newsletter.posthog.com/', 'tech'),
  feed('posthog-blog', 'PostHog blog', 'https://posthog.com/rss.xml', 'https://posthog.com/blog', 'tech'),
  feed('linear-changelog', 'Linear changelog', 'https://linear.app/rss/changelog.xml', 'https://linear.app/changelog', 'tech'),
  feed('clerk-changelog', 'Clerk changelog', 'https://clerk.com/changelog/rss.xml', 'https://clerk.com/changelog', 'tech'),
  feed('vercel-news', 'Vercel', 'https://vercel.com/atom', 'https://vercel.com/blog', 'tech'),
  feed('ngrok-blog', 'ngrok blog', 'https://ngrok.com/blog/rss.xml', 'https://ngrok.com/blog', 'tech'),
  feed('no-mercy-no-malice', 'No Mercy / No Malice', 'https://www.profgalloway.com/feed/', 'https://www.profgalloway.com/', 'finance'),
  feed('prof-g-media', 'Prof G Media', 'https://profgmedia.substack.com/feed', 'https://www.profgmedia.com/', 'finance'),
  feed('good-news-network', 'Good News Network', 'https://www.goodnewsnetwork.org/feed/', 'https://www.goodnewsnetwork.org/', 'breaking'),
  feed('yung-pueblo', 'Elevate with Yung Pueblo', 'https://yungpueblo.substack.com/feed', 'https://yungpueblo.substack.com/', 'ideas'),
].map(weekly)

// ---------------------------------------------------------------------------
// Audio feeds for the podcasts Carl follows on YouTube and Spotify (matched through
// Apple's podcast directory). Their YouTube channels are in too, so an
// episode can appear once as video and once as audio.
// ---------------------------------------------------------------------------
const podcast = (id: string, name: string, url: string, homepage: string, category: Category) =>
  feed(id, name, url, homepage, category, 'audio')

const podcasts: Source[] = [
  podcast('pod-prof-g', 'The Prof G Pod', 'https://feeds.megaphone.fm/WWO6655869236', 'https://www.profgmedia.com/', 'finance'),
  podcast('pod-prof-g-markets', 'Prof G Markets', 'https://feeds.megaphone.fm/profgmarkets', 'https://www.profgmedia.com/listen/prof-g-markets', 'finance'),
  podcast('pod-pivot', 'Pivot', 'https://feeds.megaphone.fm/pivot', 'https://podcasts.voxmedia.com/show/pivot', 'finance'),
  podcast('pod-diary-of-a-ceo', 'The Diary of a CEO', 'https://rss2.flightcast.com/xmsftuzjjykcmqwolaqn6mdn', 'https://stevenbartlett.com/doac/', 'finance'),
  podcast('pod-lex-fridman', 'Lex Fridman Podcast', 'https://lexfridman.com/feed/podcast/', 'https://lexfridman.com/podcast/', 'ideas'),
  podcast('pod-huberman', 'Huberman Lab', 'https://feeds.megaphone.fm/hubermanlab', 'https://www.hubermanlab.com/', 'ideas'),
  podcast('pod-startalk', 'StarTalk', 'https://feeds.simplecast.com/4T39_jAj', 'https://startalkmedia.com/', 'ideas'),
  podcast('pod-on-purpose', 'On Purpose with Jay Shetty', 'https://feeds.megaphone.fm/on-purpose', 'https://jayshettypodcast.com/', 'ideas'),
  podcast('pod-weekly-show', 'The Weekly Show with Jon Stewart', 'https://feeds.megaphone.fm/BVLLC2163264914', 'https://www.youtube.com/@weeklyshowpodcast', 'breaking'),
  podcast('pod-majority-report', 'The Majority Report', 'https://majorityfm.libsyn.com/rss', 'https://majority.fm/', 'breaking'),
  podcast('pod-breaking-points', 'Breaking Points', 'https://www.omnycontent.com/d/playlist/e73c998e-6e60-432f-8610-ae210140c5b1/e7fd5ae7-7621-4e41-9b85-b0ab0164b634/4c1a5135-4197-47c9-b19b-b0ab0164b667/podcast.rss', 'https://breakingpoints.com/', 'breaking'),
  podcast('pod-secular-talk', 'Secular Talk', 'https://rss.buzzsprout.com/2035634.rss', 'https://www.youtube.com/@SecularTalk', 'breaking'),
  // From Carl's Spotify library (2026-12-12).
  podcast('pod-gavin-newsom', 'This is Gavin Newsom', 'https://www.omnycontent.com/d/playlist/e73c998e-6e60-432f-8610-ae210140c5b1/6160fe69-db2d-426f-9e1e-b28f000b218b/3fc5a719-fb02-45e8-9018-b28f000b2b45/podcast.rss', 'https://www.iheart.com/podcast/this-is-gavin-newsom/', 'breaking'),
  podcast('pod-gtmnow', 'The GTMnow Podcast', 'https://rss.buzzsprout.com/2090897.rss', 'https://gtmnow.com/', 'finance'),
  podcast('pod-club-random', 'Club Random with Bill Maher', 'https://rss.pdrl.fm/f10906/feeds.megaphone.fm/MCI6910680963', 'https://clubrandom.com/', 'ideas'),
  // Unverified: the directory match is titled "Professor Jiang, No Ads".
  podcast('pod-predictive-history', 'Predictive History', 'https://anchor.fm/s/1112dd5b8/podcast/rss', 'https://www.youtube.com/@PredictiveHistory', 'breaking'),
].map(weekly)

export const sources: Source[] = [...reuters, ...breaking, ...tech, ...dev, ...ai, ...geopolitics, ...usPolitics, ...finance, ...premium, ...weeklies, ...podcasts, ...youtubeChannels]

export const sourceById = new Map(sources.map(s => [s.id, s]))

export const toCategory = (v: unknown): Category | undefined => {
  if (typeof v !== 'string') return undefined
  if (Object.hasOwn(categories, v)) return v as Category
  return Object.hasOwn(mergedCategories, v) ? mergedCategories[v] : undefined
}
export const isTopic = (v: unknown): v is Topic => typeof v === 'string' && Object.hasOwn(topics, v)
export const isItemType = (v: unknown): v is ItemType => typeof v === 'string' && Object.hasOwn(itemTypes, v)
