/** Side of the square drawing, in scene units (y axis pointing down). */
export const SIZE = 8000
export const CENTER = SIZE / 2

export type Command =
  | { op: 'M' | 'L'; p: [number, number] }
  | { op: 'C'; p: [number, number, number, number, number, number] }
  | { op: 'Z' }

/** Red, green and blue, from 0 to 1. */
export type Rgb = [number, number, number]

export interface PathShape {
  type: 'path'
  commands: Command[]
  /** 0 = black, 1 = white */
  gray: number
  evenOdd?: boolean
  /** Replaces `gray`. */
  color?: Rgb
}

/** Radial line fading from the background, at its inner end, to `gray`. */
export interface RayShape {
  type: 'ray'
  /** Radians, clockwise from 12 o'clock. */
  angle: number
  inner: number
  outer: number
  width: number
  gray: number
  /** Fraction of the length, from the inner end, where the full tone is reached. */
  solidAt: number
  /** Background colour, white by default. */
  background?: Rgb
}

export type Shape = PathShape | RayShape

export type Matrix = [number, number, number, number, number, number]

/** Moves the origin to (x, y), rotated by `angle` radians (clockwise on screen). */
export const placeAt = (x: number, y: number, angle = 0): Matrix => {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return [c, s, -s, c, x, y]
}

/** Point at `radius` on the ring, `angle` being clockwise from 12 o'clock. */
export const polar = (angle: number, radius: number): [number, number] => [
  CENTER + radius * Math.sin(angle),
  CENTER - radius * Math.cos(angle),
]

export function transform(commands: Command[], [a, b, c, d, e, f]: Matrix): Command[] {
  return commands.map((command) => {
    if (command.op === 'Z') return command
    const p: number[] = []
    for (let i = 0; i < command.p.length; i += 2) {
      const x = command.p[i]
      const y = command.p[i + 1]
      p.push(a * x + c * y + e, b * x + d * y + f)
    }
    return { op: command.op, p } as Command
  })
}

export function polygon(points: [number, number][]): Command[] {
  return [...points.map((p, i): Command => ({ op: i ? 'L' : 'M', p })), { op: 'Z' }]
}

export const rect = (x: number, y: number, w: number, h: number): Command[] =>
  polygon([[x, y], [x + w, y], [x + w, y + h], [x, y + h]])

/** Part of a ring between two angles. */
export function sector(from: number, to: number, inner: number, outer: number): Command[] {
  const steps = Math.max(1, Math.ceil(Math.abs(to - from) / 0.01))
  const arc = (radius: number) => Array.from({ length: steps + 1 }, (_, i) => polar(from + ((to - from) * i) / steps, radius))
  return polygon([...arc(outer), ...arc(inner).reverse()])
}

const KAPPA = 0.5522847498

export function circle(cx: number, cy: number, r: number): Command[] {
  const k = r * KAPPA
  return [
    { op: 'M', p: [cx + r, cy] },
    { op: 'C', p: [cx + r, cy + k, cx + k, cy + r, cx, cy + r] },
    { op: 'C', p: [cx - k, cy + r, cx - r, cy + k, cx - r, cy] },
    { op: 'C', p: [cx - r, cy - k, cx - k, cy - r, cx, cy - r] },
    { op: 'C', p: [cx + k, cy - r, cx + r, cy - k, cx + r, cy] },
    { op: 'Z' },
  ]
}

/** Lower half of a disc. */
export function halfDisc(r: number): Command[] {
  return [...circle(0, 0, r).slice(0, 3), { op: 'Z' }]
}

/** Outlined circle; must be filled with the even-odd rule. */
export const annulus = (cx: number, cy: number, r: number, width: number): Command[] => [
  ...circle(cx, cy, r + width / 2),
  ...circle(cx, cy, r - width / 2),
]
