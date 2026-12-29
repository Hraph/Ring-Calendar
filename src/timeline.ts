import { SearchMoonPhase, SearchSunLongitude } from 'astronomy-engine'
import { daysInMonth, type CalendarConfig } from './config'

const DAY_MS = 86_400_000

export interface Month {
  /** 0-11 */
  month: number
  year: number
  /** Index of the first day in the ring. */
  start: number
  length: number
}

export interface Day {
  index: number
  day: number
  /** 0 = Sunday; null for a yearless calendar. */
  weekday: number | null
  /** Position of the month in the ring. */
  monthIndex: number
}

/** Position, in fractional days since the ring start, where the sun enters a sign. */
export interface SunEntry {
  /** 0 = Aries … 11 = Pisces */
  sign: number
  at: number
}

export interface MoonEvent {
  kind: 'full' | 'new'
  at: number
}

export interface Timeline {
  total: number
  months: Month[]
  days: Day[]
  sun: SunEntry[]
  moons: MoonEvent[]
  /** Offset of the day placed at 12 o'clock. */
  top: number
  title: string
}

/** Usual entry dates [month, day] from Aries on, used when there is no year. */
const FIXED_ENTRIES = [
  [3, 21], [4, 20], [5, 21], [6, 21], [7, 23], [8, 23],
  [9, 23], [10, 23], [11, 22], [12, 21], [1, 20], [2, 19],
]

function sunEntries(startMs: number, total: number, tzMs: number): SunEntry[] {
  const from = new Date(startMs - tzMs)
  return Array.from({ length: 12 }, (_, sign) => {
    const time = SearchSunLongitude(sign * 30, from, 370)
    if (!time) throw new Error(`Sun longitude ${sign * 30} not found`)
    return { sign, at: (time.date.getTime() + tzMs - startMs) / DAY_MS }
  }).filter((e) => e.at < total)
}

function moonEvents(startMs: number, total: number, tzMs: number): MoonEvent[] {
  const events: MoonEvent[] = []
  for (const [kind, phase] of [['new', 0], ['full', 180]] as const) {
    let cursor = new Date(startMs - tzMs)
    for (;;) {
      const time = SearchMoonPhase(phase, cursor, 40)
      if (!time) break
      const at = (time.date.getTime() + tzMs - startMs) / DAY_MS
      if (at >= total) break
      events.push({ kind, at })
      cursor = new Date(time.date.getTime() + DAY_MS)
    }
  }
  return events.sort((a, b) => a.at - b.at)
}

/**
 * Index in the ring of the visitor's local day. Negative before the ring
 * starts, `total` or more once it is over.
 */
export function dayIndex({ months }: Timeline, today: Date, yearless: boolean): number {
  const month = today.getMonth()
  if (yearless) return months[month].start + today.getDate() - 1
  const start = Date.UTC(months[0].year, months[0].month, 1)
  return Math.round((Date.UTC(today.getFullYear(), month, today.getDate()) - start) / DAY_MS)
}

export function buildTimeline(config: CalendarConfig): Timeline {
  const { yearless } = config
  // 2000 is a leap year: the yearless ring keeps February 29.
  const year = yearless ? 2000 : config.year
  const first = yearless ? 0 : config.startMonth - 1

  const months: Month[] = []
  const days: Day[] = []
  for (let i = 0; i < 12; i++) {
    const month = (first + i) % 12
    const y = year + (first + i >= 12 ? 1 : 0)
    const length = daysInMonth(month + 1, y)
    months.push({ month, year: y, start: days.length, length })
    for (let day = 1; day <= length; day++) {
      const weekday = yearless ? null : new Date(Date.UTC(y, month, day)).getUTCDay()
      days.push({ index: days.length, day, weekday, monthIndex: i })
    }
  }

  const total = days.length
  const startMs = Date.UTC(year, first, 1)
  const tzMs = config.timezone * 3_600_000
  const topMonth = months.find((m) => m.month === config.topMonth - 1)!

  return {
    total,
    months,
    days,
    sun: yearless
      ? FIXED_ENTRIES.map(([m, d], sign) => ({ sign, at: months[m - 1].start + d - 1 }))
      : sunEntries(startMs, total, tzMs),
    moons: yearless ? [] : moonEvents(startMs, total, tzMs),
    top: topMonth.start + Math.min(config.topDay, topMonth.length) - 1,
    title: yearless ? '' : first === 0 ? `${year}` : `${year}/${String((year + 1) % 100).padStart(2, '0')}`,
  }
}
