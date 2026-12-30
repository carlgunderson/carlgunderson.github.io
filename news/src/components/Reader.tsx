import { useQuery } from '@tanstack/react-query'
import { Link, useCanGoBack, useRouter } from '@tanstack/react-router'
import { useMemo } from 'react'
import { sourceById } from '../../shared/sources'
import { readQuery } from '../api'
import { extractArticle } from '../article'
import { readingTime, timeAgo } from '../time'
import { SourceLogo } from './SourceLogo'

const Back = () => {
  const router = useRouter()
  // Going back keeps the feed's scroll position; opened directly, go home.
  return useCanGoBack()
    ? <button type="button" className="reader-back" onClick={() => router.history.back()}>← Back</button>
    : <Link to="/" search={{}} className="reader-back">← All stories</Link>
}

export const Reader = ({ id }: { id: string }) => {
  const { data, isPending, isError } = useQuery(readQuery(id))
  const article = useMemo(
    () => (data?.html ? extractArticle(data.html, data.origin, data.item.link) : null),
    [data],
  )
  if (isPending) return <main className="reader"><Back /><p className="notice">Loading…</p></main>
  if (isError) return <main className="reader"><Back /><p className="notice error">Couldn’t load this article. It may be more than a week old.</p></main>
  const { item } = data
  const original = (label: string) => (
    <a className="reader-original" href={item.link} target="_blank" rel="noopener noreferrer">{label}</a>
  )
  return (
    <main className="reader">
      <title>{item.title}</title>
      <div className="reader-bar"><Back />{original('Open original ↗')}</div>
      <article>
        <h1>{item.title}</h1>
        <div className="item-meta">
          <span className="item-source"><SourceLogo id={item.sourceId} />{sourceById.get(item.sourceId)?.name ?? item.sourceId}</span>
          {article?.byline && <span>{article.byline}</span>}
          <time dateTime={new Date(item.publishedAt).toISOString()}>{timeAgo(item.publishedAt)}</time>
          {article && <span>{readingTime(article.words)}</span>}
        </div>
        {item.image && <img className="reader-image" src={item.image.replace('w=320', 'w=1440')} alt="" onError={e => e.currentTarget.remove()} />}
        {article ? <div className="reader-text">{article.body}</div> : (
          <>
            {item.summary && <p className="reader-text">{item.summary}</p>}
            <p className="notice">The full text isn’t available here. {original('Read it at the source ↗')}</p>
          </>
        )}
      </article>
    </main>
  )
}
