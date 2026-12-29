import { defaultConfig, LANGUAGES, wallpaperConfig, type CalendarConfig, type WallpaperTheme } from './config'

/** Time zone deciding when the day changes, and its standard offset. */
export const PHONE_TIME_ZONE = 'Europe/Paris'
const PHONE_OFFSET = 1

export interface PhoneFormat {
  /** Folder of the images, `` for the default format. */
  id: string
  width: number
  height: number
  models: string
}

const format = (width: number, height: number, models: string): PhoneFormat =>
  ({ id: `${width}x${height}`, width, height, models })

/** Exact portrait resolutions, in pixels, from the iPhone 11 to the iPhone 17. */
export const PHONE_FORMATS: PhoneFormat[] = [
  format(1320, 2868, 'iPhone 17 Pro Max, 16 Pro Max'),
  format(1206, 2622, 'iPhone 17, 17 Pro, 16 Pro'),
  format(1260, 2736, 'iPhone Air'),
  // Default format, also fine for most Android phones: published at the root.
  { ...format(1290, 2796, 'iPhone 16 Plus, 15 Plus, 15 Pro Max, 14 Pro Max'), id: '' },
  format(1179, 2556, 'iPhone 16, 15, 15 Pro, 14 Pro'),
  format(1170, 2532, 'iPhone 17e, 16e, 14, 13, 13 Pro, 12, 12 Pro'),
  format(1284, 2778, 'iPhone 14 Plus, 13 Pro Max, 12 Pro Max'),
  // The mini models draw at this size, then scale down to their 1080 × 2340 panel.
  format(1125, 2436, 'iPhone 13 mini, 12 mini, 11 Pro'),
  format(1242, 2688, 'iPhone 11 Pro Max'),
  format(828, 1792, 'iPhone 11'),
]

export const DEFAULT_FORMAT = PHONE_FORMATS.find(({ id }) => id === '')!

/** Format of a screen given in CSS pixels, if it is a known one. */
export function detectFormat(width: number, height: number, ratio: number): PhoneFormat | undefined {
  const [short, long] = [width, height].map((side) => Math.round(side * ratio)).sort((a, b) => a - b)
  return PHONE_FORMATS.find((f) => f.width === short && f.height === long)
}

type PhoneOptions = Pick<CalendarConfig, 'variant' | 'language' | 'seasonColors'>

/** File drawn every night for these settings; the others are not available on phones. */
export const phoneImage = (
  { variant, language, seasonColors }: PhoneOptions,
  theme: WallpaperTheme,
  { id }: PhoneFormat = DEFAULT_FORMAT,
): string =>
  `${id && `${id}/`}phone-${variant}-${language}-${seasonColors ? 'seasons' : 'plain'}-${theme}.png`

/** Every drawing of `today`, each one being needed in every format. */
export function phoneDrawings(today: Date): { theme: WallpaperTheme; config: CalendarConfig }[] {
  const base = wallpaperConfig({ ...defaultConfig(today), timezone: PHONE_OFFSET }, today)
  return (['minimal', 'classic'] as const).flatMap((variant) =>
    LANGUAGES.flatMap((language) =>
      [false, true].flatMap((seasonColors) =>
        (['light', 'dark'] as const).map((theme) => {
          return { theme, config: { ...base, variant, language, seasonColors } }
        }))))
}
