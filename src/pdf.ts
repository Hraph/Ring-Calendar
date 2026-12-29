import { CENTER, SIZE, type RayShape, type Shape } from './geometry'

/** Page sizes in millimetres, portrait. */
export const PAPERS = {
  A4: [210, 297],
  A3: [297, 420],
  A2: [420, 594],
  A1: [594, 841],
  A0: [841, 1189],
  Letter: [215.9, 279.4],
  Tabloid: [279.4, 431.8],
} as const

export type Paper = keyof typeof PAPERS

const MM = 72 / 25.4
/** Most desktop printers cannot print closer to the edge. */
const MARGIN_MM = 8

const n = (value: number) => String(Math.round(value * 1000) / 1000)

const latin1 = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0) & 0xff)

/** PDF text string, UTF-16BE encoded so that any title works. */
const pdfText = (text: string) =>
  `<FEFF${Array.from({ length: text.length }, (_, i) => text.charCodeAt(i).toString(16).padStart(4, '0')).join('')}>`

async function deflate(data: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const stream = new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

function shading({ inner, outer, gray, solidAt, background }: RayShape): string {
  // Black and white drawings stay in DeviceGray.
  const start = background ? background.map(n).join(' ') : '1'
  const end = background ? `${n(gray)} ${n(gray)} ${n(gray)}` : n(gray)
  const ramp = (from: string, to: string) => `<</FunctionType 2/Domain[0 1]/C0[${from}]/C1[${to}]/N 1>>`
  return `<</ShadingType 2/ColorSpace/${background ? 'DeviceRGB' : 'DeviceGray'}/Coords[0 ${-inner} 0 ${-outer}]/Function` +
    `<</FunctionType 3/Domain[0 1]/Bounds[${solidAt}]/Encode[0 1 0 1]/Functions[${ramp(start, end)}${ramp(end, end)}]>>>>`
}

/**
 * Single-page vector PDF. Text is outlined, so it prints sharp at any size.
 * Everything but the progress colour is pure DeviceGray, using black ink only.
 */
export async function renderPdf(shapes: Shape[], paper: Paper, title: string): Promise<Uint8Array<ArrayBuffer>> {
  const [width, height] = PAPERS[paper].map((mm) => mm * MM)
  const side = width - 2 * MARGIN_MM * MM
  const scale = side / SIZE
  const shadings = new Map<string, string>()

  // Scene coordinates have y pointing down, hence the vertical flip.
  const content = [`${scale.toFixed(8)} 0 0 ${(-scale).toFixed(8)} ${n((width - side) / 2)} ${n((height + side) / 2)} cm`]
  for (const shape of shapes) {
    if (shape.type === 'path') {
      content.push(shape.color ? `${shape.color.map(n).join(' ')} rg` : `${n(shape.gray)} g`)
      for (const c of shape.commands) {
        content.push(c.op === 'Z' ? 'h' : `${c.p.map(n).join(' ')} ${{ M: 'm', L: 'l', C: 'c' }[c.op]}`)
      }
      content.push(shape.evenOdd ? 'f*' : 'f')
      continue
    }
    const cos = Math.cos(shape.angle).toFixed(6)
    const sin = Math.sin(shape.angle)
    const box = `${n(-shape.width / 2)} ${n(-shape.outer)} ${n(shape.width)} ${n(shape.outer - shape.inner)} re`
    content.push(`q ${cos} ${sin.toFixed(6)} ${(-sin).toFixed(6)} ${cos} ${CENTER} ${CENTER} cm`)
    if (shape.solidAt === 0) {
      content.push(`${n(shape.gray)} g ${box} f Q`)
    } else {
      const definition = shading(shape)
      let name = shadings.get(definition)
      if (!name) shadings.set(definition, (name = `S${shadings.size}`))
      content.push(`${box} W n /${name} sh Q`)
    }
  }

  const stream = await deflate(latin1(content.join('\n')))
  const resources = `<</Shading<<${[...shadings].map(([def, name]) => `/${name} ${def}`).join('')}>>>>`
  const objects: (string | Uint8Array)[][] = [
    ['<</Type/Catalog/Pages 2 0 R>>'],
    ['<</Type/Pages/Kids[3 0 R]/Count 1>>'],
    [`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${n(width)} ${n(height)}]/Resources${resources}/Contents 4 0 R>>`],
    [`<</Length ${stream.length}/Filter/FlateDecode>>\nstream\n`, stream, '\nendstream'],
    [`<</Title${pdfText(title)}/Producer(Ring Calendar)>>`],
  ]

  const chunks: Uint8Array[] = []
  let length = 0
  const write = (part: string | Uint8Array) => {
    const bytes = typeof part === 'string' ? latin1(part) : part
    chunks.push(bytes)
    length += bytes.length
  }
  write('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')
  const offsets = objects.map((parts, i) => {
    const offset = length
    write(`${i + 1} 0 obj\n`)
    parts.forEach(write)
    write('\nendobj\n')
    return offset
  })
  const xref = length
  write(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`)
  for (const offset of offsets) write(`${String(offset).padStart(10, '0')} 00000 n \n`)
  write(`trailer\n<</Size ${objects.length + 1}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${xref}\n%%EOF\n`)

  const out = new Uint8Array(length)
  let position = 0
  for (const chunk of chunks) {
    out.set(chunk, position)
    position += chunk.length
  }
  return out
}
