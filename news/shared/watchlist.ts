// Stocks you follow. TODO(Carl): replace with your tickers (US symbols).
// Paste a TradingView watchlist export or your Robinhood holdings here.
// Capped at 20: each ticker costs two Finnhub calls per refresh, and a free
// Worker may make at most 50 outbound requests per run.
export const watchlist: string[] = ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'TSLA']

export const WATCHLIST_MAX = 20
