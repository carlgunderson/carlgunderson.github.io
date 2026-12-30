# feed.carlgunderson.com

Personal daily current-events reader. One Cloudflare Worker:

- **Cron** (every 5 min) fetches up to 40 due sources per run, longest-waiting first (news every 15 min, YouTube hourly), from [`shared/sources.ts`](shared/sources.ts), parses RSS/Atom/RDF, dedupes, and stores 7 days of items in **D1**.
- **API**: `GET /api/items?category=&type=&source=&cursor=&limit=`, `GET /api/sources`, `GET /api/img/<itemId>` (serves the item's feed image same-origin; only URLs stored on items, edge-cached).
- Images come only from the feed itself (media tags, enclosures, or the first real `<img>` in the item HTML). No article scraping.
- Fetches use conditional GET (ETag / Last-Modified), so unchanged feeds answer 304. Feeds that never do are skipped when the body is byte-identical to the last one.
- Items are deduped per source by guid, then by link when the guid is new. YouTube Shorts are skipped.
- The All tab takes the newest item of each category in turn, page by page, so high-volume sources don't bury the rest. `/feed.xml`, search and every other tab are newest first.
- **Reader page** (`/read/<id>`, API `GET /api/read/<id>`): full text from the feed when it carries it (stored in `article_text`), otherwise fetched from the article page for the outlets in [`shared/readable.ts`](shared/readable.ts). Pages marked subscriber-only (`isAccessibleForFree: false`) are not shown. The browser extracts the text with Mozilla Readability and rebuilds it from a tag allowlist (`src/article.tsx`).
- **`/feed.xml`**: combined RSS of the latest 100 items, for any RSS reader.
- **Reader**: React + TanStack Router + TanStack Query, installable PWA. Same-origin only, no third-party requests, cookies or scripts, strict CSP, so it works in privacy-hardened browsers like Dia.

If the cron ever misses, the first API read after 30 minutes triggers a background fetch.

## Adding a source

Add one entry to `shared/sources.ts` and deploy. Helpers:

```ts
feed('id', 'Name', 'https://site/feed.xml', 'https://site/', 'tech')           // article
feed('id', 'Name', 'https://site/podcast.xml', 'https://site/', 'finance', 'audio')
paywalled('id', 'Name', 'https://site/feed.xml', 'https://site/', 'finance')    // lock marker in the UI
youtube('yt-id', 'Channel', 'UCxxxxxxxxxxxxxxxxxxxxxx', 'tech')                  // video, YouTube tab, topic chip 'tech'
```

`id` is stored with each item, so keep it stable. Category and type are read from config at query time and can change freely. Failing sources show on `/sources` and never block the others.

## Develop

```zsh
cd news
pnpm install
pnpm db:migrate:local
pnpm dev                     # Vite + Worker in workerd, http://localhost:5173
curl localhost:5173/cdn-cgi/handler/scheduled   # run the cron once
pnpm test
```

## Deploy

First deploy from your Mac (creates the D1 database, the Worker and the `feed.carlgunderson.com` DNS record):

```zsh
cd news
pnpm install
pnpm exec wrangler login
pnpm run deploy              # build, wrangler deploy, apply D1 migrations
```

After that, `.github/workflows/news-deploy.yml` deploys on every push to `main` that touches `news/`, once the repo has `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets.

Reddit is not supported: it ended RSS feeds on 2026-11-13 and closed new API access on 2026-10-31.

### Market movers (Finance tab)

Daily top US gainers and losers (common stocks over $5 with real volume) from Alpha Vantage's free `TOP_GAINERS_LOSERS` endpoint, refreshed once after the close (22:15 UTC weekdays), each with recent headlines from Yahoo Finance ticker RSS or Bing News search. Uses one Alpha Vantage request per day. Get a free key at <https://www.alphavantage.co/support/#api-key>, then:

```zsh
pnpm exec wrangler secret put ALPHA_VANTAGE_API_KEY
```

Without the secret the panel stays hidden.

### Watchlist

`/watchlist` shows price, daily change and up to three company-news headlines (last 3 days) for each ticker in [`shared/watchlist.ts`](shared/watchlist.ts) (max 40), from Finnhub's free tier. Each 15-minute run refreshes the 20 stalest tickers, so every ticker updates about every 30 minutes. Get a free key at <https://finnhub.io>, then:

```zsh
pnpm exec wrangler secret put FINNHUB_API_KEY
```

