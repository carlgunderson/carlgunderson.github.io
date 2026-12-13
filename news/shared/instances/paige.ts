// PaigeNews (paige.carlgunderson.com) sources, seeded 2026-12-13.
// Paige's buckets: spiritual (entries, poetry, celestial), plant medicine,
// biohacking & health, crypto, and macramé & fiber art (inspiration plus
// suppliers for bulk cord and metal rings/lampshade frames).
import { feed, podcast, weekly, youtube, type Category, type Source } from '../catalog'

// Bing News search RSS for topics without a dedicated outlet feed.
const bingNews = (query: string) =>
  `https://www.bing.com/news/search?q=${encodeURIComponent(query)}&format=rss&setlang=en-US&cc=US`

// Shopify stores publish an Atom feed of their catalog: new products show up
// as items. Only the store's own published feed is read; nothing is scraped.
const shop = (id: string, name: string, origin: string, collection = 'all') =>
  weekly(feed(id, name, `${origin}/collections/${collection}.atom`, origin, 'fiber'))

const yt = (id: string, name: string, channelId: string, category: Category) =>
  youtube(id, name, channelId, 'other', category)

// ---------------------------------------------------------------------------
// Spiritual: essays and diaries, poetry, astrology and the sky
// ---------------------------------------------------------------------------
const spirit: Source[] = [
  feed('earthsky', 'EarthSky', 'https://earthsky.org/feed/', 'https://earthsky.org/', 'spirit'),
  feed('astrostyle', 'The AstroTwins', 'https://astrostyle.com/feed/', 'https://astrostyle.com/', 'spirit'),
  feed('astrology-king', 'Astrology King', 'https://astrologyking.com/feed/', 'https://astrologyking.com/', 'spirit'),
  feed('mystic-medusa', 'Mystic Medusa', 'https://mysticmedusa.com/feed/', 'https://mysticmedusa.com/', 'spirit'),
  feed('free-will-astrology', 'Free Will Astrology', 'https://freewillastrology.com/feed/', 'https://freewillastrology.com/', 'spirit'),
  feed('marginalian', 'The Marginalian', 'https://www.themarginalian.org/feed/', 'https://www.themarginalian.org/', 'spirit'),
  feed('yung-pueblo', 'Elevate with Yung Pueblo', 'https://yungpueblo.substack.com/feed', 'https://yungpueblo.substack.com/', 'spirit'),
  feed('poem-a-day', 'Poem-a-Day', 'https://poets.org/poem-a-day/feed', 'https://poets.org/poem-a-day', 'spirit'),
  feed('tricycle', 'Tricycle', 'https://tricycle.org/feed/', 'https://tricycle.org/', 'spirit'),
  feed('lions-roar', "Lion's Roar", 'https://www.lionsroar.com/feed/', 'https://www.lionsroar.com/', 'spirit'),
  feed('elephant-journal', 'Elephant Journal', 'https://www.elephantjournal.com/feed/', 'https://www.elephantjournal.com/', 'spirit'),
  feed('daily-good', 'DailyGood', 'https://www.dailygood.org/rss.xml', 'https://www.dailygood.org/', 'spirit'),
  podcast('pod-astrology-podcast', 'The Astrology Podcast', 'PODCAST:The Astrology Podcast Chris Brennan', 'https://theastrologypodcast.com/', 'spirit'),
  podcast('pod-tara-brach', 'Tara Brach', 'PODCAST:Tara Brach', 'https://www.tarabrach.com/', 'spirit'),
  podcast('pod-on-being', 'On Being with Krista Tippett', 'PODCAST:On Being with Krista Tippett', 'https://onbeing.org/', 'spirit'),
  podcast('pod-poetry-unbound', 'Poetry Unbound', 'PODCAST:Poetry Unbound', 'https://onbeing.org/series/poetry-unbound/', 'spirit'),
  podcast('pod-ram-dass', 'Ram Dass Here and Now', 'PODCAST:Ram Dass Here And Now', 'https://www.ramdass.org/', 'spirit'),
  yt('yt-chani', 'CHANI', 'RESOLVE:CHANI astrology', 'spirit'),
  yt('yt-astrology-podcast', 'The Astrology Podcast', 'RESOLVE:@AstrologyPodcast', 'spirit'),
  yt('yt-tara-brach', 'Tara Brach', 'RESOLVE:@TaraBrach', 'spirit'),
  yt('yt-sadhguru', 'Sadhguru', 'RESOLVE:@sadhguru', 'spirit'),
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
  feed('psychedelic-science-review', 'Psychedelic Science Review', 'https://psychedelicreview.com/feed/', 'https://psychedelicreview.com/', 'plants'),
  feed('third-wave', 'The Third Wave', 'https://thethirdwave.co/feed/', 'https://thethirdwave.co/', 'plants'),
  feed('psymposia', 'Psymposia', 'https://www.psymposia.com/feed/', 'https://www.psymposia.com/', 'plants'),
  feed('psychedelics-news', 'Psychedelics in the news', bingNews('psilocybin OR ayahuasca OR "psychedelic therapy" OR MDMA-assisted'), 'https://www.bing.com/news', 'plants'),
  podcast('pod-psychedelics-today', 'Psychedelics Today', 'PODCAST:Psychedelics Today', 'https://psychedelicstoday.com/', 'plants'),
  podcast('pod-third-wave', 'The Third Wave Podcast', 'PODCAST:The Third Wave Podcast', 'https://thethirdwave.co/', 'plants'),
  podcast('pod-plant-medicine-podcast', 'Plant Medicine Podcast', 'PODCAST:Plant Medicine Podcast Dr. Joe Tafur', 'https://www.plantmedicinepodcast.com/', 'plants'),
  yt('yt-maps', 'MAPS', 'RESOLVE:@MAPSPsychedelic', 'plants'),
  yt('yt-doubleblind', 'DoubleBlind', 'RESOLVE:@DoubleBlindMag', 'plants'),
]

