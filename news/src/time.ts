const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto', style: 'narrow' })
const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'short', day: 'numeric' })

export const timeAgo = (t: number, now = Date.now()) => {
  const s = Math.round((t - now) / 1000)
  const abs = Math.abs(s)
  if (abs < 60) return 'just now'
  if (abs < 3600) return rtf.format(Math.round(s / 60), 'minute')
  if (abs < 86_400) return rtf.format(Math.round(s / 3600), 'hour')
  return rtf.format(Math.round(s / 86_400), 'day')
}

const startOfDay = (t: number) => new Date(t).setHours(0, 0, 0, 0)

export const dayLabel = (t: number, now = Date.now()) => {
  const diff = Math.round((startOfDay(now) - startOfDay(t)) / 86_400_000)
  return diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : dayFmt.format(t)
}

export const readingTime = (words: number) => `${Math.max(1, Math.round(words / 230))} min`
