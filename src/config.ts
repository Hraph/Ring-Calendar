export type Variant = 'minimal' | 'classic'
export type Language = 'en' | 'es' | 'de' | 'fr'

export interface CalendarConfig {
  variant: Variant
  language: Language
  year: number
  /** Perpetual calendar: no weekdays, no astronomical events, 366 days. */
  yearless: boolean
  zodiac: boolean
  /** 1-12 */
  startMonth: number
  /** Day placed at 12 o'clock. */
  topDay: number
  /** 1-12 */
  topMonth: number
  clockwise: boolean
  hemisphere: 'north' | 'south'
  place: string
  /** Fixed UTC offset, in hours. */
  timezone: number
  /** Colours the days elapsed so far. */
  progress: boolean
  /** Progress colour, as #rrggbb. */
  color: string
  /** Colours the elapsed days after the seasons instead. */
  seasonColors: boolean
}

export const LANGUAGES: Language[] = ['en', 'es', 'de', 'fr']
export const MIN_YEAR = 2020
export const MAX_YEAR = 2049
export const PLACE_MAX_LENGTH = 24

/** Days in a month (1-12); without a year, February has 29 days. */
export const daysInMonth = (month: number, year = 2000): number =>
  new Date(Date.UTC(year, month, 0)).getUTCDate()

const clampInt = (value: unknown, min: number, max: number, fallback: number): number => {
  const n = typeof value === 'string' && value.trim() === '' ? NaN : Number(value)
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback
}

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback

const bool = (value: unknown, fallback: boolean): boolean =>
  value === true || value === 'true' ? true : value === false || value === 'false' ? false : fallback

/** Standard (non-DST) offset of the visitor, in whole hours. */
function localOffset(year: number): number {
  const offsets = [0, 6].map((m) => new Date(year, m, 1).getTimezoneOffset())
  return Math.round(-Math.max(...offsets) / 60) || 0
}

export function defaultConfig(now = new Date(), browserLanguage = 'en'): CalendarConfig {
  // In the last quarter, people are preparing the next year.
  const year = now.getFullYear() + (now.getMonth() >= 9 ? 1 : 0)
  return {
    variant: 'minimal',
    language: oneOf(browserLanguage.slice(0, 2), LANGUAGES, 'en'),
    year: Math.min(MAX_YEAR, Math.max(MIN_YEAR, year)),
    yearless: false,
    zodiac: true,
    startMonth: 1,
    topDay: 1,
    topMonth: 1,
    clockwise: true,
    hemisphere: 'north',
    place: '',
    timezone: localOffset(year),
    progress: false,
    color: '#f0a030',
    seasonColors: false,
  }
}

/** Builds a valid configuration from untrusted input (URL, storage). */
export function sanitizeConfig(raw: Record<string, unknown>, base: CalendarConfig): CalendarConfig {
  const topMonth = clampInt(raw.topMonth, 1, 12, base.topMonth)
  return {
    variant: oneOf(raw.variant, ['minimal', 'classic'], base.variant),
    language: oneOf(raw.language, LANGUAGES, base.language),
    year: clampInt(raw.year, MIN_YEAR, MAX_YEAR, base.year),
    yearless: bool(raw.yearless, base.yearless),
    zodiac: bool(raw.zodiac, base.zodiac),
    startMonth: clampInt(raw.startMonth, 1, 12, base.startMonth),
    topDay: Math.min(clampInt(raw.topDay, 1, 31, base.topDay), daysInMonth(topMonth)),
    topMonth,
    clockwise: bool(raw.clockwise, base.clockwise),
    hemisphere: oneOf(raw.hemisphere, ['north', 'south'], base.hemisphere),
    place: typeof raw.place === 'string' ? [...raw.place].slice(0, PLACE_MAX_LENGTH).join('') : base.place,
    timezone: clampInt(raw.timezone, -12, 14, base.timezone),
    progress: bool(raw.progress, base.progress),
    color: typeof raw.color === 'string' && /^#[0-9a-f]{6}$/i.test(raw.color) ? raw.color.toLowerCase() : base.color,
    seasonColors: bool(raw.seasonColors, base.seasonColors),
  }
}

/** Year whose ring contains `today`, given its first month. */
export const ringYear = (today: Date, startMonth: number): number =>
  today.getFullYear() - (today.getMonth() + 1 < startMonth ? 1 : 0)

export type WallpaperTheme = 'light' | 'dark'

export const wallpaperTheme = (query: Record<string, string>): WallpaperTheme | null =>
  oneOf(query.wallpaper, ['light', 'dark', ''], '') || null

/** Always shows the running year, so the link never expires. */
export const wallpaperConfig = (config: CalendarConfig, today: Date): CalendarConfig => ({
  ...config,
  progress: true,
  year: ringYear(today, config.startMonth),
})

export function wallpaperQuery(config: CalendarConfig, theme: WallpaperTheme): string {
  const query = new URLSearchParams(toQuery(config))
  query.delete('year')
  query.delete('progress')
  query.set('wallpaper', theme)
  return query.toString()
}

export const toQuery = (config: CalendarConfig): string =>
  new URLSearchParams(Object.entries(config).map(([k, v]) => [k, String(v)])).toString()
