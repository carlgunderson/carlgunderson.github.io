import { afterEach, describe, expect, it, vi } from 'vitest'
import { articleWords } from '../worker/ingest'
import { fetchPage, isSubscriberOnly, slim } from '../worker/read'

describe('articleWords', () => {
  it('counts full articles and ignores teasers', () => {
    expect(articleWords(`<p>${'word '.repeat(300)}</p>`)).toBe(300)
    expect(articleWords('<p>Just a teaser</p>')).toBeNull()
    expect(articleWords(null)).toBeNull()
  })
})

describe('isSubscriberOnly', () => {
  it('reads the schema.org flag as boolean or string', () => {
    expect(isSubscriberOnly('{"isAccessibleForFree": false}')).toBe(true)
    expect(isSubscriberOnly('{"isAccessibleForFree":"False"}')).toBe(true)
    expect(isSubscriberOnly('{"isAccessibleForFree":true}')).toBe(false)
  })
})

describe('fetchPage', () => {
  afterEach(() => vi.unstubAllGlobals())
  const page = (body: string, init: ResponseInit = {}) =>
    vi.stubGlobal('fetch', async () => new Response(body, { headers: { 'content-type': 'text/html' }, ...init }))

  it('returns slimmed html', async () => {
    page('<p>Hi</p><script>x()</script><style>p{}</style><!-- c -->')
    expect(await fetchPage('https://x')).toBe('<p>Hi</p>')
    expect(slim('<svg><path/></svg>a')).toBe('a')
  })
  it('gives up on subscriber-only, blocked and non-html pages', async () => {
    page('<script>{"isAccessibleForFree":false}</script><p>Text</p>')
    expect(await fetchPage('https://x')).toBeNull()
    page('no', { status: 403 })
    expect(await fetchPage('https://x')).toBeNull()
    page('%PDF', { headers: { 'content-type': 'application/pdf' } })
    expect(await fetchPage('https://x')).toBeNull()
  })
})
