import { defaultConfig, LANGUAGES, wallpaperConfig, type CalendarConfig, type WallpaperTheme } from './config'

/** Time zone deciding when the day changes, and its standard offset. */
export const PHONE_TIME_ZONE = 'Europe/Paris'
const PHONE_OFFSET = 1

/** Fits recent iPhones, and most Android phones with a slight crop. */
export const PHONE_SIZE = { width: 1290, height: 2796 }

type PhoneOptions = Pick<CalendarConfig, 'variant' | 'language' | 'seasonColors'>

/** File drawn every night for these settings; the others are not available on phones. */
export const phoneImage = ({ variant, language, seasonColors }: PhoneOptions, theme: WallpaperTheme): string =>
  `phone-${variant}-${language}-${seasonColors ? 'seasons' : 'plain'}-${theme}.png`

/** Every image to draw for `today`. */
export function phoneImages(today: Date): { file: string; theme: WallpaperTheme; config: CalendarConfig }[] {
  const base = wallpaperConfig({ ...defaultConfig(today), timezone: PHONE_OFFSET }, today)
  return (['minimal', 'classic'] as const).flatMap((variant) =>
    LANGUAGES.flatMap((language) =>
      [false, true].flatMap((seasonColors) =>
        (['light', 'dark'] as const).map((theme) => {
          const config = { ...base, variant, language, seasonColors }
          return { file: phoneImage(config, theme), theme, config }
        }))))
}
