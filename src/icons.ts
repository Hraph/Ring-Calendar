import { annulus, circle, halfDisc, placeAt, rect, transform, type Matrix, type PathShape } from './geometry'

export type IconKind = 'full' | 'new' | 'summer' | 'winter' | 'equinox'

const CRATERS = [
  [-16, -20, 6], [12, -24, 4], [20, 2, 7], [-24, 8, 4], [-2, 0, 3], [4, 24, 5], [-14, 26, 3],
]

/** Icon centred on the origin, about 100 units wide. */
function icon(kind: IconKind): PathShape[] {
  if (kind === 'full' || kind === 'new') {
    const craters: PathShape = {
      type: 'path',
      gray: 0,
      commands: CRATERS.flatMap(([x, y, r]) => circle(x, y, r)),
    }
    return kind === 'full'
      ? [{ type: 'path', gray: 0, evenOdd: true, commands: annulus(0, 0, 46, 3) }, craters]
      : [{ type: 'path', gray: 0.2, commands: circle(0, 0, 47) }, craters]
  }
  const rays = Array.from({ length: 8 }, (_, i) =>
    transform(rect(-2.5, -62, 5, 18), placeAt(0, 0, (i * Math.PI) / 4)),
  ).flat()
  const shapes: PathShape[] = [
    { type: 'path', gray: 0, evenOdd: true, commands: annulus(0, 0, 32, 4) },
    { type: 'path', gray: 0, commands: rays },
  ]
  if (kind === 'winter') shapes.push({ type: 'path', gray: 0, commands: circle(0, 0, 32) })
  if (kind === 'equinox') shapes.push({ type: 'path', gray: 0, commands: halfDisc(32) })
  return shapes
}

export const iconAt = (kind: IconKind, matrix: Matrix = placeAt(0, 0)): PathShape[] =>
  icon(kind).map((shape) => ({ ...shape, commands: transform(shape.commands, matrix) }))
