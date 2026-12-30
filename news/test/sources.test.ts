import { describe, expect, it } from 'vitest'
import { DEFAULT_EVERY_MINUTES, sourcesByInstance, toCategory } from '../shared/sources'
import { instanceById } from '../shared/instance'

describe.each(Object.entries(sourcesByInstance))('%s sources', (_, sources) => {
  it('has unique ids', () => {
    expect(new Set(sources.map(s => s.id)).size).toBe(sources.length)
  })

  it('has fetchable urls', () => {
    for (const s of sources) expect(s.url, s.id).toMatch(/^https:\/\//)
  })

  // Cron runs every 5 minutes with 40 fetches each: 480 per hour.
  it('fits the hourly fetch budget', () => {
    const perHour = sources.reduce((n, s) => n + 60 / (s.everyMinutes ?? DEFAULT_EVERY_MINUTES), 0)
    expect(perHour).toBeLessThan(480 * 0.9)
  })
})

it('maps merged categories and rejects unknown ones', () => {
  expect(['world', 'dev', 'ai', 'finance', 'spirit'].map(toCategory)).toEqual(['breaking', 'tech', 'tech', 'finance', 'spirit'])
  expect(toCategory('toString')).toBeUndefined()
  expect(toCategory(null)).toBeUndefined()
})

// Every instance shares the account's 100k D1 writes/day.
it('instance write budgets fit the shared D1 limit', () => {
  const total = Object.values(instanceById).reduce((n, i) => n + i.writeBudget, 0)
  expect(total).toBeLessThanOrEqual(85_000)
})
