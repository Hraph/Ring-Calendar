/** Draws the images listed in wallpapers.json, for the current day, into dist/wallpaper. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'
import settings from '../wallpapers.json'
import { defaultConfig, sanitizeConfig, wallpaperConfig, wallpaperTheme } from '../src/config'
import { buildScene } from '../src/scene'
import { renderWallpaper } from '../src/svg'
import { nodeFonts } from './fonts'

// The day must change at midnight for the owner, not for the build server.
process.env.TZ = settings.timeZone

const today = new Date()
const fonts = nodeFonts()
const folder = new URL('../dist/wallpaper/', import.meta.url)
mkdirSync(folder, { recursive: true })

for (const { name, width, height, settings: search } of settings.images) {
  const query = Object.fromEntries(new URLSearchParams(search))
  const config = wallpaperConfig(sanitizeConfig(query, defaultConfig(today)), today)
  const dark = wallpaperTheme(query) === 'dark'
  const svg = renderWallpaper(buildScene(config, fonts, today, dark), width, height, dark)
  const png = new Resvg(svg).render().asPng()
  writeFileSync(new URL(`${name}.png`, folder), png)
  console.log(`${name}.png ${width}×${height}, ${today.toDateString()}, ${Math.round(png.length / 1024)} kB`)
}
