import { createRootRoute, createRoute, createRouter, Link, Outlet } from '@tanstack/react-router'
import { isCategory, isItemType, type Category, type ItemType } from '../shared/sources'
import { Feed } from './components/Feed'
import { Sources } from './components/Sources'
import { Watchlist } from './components/Watchlist'

const Root = () => (
  <div className="app">
    <header className="masthead">
      <Link to="/" search={{}} className="brand">CarlNews</Link>
      <nav className="masthead-links">
        <Link to="/watchlist">Watchlist</Link>
        <Link to="/sources">Sources</Link>
        <a href="/feed.xml">RSS</a>
      </nav>
    </header>
    <Outlet />
  </div>
)

const rootRoute = createRootRoute({ component: Root })

export type FeedSearch = { category?: Category; type?: ItemType; source?: string }

const feedRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: (s: Record<string, unknown>): FeedSearch => ({
    category: isCategory(s.category) ? s.category : undefined,
    type: isItemType(s.type) ? s.type : undefined,
    source: typeof s.source === 'string' && s.source ? s.source : undefined,
  }),
  component: function FeedPage() {
    const search = feedRoute.useSearch()
    return <Feed {...search} />
  },
})

const sourcesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/sources',
  component: Sources,
})

const watchlistRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/watchlist',
  component: Watchlist,
})

export const router = createRouter({
  routeTree: rootRoute.addChildren([feedRoute, sourcesRoute, watchlistRoute]),
  defaultPreload: 'intent',
  scrollRestoration: true,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