// ---------------------------------------------------------------------------
// Biohacking & health
// ---------------------------------------------------------------------------
const body: Source[] = [
  feed('sciencedaily-health', 'ScienceDaily: Health', 'https://www.sciencedaily.com/rss/health_medicine.xml', 'https://www.sciencedaily.com/news/health_medicine/', 'body'),
  feed('longevity-technology', 'Longevity.Technology', 'https://longevity.technology/feed/', 'https://longevity.technology/', 'body'),
  feed('lifespan-io', 'Lifespan.io', 'https://www.lifespan.io/feed/', 'https://www.lifespan.io/', 'body'),
  feed('marks-daily-apple', "Mark's Daily Apple", 'https://www.marksdailyapple.com/feed/', 'https://www.marksdailyapple.com/', 'body'),
  feed('ben-greenfield', 'Ben Greenfield Life', 'https://bengreenfieldlife.com/feed/', 'https://bengreenfieldlife.com/', 'body'),
  feed('well-and-good', 'Well+Good', 'https://www.wellandgood.com/feed/', 'https://www.wellandgood.com/', 'body'),
  feed('nih-news-in-health', 'NIH News in Health', 'https://newsinhealth.nih.gov/rss', 'https://newsinhealth.nih.gov/', 'body'),
  podcast('pod-huberman', 'Huberman Lab', 'https://feeds.megaphone.fm/hubermanlab', 'https://www.hubermanlab.com/', 'body'),
  podcast('pod-the-drive', 'The Peter Attia Drive', 'PODCAST:The Peter Attia Drive', 'https://peterattiamd.com/', 'body'),
  podcast('pod-foundmyfitness', 'FoundMyFitness', 'PODCAST:FoundMyFitness Rhonda Patrick', 'https://www.foundmyfitness.com/', 'body'),
  podcast('pod-human-upgrade', 'The Human Upgrade with Dave Asprey', 'PODCAST:The Human Upgrade Dave Asprey', 'https://daveasprey.com/', 'body'),
  podcast('pod-model-health', 'Model Health Show', 'PODCAST:The Model Health Show', 'https://themodelhealthshow.com/', 'body'),
  yt('yt-huberman', 'Andrew Huberman', 'RESOLVE:@hubermanlab', 'body'),
  yt('yt-foundmyfitness', 'FoundMyFitness', 'RESOLVE:@FoundMyFitness', 'body'),
  yt('yt-bryan-johnson', 'Bryan Johnson', 'RESOLVE:@BryanJohnson', 'body'),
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
  weekly(podcast('pod-bankless', 'Bankless', 'PODCAST:Bankless', 'https://www.bankless.com/', 'crypto')),
  weekly(podcast('pod-unchained', 'Unchained', 'PODCAST:Unchained Laura Shin', 'https://unchainedcrypto.com/', 'crypto')),
  yt('yt-coin-bureau', 'Coin Bureau', 'RESOLVE:@CoinBureau', 'crypto'),
  yt('yt-bankless', 'Bankless', 'RESOLVE:@Bankless', 'crypto'),
]

