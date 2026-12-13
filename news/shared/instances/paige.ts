// PaigeNews (paige.carlgunderson.com) sources, seeded 2026-12-13.
// Paige's buckets: spiritual (entries, poetry, celestial), plant medicine,
// biohacking & health, crypto, and macramé & fiber art (inspiration plus
// suppliers for bulk cord and metal rings/lampshade frames).
import { feed, podcast, weekly, youtube, type Category, type Source } from '../catalog'

// Google News search RSS for topics without a dedicated outlet feed (Bing's
// news RSS returned empty results for OR queries when checked).
const googleNews = (query: string) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`

const yt = (id: string, name: string, channelId: string, category: Category) =>
  youtube(id, name, channelId, 'other', category)

// ---------------------------------------------------------------------------
// Spiritual: essays and diaries, poetry, astrology and the sky
// ---------------------------------------------------------------------------
const spirit: Source[] = [
  feed('earthsky', 'EarthSky', 'https://earthsky.org/feed/', 'https://earthsky.org/', 'spirit'),
  feed('astrostyle', 'The AstroTwins', 'https://astrostyle.com/feed/', 'https://astrostyle.com/', 'spirit'),
  feed('astrology-king', 'Astrology King', 'https://astrologyking.com/feed/', 'https://astrologyking.com/', 'spirit'),
  feed('marginalian', 'The Marginalian', 'https://www.themarginalian.org/feed/', 'https://www.themarginalian.org/', 'spirit'),
  feed('yung-pueblo', 'Elevate with Yung Pueblo', 'https://yungpueblo.substack.com/feed', 'https://yungpueblo.substack.com/', 'spirit'),
  feed('tricycle', 'Tricycle', 'https://tricycle.org/feed/', 'https://tricycle.org/', 'spirit'),
  feed('lions-roar', "Lion's Roar", 'https://www.lionsroar.com/feed/', 'https://www.lionsroar.com/', 'spirit'),
  feed('daily-good', 'DailyGood', 'https://www.dailygood.org/feed', 'https://www.dailygood.org/', 'spirit'),
  podcast('pod-astrology-podcast', 'The Astrology Podcast', 'https://theastrologypodcast.com/feed/podcast/', 'https://theastrologypodcast.com/', 'spirit'),
  podcast('pod-tara-brach', 'Tara Brach', 'https://rss.libsyn.com/shows/43741/destinations/138667.xml', 'https://www.tarabrach.com/', 'spirit'),
  podcast('pod-on-being', 'On Being with Krista Tippett', 'https://feeds.simplecast.com/AuAxH_Bf', 'https://onbeing.org/', 'spirit'),
  podcast('pod-poetry-unbound', 'Poetry Unbound', 'https://feeds.simplecast.com/p9JRgDEG', 'https://onbeing.org/series/poetry-unbound/', 'spirit'),
  podcast('pod-ram-dass', 'Ram Dass Here and Now', 'https://rss.art19.com/ram-dass-here-and-now', 'https://www.ramdass.org/', 'spirit'),
  yt('yt-chani', 'CHANI', 'UCwAhuKrSNpdetVX68rPBKww', 'spirit'),
  yt('yt-astrology-podcast', 'The Astrology Podcast', 'UCjeqviBoLp-rsvPaelT8b5Q', 'spirit'),
  yt('yt-tara-brach', 'Tara Brach', 'UCE3E-d8dUieqIbKYIO5-pFg', 'spirit'),
  yt('yt-sadhguru', 'Sadhguru', 'UCcYzLCs3zrQIBVHYA1sK2sw', 'spirit'),
].map(s => (s.type === 'article' && s.id !== 'earthsky' ? weekly(s) : s))

// ---------------------------------------------------------------------------
// Plant medicine: psychedelic research, policy and culture
// ---------------------------------------------------------------------------
const plants: Source[] = [
  feed('psychedelic-alpha', 'Psychedelic Alpha', 'https://psychedelicalpha.com/feed', 'https://psychedelicalpha.com/', 'plants'),
  feed('lucid-news', 'Lucid News', 'https://www.lucid.news/feed/', 'https://www.lucid.news/', 'plants'),
  feed('doubleblind', 'DoubleBlind', 'https://doubleblindmag.com/feed/', 'https://doubleblindmag.com/', 'plants'),
  feed('maps', 'MAPS', 'https://maps.org/feed/', 'https://maps.org/', 'plants'),
  feed('chacruna', 'Chacruna', 'https://chacruna.net/feed/', 'https://chacruna.net/', 'plants'),
  feed('psymposia', 'Psymposia', 'https://www.psymposia.com/feed/', 'https://www.psymposia.com/', 'plants'),
  feed('psychedelics-news', 'Psychedelics in the news', googleNews('psilocybin OR ayahuasca OR "psychedelic therapy"'), 'https://news.google.com/', 'plants'),
  podcast('pod-psychedelics-today', 'Psychedelics Today', 'https://rss.libsyn.com/shows/81895/destinations/381511.xml', 'https://psychedelicstoday.com/', 'plants'),
  podcast('pod-third-wave', 'The Psychedelic Podcast (Third Wave)', 'https://rss.libsyn.com/shows/91791/destinations/459512.xml', 'https://thethirdwave.co/', 'plants'),
  podcast('pod-plants-of-the-gods', 'Plants of the Gods (Mark Plotkin)', 'https://rss.libsyn.com/shows/311033/destinations/2498504.xml', 'https://www.amazonteam.org/', 'plants'),
  yt('yt-maps', 'MAPS', 'UCU1_l0ZJyTK_7HZZ3Ruw8Dg', 'plants'),
]

// ---------------------------------------------------------------------------
// Biohacking & health
// ---------------------------------------------------------------------------
const body: Source[] = [
  feed('sciencedaily-health', 'ScienceDaily: Health', 'https://www.sciencedaily.com/rss/health_medicine.xml', 'https://www.sciencedaily.com/news/health_medicine/', 'body'),
  feed('longevity-technology', 'Longevity.Technology', 'https://longevity.technology/feed/', 'https://longevity.technology/', 'body'),
  feed('lifespan-io', 'Lifespan.io', 'https://www.lifespan.io/feed/', 'https://www.lifespan.io/', 'body'),
  feed('marks-daily-apple', "Mark's Daily Apple", 'https://www.marksdailyapple.com/feed/', 'https://www.marksdailyapple.com/', 'body'),
  podcast('pod-huberman', 'Huberman Lab', 'https://feeds.megaphone.fm/hubermanlab', 'https://www.hubermanlab.com/', 'body'),
  podcast('pod-the-drive', 'The Peter Attia Drive', 'https://rss.libsyn.com/shows/121729/destinations/713489.xml', 'https://peterattiamd.com/', 'body'),
  podcast('pod-foundmyfitness', 'FoundMyFitness', 'https://rss.libsyn.com/shows/51714/destinations/184296.xml', 'https://www.foundmyfitness.com/', 'body'),
  podcast('pod-human-upgrade', 'The Human Upgrade with Dave Asprey', 'https://rss.art19.com/human-upgrade', 'https://daveasprey.com/', 'body'),
  podcast('pod-model-health', 'Model Health Show', 'https://feeds.megaphone.fm/TMMOO1543465979', 'https://themodelhealthshow.com/', 'body'),
  yt('yt-huberman', 'Andrew Huberman', 'UC2D2CMWXMOVWx7giW1n3LIg', 'body'),
  yt('yt-foundmyfitness', 'FoundMyFitness', 'UCWF8SqJVNlx-ctXbLswcTcA', 'body'),
  yt('yt-bryan-johnson', 'Bryan Johnson', 'UCnRVL1-HJnXWB_Xi2dAoTcg', 'body'),
].map(s => (s.type === 'audio' || s.id === 'marks-daily-apple' || s.id === 'ben-greenfield' ? weekly(s) : s))

// ---------------------------------------------------------------------------
// Crypto news and market moves
// ---------------------------------------------------------------------------
const crypto: Source[] = [
  { ...feed('coindesk', 'CoinDesk', 'https://www.coindesk.com/arc/outboundfeeds/rss/', 'https://www.coindesk.com/', 'crypto'), everyMinutes: 60 }, // 429s at 15 min
  feed('decrypt', 'Decrypt', 'https://decrypt.co/feed', 'https://decrypt.co/', 'crypto'),
  feed('cointelegraph', 'Cointelegraph', 'https://cointelegraph.com/rss', 'https://cointelegraph.com/', 'crypto'),
  feed('the-block', 'The Block', 'https://www.theblock.co/rss.xml', 'https://www.theblock.co/', 'crypto'),
  feed('bitcoin-magazine', 'Bitcoin Magazine', 'https://bitcoinmagazine.com/feed', 'https://bitcoinmagazine.com/', 'crypto'),
  feed('cryptoslate', 'CryptoSlate', 'https://cryptoslate.com/feed/', 'https://cryptoslate.com/', 'crypto'),
  feed('blockworks', 'Blockworks', 'https://blockworks.co/feed', 'https://blockworks.co/', 'crypto'),
  weekly(podcast('pod-bankless', 'Bankless', 'https://feeds.flightcast.com/p83fuj0y0u58o82l41xei7zo.xml', 'https://www.bankless.com/', 'crypto')),
  weekly(podcast('pod-unchained', 'Unchained', 'https://feeds.megaphone.fm/LSHML4761942757', 'https://unchainedcrypto.com/', 'crypto')),
  yt('yt-coin-bureau', 'Coin Bureau', 'UCqK_GSMbpiV8spgD3ZGloSw', 'crypto'),
  yt('yt-bankless', 'Bankless', 'UCAl9Ld79qaZxp9JzEOwd3aA', 'crypto'),
]

// ---------------------------------------------------------------------------
// Macramé & fiber art: inspiration, technique, suppliers
// ---------------------------------------------------------------------------
const fiber: Source[] = [
  weekly(feed('colossal-craft', 'Colossal: Craft', 'https://www.thisiscolossal.com/category/craft/feed/', 'https://www.thisiscolossal.com/category/craft/', 'fiber')),
  weekly(feed('textile-artist', 'TextileArtist.org', 'https://www.textileartist.org/feed', 'https://www.textileartist.org/', 'fiber')),
  weekly(feed('my-modern-met', 'My Modern Met', 'https://mymodernmet.com/feed/', 'https://mymodernmet.com/', 'fiber')),
  weekly(feed('macrame-news', 'Macramé in the news', googleNews('macrame OR "fiber art"'), 'https://news.google.com/', 'fiber')),
  // Supplier catalog feeds (Shopify collections/all.atom for Bobbiny, Hemptique,
  // Niroma, Modern Macrame) were rate-limited or blocked when checked on
  // 2026-12-13, so none are listed yet.
  // Technique and big-piece walkthroughs.
  yt('yt-macrame-school', 'Macrame School', 'UCr_ZQ9ELcx9Y89p9GIYTW0w', 'fiber'),
  yt('yt-bochi', 'Bochiknot', 'UCrxLatcQXhJa57famlkW42w', 'fiber'),
  yt('yt-crafty-ginger', 'Crafty Ginger', 'UCi9QnkTb9d_DOtArw5EIVhQ', 'fiber'),
  yt('yt-macrame-tita', 'Macrame Tita', 'UCyhCfn9E9vHrnlCxmWTaA_Q', 'fiber'),
  yt('yt-united-knots', 'Robyn Gough - United Knots', 'UCItYKoQ4FXl_c4pMIY1134w', 'fiber'),
]

export const paigeSources: Source[] = [...spirit, ...plants, ...body, ...crypto, ...fiber]
