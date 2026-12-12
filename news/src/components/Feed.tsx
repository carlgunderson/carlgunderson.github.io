import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { categories, itemTypes, sourceById, sources, topics, type Category, type ItemType, type Topic } from '../../shared/sources'
import type { Item } from '../../shared/types'
import { itemsQuery, justInQuery } from '../api'
import type { FeedSearch } from '../router'
import { dayLabel, timeAgo } from '../time'
import { ItemRow } from './ItemRow'
import { Markets } from './Markets'

const JUST_IN_MS = 60 * 60_000

// Tabs only for categories that have at least one source configured.
const usedCategories = new Set(sources.map(s => s.category))

// TanStack Router marks every link to '/' active regardless of search params;
// filter links compute their own active state instead.
const NO_AUTO_ACTIVE = {}

const useNow = (ms = 60_000) => {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

const groupByDay = (items: Item[], now: number) =>
  items.reduce<{ label: string; items: Item[] }[]>((groups, item) => {
    const label = dayLabel(item.publishedAt, now)
    const last = groups.at(-1)
    last?.label === label ? last.items.push(item) : groups.push({ label, items: [item] })
    return groups
  }, [])

const JustIn = ({ now }: { now: number }) => {
  const { data } = useQuery(justInQuery)
  const fresh = data?.items.filter(i => now - i.publishedAt < JUST_IN_MS).slice(0, 5) ?? []
  if (!fresh.length) return null
  return (
    <section className="just-in" aria-label="Just in">
      <h2 className="just-in-title"><span className="pulse" aria-hidden />Just in</h2>
      <ul>
        {fresh.map(i => (
          <li key={i.id}>
            <a href={i.link} target="_blank" rel="noopener noreferrer">{i.title}</a>
            <span className="just-in-meta">{sourceById.get(i.sourceId)?.name} · {timeAgo(i.publishedAt, now)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

const RefreshIcon = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    <path
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3"
    />
  </svg>
)

type FreshnessProps = { updatedAt: number | null | undefined; pending: boolean; fetching: boolean; now: number; onRefresh: () => void }

const Freshness = ({ updatedAt, pending, fetching, now, onRefresh }: FreshnessProps) => (
  <div className="freshness">
    <span>{updatedAt ? timeAgo(updatedAt, now) : pending ? 'Loading…' : 'Waiting for first fetch'}</span>
    <button
      type="button"
      className={`refresh${fetching ? ' spinning' : ''}`}
      onClick={onRefresh}
      disabled={fetching}
      aria-label="Refresh"
      title="Refresh"
    >
      <RefreshIcon />
    </button>
  </div>
)

// The YouTube tab is all video, so it filters by topic instead of type.
const TopicChips = ({ topic, source, q }: FeedSearch) => (
  <nav className="chips" aria-label="Topic">
    {source && (
      <Link activeProps={NO_AUTO_ACTIVE} to="/" search={{ category: 'channels', topic, q }} className="active source-chip" title="Clear source filter">
        {sourceById.get(source)?.name ?? source} ✕
      </Link>
    )}
    <Link activeProps={NO_AUTO_ACTIVE} to="/" search={{ category: 'channels', source, q }} className={!topic ? 'active' : ''}>All channels</Link>
    {(Object.entries(topics) as [Topic, string][]).map(([key, label]) => (
      <Link key={key} activeProps={NO_AUTO_ACTIVE} to="/" search={{ category: 'channels', topic: key, source, q }} className={topic === key ? 'active' : ''}>
        {label}
      </Link>
    ))}
  </nav>
)

const SEARCH_DEBOUNCE_MS = 250

// Searches within the current tab and filters; the URL keeps the query.
const SearchBox = ({ q }: { q?: string }) => {
  const navigate = useNavigate({ from: '/' })
  const [value, setValue] = useState(q ?? '')
  useEffect(() => setValue(q ?? ''), [q])
  useEffect(() => {
    if (value.trim() === (q ?? '')) return
    const id = setTimeout(
      () => navigate({ search: prev => ({ ...prev, q: value.trim() || undefined }), replace: true }),
      SEARCH_DEBOUNCE_MS,
    )
    return () => clearTimeout(id)
  }, [value, q, navigate])
  return (
    <form className="search" role="search" onSubmit={e => e.preventDefault()}>
      <input
        type="search"
        value={value}
        onChange={e => setValue(e.target.value)}
        onKeyDown={e => e.key === 'Escape' && setValue('')}
        placeholder="Search the last week"
        aria-label="Search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
      />
    </form>
  )
}

const Tabs = ({ category, type, source, topic, q, freshness }: FeedSearch & { freshness: FreshnessProps }) => (
  <div className="filters">
    <SearchBox q={q} />
    <nav className="tabs" aria-label="Category">
      <Link activeProps={NO_AUTO_ACTIVE} to="/" search={{ type, q }} className={!category ? 'active' : ''}>All</Link>
      {(Object.entries(categories) as [Category, string][]).filter(([key]) => usedCategories.has(key)).map(([key, label]) => (
        <Link key={key} activeProps={NO_AUTO_ACTIVE} to="/" search={{ category: key, type, q }} className={category === key ? 'active' : ''}>
          {label}
        </Link>
      ))}
    </nav>
    <div className="filters-row">
    {category === 'channels' ? <TopicChips topic={topic} source={source} q={q} /> : (
    <nav className="chips" aria-label="Type">
      {source && (
        <Link activeProps={NO_AUTO_ACTIVE} to="/" search={{ category, type, q }} className="active source-chip" title="Clear source filter">
          {sourceById.get(source)?.name ?? source} ✕
        </Link>
      )}
      <Link activeProps={NO_AUTO_ACTIVE} to="/" search={{ category, source, q }} className={!type ? 'active' : ''}>Everything</Link>
      {(Object.entries(itemTypes) as [ItemType, string][]).map(([key, label]) => (
        <Link key={key} activeProps={NO_AUTO_ACTIVE} to="/" search={{ category, type: key, source, q }} className={type === key ? 'active' : ''}>
          {label}
        </Link>
      ))}
    </nav>
    )}
    <Freshness {...freshness} />
    </div>
  </div>
)

export const Feed = (filters: FeedSearch) => {
  const now = useNow()
  const q = useInfiniteQuery(itemsQuery(filters))
  const sentinel = useRef<HTMLDivElement>(null)
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = q

  useEffect(() => {
    const el = sentinel.current
    if (!el || !hasNextPage) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && !isFetchingNextPage && fetchNextPage(), {
      rootMargin: '800px',
    })
    io.observe(el)
    return () => io.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const items = q.data?.pages.flatMap(p => p.items) ?? []
  const updatedAt = q.data?.pages[0]?.updatedAt

  return (
    <main>
      <Tabs
        {...filters}
        freshness={{ updatedAt, pending: q.isPending, fetching: q.isFetching, now, onRefresh: () => q.refetch() }}
      />

      {!filters.category && !filters.type && !filters.source && !filters.q && <JustIn now={now} />}
      {filters.category === 'finance' && !filters.type && !filters.source && !filters.q && <Markets now={now} />}

      {q.isError && <p className="notice error">Couldn’t load the feed: {q.error.message}</p>}
      {q.isSuccess && !items.length && filters.q && (
        <p className="notice">No matches for “{filters.q}” in the last week.</p>
      )}
      {q.isSuccess && !items.length && !filters.q && (
        <p className="notice">Nothing here yet. Sources are fetched every 15 minutes (YouTube hourly); check back shortly.</p>
      )}

      {groupByDay(items, now).map(g => (
        <section key={g.label} className="day">
          <h2 className="day-label">{g.label}</h2>
          <ul className="items">
            {g.items.map(i => <ItemRow key={i.id} item={i} now={now} tab={filters.category} />)}
          </ul>
        </section>
      ))}

      <div ref={sentinel} className="sentinel">
        {isFetchingNextPage ? 'Loading more…' : hasNextPage ? null : items.length ? 'That’s everything from the last week.' : null}
      </div>
    </main>
  )
}
