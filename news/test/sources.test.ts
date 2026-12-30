import { describe, expect, it } from 'vitest'
import { DEFAULT_EVERY_MINUTES, sources, toCategory } from '../shared/sources'

describe('sources', () => {
  it('has unique ids', () => {
    expect(new Set(sources.map(s => s.id)).size).toBe(sources.length)
  })

  it('maps merged categories and rejects unknown ones', () => {
    expect(['world', 'dev', 'ai', 'finance'].map(toCategory)).toEqual(['breaking', 'tech', 'tech', 'finance'])
    expect(toCategory('toString')).toBeUndefined()
    expect(toCategory(null)).toBeUndefined()
  })

  // Cron runs every 5 minutes with 40 fetches each: 480 per hour.
  it('fits the hourly fetch budget', () => {
    const perHour = sources.reduce((n, s) => n + 60 / (s.everyMinutes ?? DEFAULT_EVERY_MINUTES), 0)
    expect(perHour).toBeLessThan(480 * 0.9)
  })
})
