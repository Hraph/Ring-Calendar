import type { Font } from 'opentype.js'
import { placeAt, polar, transform, type Command } from './geometry'

/** A font followed by the fallbacks covering other scripts. */
export type FontStack = Font[]

export interface Fonts {
  regular: FontStack
  medium: FontStack
  mono: FontStack
  monoBold: FontStack
  symbols: FontStack
}

interface PlacedGlyph {
  commands: Command[]
  x: number
  advance: number
}

const findFont = (stack: FontStack, char: string): Font | undefined =>
  stack.find((font) => font.charToGlyphIndex(char) > 0)

export const unsupportedCharacters = (stack: FontStack, text: string): string[] =>
  [...text.normalize('NFC')].filter((char) => !findFont(stack, char))

function glyphCommands(font: Font, char: string, size: number): Command[] {
  const out: Command[] = []
  let x = 0
  let y = 0
  for (const c of font.charToGlyph(char).getPath(0, 0, size).commands) {
    if (c.type === 'Z') {
      out.push({ op: 'Z' })
      continue
    }
    if (c.type === 'Q') {
      // Elevate quadratic curves, PDF only knows cubic ones.
      out.push({
        op: 'C',
        p: [
          x + (2 / 3) * (c.x1 - x), y + (2 / 3) * (c.y1 - y),
          c.x + (2 / 3) * (c.x1 - c.x), c.y + (2 / 3) * (c.y1 - c.y),
          c.x, c.y,
        ],
      })
    } else if (c.type === 'C') {
      out.push({ op: 'C', p: [c.x1, c.y1, c.x2, c.y2, c.x, c.y] })
    } else {
      out.push({ op: c.type, p: [c.x, c.y] })
    }
    x = c.x
    y = c.y
  }
  return out
}

function layout(stack: FontStack, text: string, size: number): { glyphs: PlacedGlyph[]; width: number } {
  const glyphs: PlacedGlyph[] = []
  let x = 0
  let previous = null as { font: Font; char: string } | null
  for (const char of text.normalize('NFC')) {
    const font = findFont(stack, char)
    if (!font) continue
    const scale = size / font.unitsPerEm
    if (previous?.font === font) {
      x += font.getKerningValue(font.charToGlyph(previous.char), font.charToGlyph(char)) * scale
    }
    const advance = (font.charToGlyph(char).advanceWidth ?? 0) * scale
    glyphs.push({ commands: glyphCommands(font, char, size), x, advance })
    x += advance
    previous = { font, char }
  }
  return { glyphs, width: x }
}

export const textWidth = (stack: FontStack, text: string, size: number): number =>
  layout(stack, text, size).width

/** Straight text starting at the origin, on the baseline. */
export function straightText(stack: FontStack, text: string, size: number): Command[] {
  return layout(stack, text, size).glyphs.flatMap((g) => transform(g.commands, [1, 0, 0, 1, g.x, 0]))
}

export interface Run {
  stack: FontStack
  text: string
  size: number
}

/**
 * Text centred on `angle`, following the ring. `radius` is the middle of the
 * capitals; in the lower half the text is flipped so it stays readable.
 */
export function curvedText(runs: Run[], angle: number, radius: number, capHeight = 0.7): Command[] {
  const flipped = Math.cos(angle) < -1e-9
  const direction = flipped ? -1 : 1
  const laid = runs.map((run) => ({ ...layout(run.stack, run.text, run.size), size: run.size }))
  let offset = -laid.reduce((sum, run) => sum + run.width, 0) / 2
  const out: Command[] = []
  for (const run of laid) {
    const baseline = radius - direction * (run.size * capHeight) / 2
    for (const glyph of run.glyphs) {
      const middle = offset + glyph.x + glyph.advance / 2
      const a = angle + (direction * middle) / radius
      const [x, y] = polar(a, baseline)
      const local = transform(glyph.commands, [1, 0, 0, 1, -glyph.advance / 2, 0])
      out.push(...transform(local, placeAt(x, y, flipped ? a + Math.PI : a)))
    }
    offset += run.width
  }
  return out
}
