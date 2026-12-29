import type { Rgb } from './geometry'

export const parseHex = (hex: string): Rgb =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb

/** Mixes a colour with the paper, white or black. */
export const tint = (color: Rgb, strength: number, dark: boolean): Rgb =>
  color.map((v) => v * strength + (dark ? 0 : 1 - strength)) as Rgb

/** OKLCH to sRGB: blends in this space stay vivid instead of turning grey. */
function oklch([l, c, hue]: number[]): Rgb {
  const a = c * Math.cos((hue * Math.PI) / 180)
  const b = c * Math.sin((hue * Math.PI) / 180)
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ].map((v) => {
    const clamped = Math.min(1, Math.max(0, v))
    return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055
  }) as Rgb
}

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'

/** Lightness, chroma and hue at the heart of each season. */
const SEASONS: Record<Season, [number, number, number]> = {
  winter: [0.62, 0.13, 245],
  spring: [0.72, 0.15, 145],
  summer: [0.83, 0.16, 85],
  autumn: [0.65, 0.17, 40],
}

/** Colour on the way (0 to 1) from the heart of a season to the heart of the next one. */
export function seasonBlend(from: Season, to: Season, ratio: number): Rgb {
  const a = SEASONS[from]
  const b = SEASONS[to]
  // Shortest way around the hue circle.
  const turn = ((b[2] - a[2] + 540) % 360) - 180
  return oklch([a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio, a[2] + turn * ratio])
}
