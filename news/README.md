# news.carlgunderson.com

Personal daily current-events reader. One Cloudflare Worker:

- **Cron** (every 15 min) fetches every source in [`shared/sources.ts`](shared/sources.ts), parses RSS/Atom/RDF (and Reddit's API), dedupes, and stores 7 days of items in **D1**.
- **API**: `GET /api/items?category=&type=&source=&cursor=&limit=`, `GET /api/sources`, `GET /api/img?u=` (thumbnail proxy, allowlisted hosts).
- **`/feed.xml`**: combined RSS of the latest 100 items, for any RSS reader.
- **Reader**: React + TanStack Router + TanStack Query, installable PWA. Same-origin only, no third-party requests, cookies or scripts, strict CSP, so it works in privacy-hardened browsers like Dia.

If the cron ever misses, the first API read after 30 minutes triggers a background fetch.

## Adding a source

Add one entry to `shared/sources.ts` and deploy. Helpers:

```ts
feed('id', 'Name', 'https://site/feed.xml', 'https://site/', 'tech')           // article
feed('id', 'Name', 'https://site/podcast.xml', 'https://site/', 'finance', 'audio')
youtube('yt-id', 'Channel', 'UCxxxxxxxxxxxxxxxxxxxxxx', 'finance')              // video
reddit('wallstreetbets', 'finance')                                           // top of day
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

First deploy from your Mac (creates the D1 database, the Worker and the `news.carlgunderson.com` DNS record):

```zsh
cd news
pnpm install
pnpm exec wrangler login
pnpm run deploy              # build, wrangler deploy, apply D1 migrations
```

After that, `.github/workflows/news-deploy.yml` deploys on every push to `main` that touches `news/`, once the repo has `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets.

### Reddit

Reddit often blocks anonymous requests from cloud IPs. If `r/…` sources show as failing on `/sources`, create a free "script" app at <https://www.reddit.com/prefs/apps> and:

```zsh
pnpm exec wrangler secret put REDDIT_CLIENT_ID
pnpm exec wrangler secret put REDDIT_CLIENT_SECRET
```
