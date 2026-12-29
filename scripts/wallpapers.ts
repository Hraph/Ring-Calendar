/** Draws the phone wallpapers of the current day into dist/wallpaper. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { renderAsync } from '@resvg/resvg-js'
import { PHONE_FORMATS, PHONE_TIME_ZONE, phoneDrawings, phoneImage } from '../src/phone'
import { buildScene } from '../src/scene'
import { renderWallpaper } from '../src/svg'
import { nodeFonts } from './fonts'

// The day must change at midnight there, not where the build server is.
process.env.TZ = PHONE_TIME_ZONE

const today = new Date()
const fonts = nodeFonts()
const folder = new URL('../dist/wallpaper/', import.meta.url)
for (const { id } of PHONE_FORMATS) mkdirSync(new URL(`${id}/`.replace(/^\/$/, './'), folder), { recursive: true })

let count = 0
let bytes = 0
for (const { theme, config } of phoneDrawings(today)) {
  const dark = theme === 'dark'
  const scene = buildScene(config, fonts, today, dark)
  // Each format is drawn from the vectors, never resized, so that it stays sharp.
  await Promise.all(PHONE_FORMATS.map(async (format) => {
    const svg = renderWallpaper(scene, format.width, format.height, dark)
    const png = (await renderAsync(svg, { font: { loadSystemFonts: false } })).asPng()
    writeFileSync(new URL(phoneImage(config, theme, format), folder), png)
    count++
    bytes += png.length
  }))
}
console.log(`${count} images for ${today.toDateString()}, ${(bytes / 1e6).toFixed(1)} MB`)
