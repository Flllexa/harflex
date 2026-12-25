import { localeTag, t } from '../i18n'

const day = 86_400_000

/** When something last moved, in the room a list row has: the time today, "ontem", the weekday this week, else the date. */
export function shortWhen(value: string, now = new Date()): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const start = (moment: Date) => new Date(moment.getFullYear(), moment.getMonth(), moment.getDate()).getTime()
  const days = Math.round((start(now) - start(date)) / day)
  if (days === 0) return date.toLocaleTimeString(localeTag(), { hour: '2-digit', minute: '2-digit' })
  if (days === 1) return t('ontem')
  if (days > 1 && days < 7) return date.toLocaleDateString(localeTag(), { weekday: 'short' }).replace('.', '')
  return date.toLocaleDateString(localeTag(), date.getFullYear() === now.getFullYear() ? { day: '2-digit', month: '2-digit' } : undefined)
}
