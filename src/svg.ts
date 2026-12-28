import { CENTER, SIZE, type Command, type PathShape, type RayShape, type Shape } from './geometry'

const n = (value: number) => String(Math.round(value * 10) / 10)

const pathData = (commands: Command[]) =>
  commands.map((c) => (c.op === 'Z' ? 'Z' : c.op + c.p.map(n).join(' '))).join('')

const color = (gray: number) => {
  const v = Math.round(gray * 255)
  return `rgb(${v},${v},${v})`
}

const renderPath = (shape: PathShape) =>
  `<path fill="${color(shape.gray)}"${shape.evenOdd ? ' fill-rule="evenodd"' : ''} d="${pathData(shape.commands)}"/>`

/** Inner SVG markup of a scene. `prefix` keeps gradient ids unique in the page. */
export function renderShapes(shapes: Shape[], prefix = 'ray'): string {
  const gradients = new Map<string, string>()
  const fillOf = ({ gray, solidAt }: RayShape) => {
    if (solidAt === 0) return color(gray)
    const key = `${gray}/${solidAt}`
    let id = gradients.get(key)
    if (!id) gradients.set(key, (id = `${prefix}${gradients.size}`))
    return `url(#${id})`
  }
  const body = shapes.map((shape) => {
    if (shape.type === 'path') return renderPath(shape)
    const degrees = ((shape.angle * 180) / Math.PI).toFixed(4)
    return `<rect x="${-shape.width / 2}" y="${-shape.outer}" width="${shape.width}" height="${shape.outer - shape.inner}"` +
      ` fill="${fillOf(shape)}" transform="translate(${CENTER} ${CENTER}) rotate(${degrees})"/>`
  }).join('')
  const defs = [...gradients].map(([key, id]) => {
    const [gray, solidAt] = key.split('/').map(Number)
    return `<linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff"/>` +
      `<stop offset="${solidAt}" stop-color="${color(gray)}"/></linearGradient>`
  }).join('')
  return `<defs>${defs}</defs>${body}`
}

export const renderSvg = (shapes: Shape[], pixels: number = SIZE): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${pixels}" height="${pixels}" viewBox="0 0 ${SIZE} ${SIZE}">` +
  `<rect width="${SIZE}" height="${SIZE}" fill="#fff"/>${renderShapes(shapes)}</svg>`
