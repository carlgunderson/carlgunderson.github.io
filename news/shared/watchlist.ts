// Stocks Carl follows, from his Robinhood holdings and lists (2026-12-12).
// US symbols only: indexes (SPX) and crypto are not Finnhub stock quotes.
// Each refresh run updates WATCHLIST_PER_RUN tickers (two Finnhub calls each;
// a free Worker may make at most 50 outbound requests per run), longest-stale
// first, so with 15-minute runs every ticker refreshes at least every 30 min.
export const watchlist: string[] = [
  // Held
  'AAPL', 'RIVN', 'XE', 'RVII',
  // Tech
  'AMZN', 'GOOGL', 'MSFT', 'META', 'TSLA', 'PLTR', 'NFLX', 'NET', 'BABA', 'ABNB', 'SNAP', 'SPCX',
  // Hyperscalers and AI
  'MU', 'CRWV', 'ANT',
  // Energy
  'CCJ', 'CEG', 'OKLO',
  // My First List
  'DIS', 'SBUX', 'F', 'BAC', 'GE', 'ZM', 'GPRO', 'CGC', 'TLRY',
]

export const WATCHLIST_MAX = 40
export const WATCHLIST_PER_RUN = 20
