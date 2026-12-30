import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { categories, itemTypes } from '../../shared/sources'
import { sourcesQuery } from '../api'
import { timeAgo } from '../time'
import { SourceLogo } from './SourceLogo'

export const Sources = () => {
  const { data, isPending, isError, error } = useQuery(sourcesQuery)
  if (isPending) return <main><p className="notice">Loading…</p></main>
  if (isError) return <main><p className="notice error">{error.message}</p></main>
  return (
    <main>
      <h1 className="page-title">Sources</h1>
      <ul className="sources">
        {data.sources.map(s => (
          <li key={s.id} className="source">
            <div>
              <Link to="/" search={{ source: s.id }} className="source-name"><SourceLogo id={s.id} />{s.name}</Link>
              <div className="source-meta">
                {categories[s.category]} · {itemTypes[s.type]}{s.paywalled ? ' · Paywalled' : ''} · <a href={s.homepage} target="_blank" rel="noopener noreferrer">site</a>
              </div>
            </div>
            <div className={`source-state ${s.lastError ? 'bad' : s.lastSuccess ? 'ok' : ''}`}>
              {s.lastError ? `Failing: ${s.lastError}` : s.lastSuccess ? `${s.itemCount} items · ${timeAgo(s.lastSuccess)}` : 'Not fetched yet'}
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}