// ---------------------------------------------------------------------------
// Macramé & fiber art: inspiration, technique, suppliers
// ---------------------------------------------------------------------------
const fiber: Source[] = [
  weekly(feed('colossal-craft', 'Colossal: Craft', 'https://www.thisiscolossal.com/category/craft/feed/', 'https://www.thisiscolossal.com/category/craft/', 'fiber')),
  weekly(feed('textile-artist', 'TextileArtist.org', 'https://www.textileartist.org/feed', 'https://www.textileartist.org/', 'fiber')),
  weekly(feed('fiber-art-now', 'Fiber Art Now', 'https://www.fiberartnow.net/feed/', 'https://www.fiberartnow.net/', 'fiber')),
  weekly(feed('my-modern-met-craft', 'My Modern Met: Craft', 'https://mymodernmet.com/craft/feed/', 'https://mymodernmet.com/craft/', 'fiber')),
  weekly(feed('macrame-news', 'Macramé in the news', bingNews('macrame OR "fiber art" installation'), 'https://www.bing.com/news', 'fiber')),
  // Bulk cord and yarn: new products from the stores' own catalog feeds.
  shop('shop-bobbiny', 'Bobbiny (cord)', 'https://bobbiny.com'),
  shop('shop-hemptique', 'Hemptique (cord)', 'https://hemptique.com'),
  shop('shop-niroma', 'Niroma Studio (cord)', 'https://niromastudio.com'),
  shop('shop-modern-macrame', 'Modern Macramé (Emily Katz)', 'https://modernmacrame.com'),
  // Technique and big-piece walkthroughs.
  yt('yt-macrame-school', 'Macrame School', 'RESOLVE:Macrame School', 'fiber'),
  yt('yt-bochi', 'Bochiknot', 'RESOLVE:@bochiknot', 'fiber'),
  yt('yt-reform-fibers', 'Reform Fibers', 'RESOLVE:Reform Fibers', 'fiber'),
  yt('yt-crafty-ginger', 'Crafty Ginger', 'RESOLVE:Crafty Ginger macrame', 'fiber'),
  yt('yt-macrame-tita', 'Macrame Tita', 'RESOLVE:Macrame Tita', 'fiber'),
  yt('yt-united-knots', 'Robyn Gough - United Knots', 'RESOLVE:Robyn Gough United Knots Macrame', 'fiber'),
  yt('yt-pepperknots', 'Pepperknots', 'RESOLVE:Pepperknots macrame', 'fiber'),
  yt('yt-macrame-art-school', 'Macrame Art School', 'RESOLVE:Macrame Art School', 'fiber'),
]

export const paigeSources: Source[] = [...spirit, ...plants, ...body, ...crypto, ...fiber]
