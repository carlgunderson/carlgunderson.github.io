import { Link } from '@tanstack/react-router'
import { categories, sourceById, topics, type Category } from '../../shared/sources'
import type { Item } from '../../shared/types'
import { readingTime, timeAgo } from '../time'
import { SourceLogo } from './SourceLogo'

const typeLabel = { video: 'Video', audio: 'Podcast', article: null } as const

const LockIcon = () => (
  <svg viewBox="0 0 16 16" width="10" height="10" aria-hidden="true">
    <path fill="currentColor" d="M4 7V5a4 4 0 1 1 8 0v2h.5A1.5 1.5 0 0 1 14 8.5v6A1.5 1.5 0 0 1 12.5 16h-9A1.5 1.5 0 0 1 2 14.5v-6A1.5 1.5 0 0 1 3.5 7H4Zm2 0h4V5a2 2 0 1 0-4 0v2Z" />
  </svg>
)

// YouTube items show their topic instead; the Video badge already says YouTube.
const tagFor = (item: Item) => {
  const topic = sourceById.get(item.sourceId)?.topic
  return item.category === 'channels' && topic ? topics[topic] : categories[item.category]
}

type Props = { item: Item; now: number; tab?: Category }

export const ItemRow = ({ item, now, tab }: Props) => {
  const source = sourceById.get(item.sourceId)
  // Inside a tab every item shares the category, so only YouTube topics add information there.
  const tag = tab && (tab !== 'channels' || !source?.topic) ? null : tagFor(item)
  return (
    <li className={`item item-${item.type}`}>
      <a className="item-link" href={item.link} target="_blank" rel="noopener noreferrer">
        {item.image && (
          <img
            className="thumb"
            src={item.image}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={e => e.currentTarget.remove()}
          />
        )}
        <div className="item-body">
          <div className="item-meta">
            <span className="item-source">
              <SourceLogo id={item.sourceId} />
              {source?.name ?? item.sourceId}
            </span>
            {tag && <span className={`tag tag-${item.category}`}>{tag}</span>}
            {item.paywalled && (
              <span className="paywall" title="Paywalled: subscription needed for the full article">
                <LockIcon /> Paywall
              </span>
            )}
            {typeLabel[item.type] && <span className={`badge badge-${item.type}`}>{typeLabel[item.type]}</span>}
            <time dateTime={new Date(item.publishedAt).toISOString()}>{timeAgo(item.publishedAt, now)}</time>
          </div>
          <h2 className="item-title">{item.title}</h2>
          {item.summary && <p className="item-summary">{item.summary}</p>}
        </div>
      </a>
      {item.readable && (
        <Link to="/read/$id" params={{ id: item.id }} preload={false} className="read-link" aria-label={`Read here: ${item.title}`}>
          Read{item.words ? ` · ${readingTime(item.words)}` : ''}
        </Link>
      )}
    </li>
  )
}
