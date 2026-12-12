import { useQuery } from '@tanstack/react-query'
import type { Mover } from '../../shared/types'
import { marketsQuery } from '../api'
import { timeAgo } from '../time'

const pct = new Intl.NumberFormat('en-US', { signDisplay: 'always', maximumFractionDigits: 1, minimumFractionDigits: 1 })
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })

// "2026-12-11" -> "Fri, Dec 11"; adds "today" context when it is not today in New York.
const tradingDay = (day: string) => {
  const label = dayFmt.format(new Date(`${day}T12:00:00Z`))
  const nyToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date())
  return day === nyToday ? `Today, ${label}` : `Last close, ${label}`
}

const quoteUrl = (ticker: string) => `https://finance.yahoo.com/quote/${ticker}`

const MoverRow = ({ m, now }: { m: Mover; now: number }) => (
  <li className="mover">
    <div className="mover-head">
      <a className="mover-ticker" href={quoteUrl(m.ticker)} target="_blank" rel="noopener noreferrer">{m.ticker}</a>
      <span className="mover-price">{usd.format(m.price)}</span>
      <span className={`mover-change ${m.changePct >= 0 ? 'up' : 'down'}`}>{pct.format(m.changePct)}%</span>
    </div>
    {m.news.length ? (
      <ul className="mover-news">
        {m.news.map(n => (
          <li key={n.link}>
            <a href={n.link} target="_blank" rel="noopener noreferrer">{n.title}</a>
            {(n.publisher || n.publishedAt) && (
              <span className="mover-news-meta">
                {[n.publisher, n.publishedAt ? timeAgo(n.publishedAt, now) : null].filter(Boolean).join(' · ')}
              </span>
            )}
          </li>
        ))}
      </ul>
    ) : (
      <p className="mover-none">No headlines found for this move.</p>
    )}
  </li>
)

export const Markets = ({ now }: { now: number }) => {
  const { data } = useQuery(marketsQuery)
  const movers = data?.movers
  if (!movers) return null
  return (
    <section className="markets" aria-label="Market movers">
      <header className="markets-head">
        <h2 className="markets-title">Market movers</h2>
        <span className="markets-day">{tradingDay(movers.day)} · US stocks over $5</span>
      </header>
      <div className="markets-cols">
        {(['gainers', 'losers'] as const).map(side => (
          <div key={side} className="markets-col">
            <h3 className={`markets-side ${side}`}>{side === 'gainers' ? 'Top gainers' : 'Top losers'}</h3>
            <ul className="movers">
              {movers[side].map(m => <MoverRow key={m.ticker} m={m} now={now} />)}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
