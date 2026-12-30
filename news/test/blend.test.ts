import { describe, expect, it } from 'vitest'
import type { Item } from '../shared/types'
import type { Category } from '../shared/sources'
import { blend } from '../src/blend'

const item = (id: string, category: Category): Item =>
  ({ id, category, sourceId: 's', type: 'article', title: id, link: `https://x/${id}`, summary: null, image: null, paywalled: false, readable: false, words: null, publishedAt: 0 })

describe('blend', () => {
  it('takes one of each category in turn, keeping order and every item', () => {
    const items = [item('f1', 'finance'), item('f2', 'finance'), item('f3', 'finance'), item('t1', 'tech'), item('b1', 'breaking'), item('t2', 'tech')]
    expect(blend(items).map(i => i.id)).toEqual(['f1', 't1', 'b1', 'f2', 't2', 'f3'])
    expect(blend([])).toEqual([])
  })
})
