// Outlets whose article pages arrive with the full text and aren't marked
// subscriber-only, checked 2026-12-30 (most recent articles gave 250+ words).
// Items whose feed already carries the full text don't need to be listed.
export const pageReadable = new Set([
  // CarlNews
  'ars-technica', 'bbc-world', 'decrypt', 'good-news-network', 'hacker-news', 'motley-fool', 'new-yorker',
  'responsible-statecraft', 'techcrunch', 'the-dispatch', 'war-on-the-rocks', 'wired',
  // PaigeNews
  'astrology-king', 'astrostyle', 'bitcoin-magazine', 'chacruna', 'cointelegraph', 'earthsky', 'lifespan-io',
  'marginalian', 'marks-daily-apple', 'psychedelic-alpha', 'sciencedaily-health', 'the-block', 'tricycle',
])
