// The single place that decides what this reader aggregates: the source list
// of the instance being built (shared/instances/<id>.ts).
import { categories, itemTypes, mergedCategories, topics, type Category, type ItemType, type Source, type Topic } from './catalog'
import { instance } from './instance'
import { carlSources } from './instances/carl'
import { paigeSources } from './instances/paige'

export * from './catalog'

export const sourcesByInstance = { carl: carlSources, paige: paigeSources }

export const sources: Source[] = sourcesByInstance[instance.id]

export const sourceById = new Map(sources.map(s => [s.id, s]))

export const toCategory = (v: unknown): Category | undefined => {
  if (typeof v !== 'string') return undefined
  if (Object.hasOwn(categories, v)) return v as Category
  return Object.hasOwn(mergedCategories, v) ? mergedCategories[v] : undefined
}
export const isTopic = (v: unknown): v is Topic => typeof v === 'string' && Object.hasOwn(topics, v)
export const isItemType = (v: unknown): v is ItemType => typeof v === 'string' && Object.hasOwn(itemTypes, v)
