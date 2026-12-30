import type { Item } from '../shared/types'

type View = { category?: string; source?: string; q?: string }

// The "All" tab. Search and source views stay strictly newest-first.
export const isMixed = (v: View) => !v.category && !v.source && !v.q

// One busy category (finance for Carl, crypto for Paige) buries everything
// else in a newest-first list. Take the newest of each category in turn instead.
// Nothing is dropped, and each category stays newest-first.
export const blend = (items: Item[]): Item[] => {
  const queues = new Map<string, Item[]>()
  for (const i of items) queues.set(i.category, [...(queues.get(i.category) ?? []), i])
  const longest = Math.max(0, ...[...queues.values()].map(q => q.length))
  return Array.from({ length: longest }, (_, round) =>
    [...queues.values()].flatMap(q => q.slice(round, round + 1)),
  ).flat()
}
