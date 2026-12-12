import { sourceById } from '../../shared/sources'
import type { Item } from '../../shared/types'
import { timeAgo } from '../time'

const typeLabel = { video: 'Video', audio: 'Podcast', post: 'Reddit', article: null } as const

// Thumbnails go through the Worker so the page never hits third-party hosts.
const proxied = (url: string) => `/api/img?u=${encodeURIComponent(url)}`

export const ItemRow = ({ item, now }: { item: Item; now: number }) => {
  const source = sourceById.get(item.sourceId)
  const thumb = item.type === 'video' || item.type === 'post' ? item.image : null
  return (
    <li className={`item item-${item.type}`}>
      <a className="item-link" href={item.link} target="_blank" rel="noopener noreferrer">
        {thumb && (
          <img
            className="thumb"
            src={proxied(thumb)}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={e => e.currentTarget.remove()}
          />
        )}
        <div className="item-body">
          <div className="item-meta">
            <span className="item-source">{source?.name ?? item.sourceId}</span>
            {typeLabel[item.type] && <span className={`badge badge-${item.type}`}>{typeLabel[item.type]}</span>}
            <time dateTime={new Date(item.publishedAt).toISOString()}>{timeAgo(item.publishedAt, now)}</time>
          </div>
          <h2 className="item-title">{item.title}</h2>
          {item.summary && <p className="item-summary">{item.summary}</p>}
        </div>
      </a>
    </li>
  )
}
