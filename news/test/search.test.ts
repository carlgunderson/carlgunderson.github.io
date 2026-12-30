import { describe, expect, it } from 'vitest'
import { searchWords } from '../worker/db'

describe('searchWords', () => {
  it('splits, trims and caps words', () => {
    expect(searchWords('  react   server  components ')).toEqual(['react', 'server', 'components'])
    expect(searchWords('a b c d e f g')).toHaveLength(5)
    expect(searchWords(null)).toEqual([])
  })
})
