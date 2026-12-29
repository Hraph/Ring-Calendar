import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type { Fonts } from '../src/text'

// Node cannot import the package by name: its entry point is CommonJS.
const { parse } = createRequire(import.meta.url)('opentype.js') as typeof import('opentype.js')

const font = (name: string) => {
  const file = readFileSync(new URL(`../node_modules/@fontsource/${name}-normal.woff`, import.meta.url))
  return parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer)
}

/** Same fonts as the site, read from disk. */
export const nodeFonts = (): Fonts => ({
  regular: ['latin', 'latin-ext', 'cyrillic'].map((subset) => font(`jost/files/jost-${subset}-400`)),
  medium: [font('jost/files/jost-latin-500')],
  mono: [font('jetbrains-mono/files/jetbrains-mono-latin-400')],
  monoBold: [font('jetbrains-mono/files/jetbrains-mono-latin-700')],
  symbols: [font('noto-sans-symbols/files/noto-sans-symbols-symbols-400')],
})
