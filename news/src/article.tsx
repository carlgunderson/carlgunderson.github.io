import { Readability } from '@mozilla/readability'
import { createElement, Fragment, type ReactNode } from 'react'

// Turns untrusted article HTML into React elements. Only the tags below are
// recreated, with no attributes except link targets, so no publisher markup,
// script, style or remote request ever reaches the page.
const KEEP = new Set([
  'p', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'em', 'strong', 'b', 'i', 'sub', 'sup',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'dl', 'dt', 'dd',
])
const VOID = new Set(['br', 'hr'])
const DROP = new Set([
  'script', 'style', 'noscript', 'template', 'iframe', 'object', 'embed', 'svg', 'math', 'form', 'button', 'input', 'select',
  'textarea', 'img', 'picture', 'video', 'audio', 'canvas', 'figure', 'nav', 'title', 'head',
])
// Whitespace here is markup indentation; React warns about it inside tables.
const NO_TEXT = new Set(['table', 'thead', 'tbody', 'tr', 'ul', 'ol', 'dl'])

const href = (a: Element, base: string) => {
  const url = URL.parse(a.getAttribute('href') ?? '', base)
  return url && /^https?:$/.test(url.protocol) ? url.href : null
}

const render = (node: Node, base: string, key: number): ReactNode => {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent
  if (!(node.nodeType === Node.ELEMENT_NODE)) return null
  const el = node as Element
  const tag = el.localName
  if (DROP.has(tag)) return null
  if (VOID.has(tag)) return createElement(tag, { key })
  const kids = [...el.childNodes]
    .filter(n => !(NO_TEXT.has(tag) && n.nodeType === Node.TEXT_NODE))
    .map((n, i) => render(n, base, i))
  if (tag === 'a') {
    const to = href(el, base)
    return to ? <a key={key} href={to} target="_blank" rel="noopener noreferrer">{kids}</a> : <Fragment key={key}>{kids}</Fragment>
  }
  if ((tag === 'p' || tag === 'li') && !el.textContent?.trim()) return null
  if (tag === 'h1') return <h2 key={key}>{kids}</h2>
  return KEEP.has(tag) ? createElement(tag, { key }, ...kids) : <Fragment key={key}>{kids}</Fragment>
}

const countWords = (s: string) => s.split(/\s+/).filter(Boolean).length

// Less than this is a teaser, a cookie notice or a failed extraction.
const MIN_WORDS = 120

export type Article = { body: ReactNode; byline: string | null; words: number }

export const extractArticle = (html: string, origin: 'feed' | 'page', link: string): Article | null => {
  // DOMParser documents are inert: scripts don't run and images don't load.
  const doc = new DOMParser().parseFromString(html, 'text/html')
  // Resolve links first; Readability would resolve them against this app.
  for (const a of doc.querySelectorAll('a[href]')) a.setAttribute('href', href(a, link) ?? '')
  const parsed = origin === 'page' ? new Readability(doc, { serializer: el => el }).parse() : null
  const root = origin === 'page' ? (parsed?.content as Node | null | undefined) : doc.body
  const words = countWords(root?.textContent ?? '')
  if (!root || words < MIN_WORDS) return null
  return { body: render(root, link, 0), byline: parsed?.byline?.trim() || null, words }
}
