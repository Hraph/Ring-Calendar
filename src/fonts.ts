import { parse } from 'opentype.js'
import jost400 from '@fontsource/jost/files/jost-latin-400-normal.woff?url'
import jost400ext from '@fontsource/jost/files/jost-latin-ext-400-normal.woff?url'
import jost400cyrillic from '@fontsource/jost/files/jost-cyrillic-400-normal.woff?url'
import jost500 from '@fontsource/jost/files/jost-latin-500-normal.woff?url'
import mono400 from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff?url'
import mono700 from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff?url'
import symbols from '@fontsource/noto-sans-symbols/files/noto-sans-symbols-symbols-400-normal.woff?url'
import type { Fonts } from './text'

async function load(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Font ${url}: HTTP ${response.status}`)
  return parse(await response.arrayBuffer())
}

export async function loadFonts(): Promise<Fonts> {
  const [regular, ext, cyrillic, medium, mono, monoBold, sym] = await Promise.all(
    [jost400, jost400ext, jost400cyrillic, jost500, mono400, mono700, symbols].map(load),
  )
  return {
    regular: [regular, ext, cyrillic],
    medium: [medium],
    mono: [mono],
    monoBold: [monoBold],
    symbols: [sym],
  }
}
