/** Draws the phone wallpapers of the current day into dist/wallpaper. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'
import { PHONE_SIZE, PHONE_TIME_ZONE, phoneImages } from '../src/phone'
import { buildScene } from '../src/scene'
import { renderWallpaper } from '../src/svg'
import { nodeFonts } from './fonts'

// The day must change at midnight there, not where the build server is.
process.env.TZ = PHONE_TIME_ZONE

const today = new Date()
const fonts = nodeFonts()
const folder = new URL('../dist/wallpaper/', import.meta.url)
mkdirSync(folder, { recursive: true })

const images = phoneImages(today)
let bytes = 0
for (const { file, theme, config } of images) {
  const dark = theme === 'dark'
  const svg = renderWallpaper(buildScene(config, fonts, today, dark), PHONE_SIZE.width, PHONE_SIZE.height, dark)
  const png = new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng()
  writeFileSync(new URL(file, folder), png)
  bytes += png.length
}
console.log(`${images.length} images for ${today.toDateString()}, ${(bytes / 1e6).toFixed(1)} MB`)
