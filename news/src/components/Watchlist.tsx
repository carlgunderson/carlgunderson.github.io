import { useQuery } from '@tanstack/react-query'
import type { WatchItem } from '../../shared/types'
import { watchlistQuery } from '../api'
import { timeAgo } from '../time'

const pct = new Intl.NumberFormat('en-US', { signDisplay: 'always', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const signed = new Intl.NumberFormat('en-US', { signDisplay: 'always', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

const Row = ({ w, now }: { w: WatchItem; now: number }) => {
  const dir = (w.changePct ?? 0) >= 0 ? 'up' : 'down'
  return (
    <li className="watch">
      <div className="watch-head">
        <a className="mover-ticker" href={`https://finance.yahoo.com/quote/${w.ticker}`} target="_blank" rel="noopener noreferrer">
          {w.ticker}
        </a>
        <span className="watch-price">{w.price != null ? usd.format(w.price) : '—'}</span>
        {w.changePct != null && w.change != null && (
          <span className={`mover-change ${dir}`}>
            {signed.format(w.change)} ({pct.format(w.changePct)}%)
          </span>
        )}
      </div>
      {w.news.length ? (
        <ul className="mover-news">
          {w.news.map(n => (
            <li key={n.link}>
              <a href={n.link} target="_blank" rel="noopener noreferrer">{n.title}</a>
              <span className="mover-news-meta">
                {[n.publisher, n.publishedAt ? timeAgo(n.publishedAt, now) : null].filter(Boolean).join(' · ')}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mover-none">No company news in the last 3 days.</p>
      )}
    </li>
  )
}

export const Watchlist = () => {
  const { data, isPending, isError, error } = useQuery(watchlistQuery)
  const now = Date.now()
  if (isPending) return <main><p className="notice">Loading…</p></main>
  if (isError) return <main><p className="notice error">{error.message}</p></main>
  const last = Math.max(0, ...data.items.map(i => i.fetchedAt))
  return (
    <main>
      <div className="page-head">
        <h1 className="page-title">Watchlist</h1>
        {last > 0 && <span className="page-meta">Updated {timeAgo(last, now)} · prices delayed</span>}
      </div>
      {!data.configured && <p className="notice">Add the FINNHUB_API_KEY secret to load prices and company news.</p>}
      {data.configured && !data.items.length && <p className="notice">Fetching your watchlist… check back in a minute.</p>}
      <ul className="watchlist">
        {data.items.map(w => <Row key={w.ticker} w={w} now={now} />)}
      </ul>
    </main>
  )
}
