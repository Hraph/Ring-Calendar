import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { parse } from 'opentype.js'
import { describe, expect, it } from 'vitest'
import { defaultConfig, LANGUAGES, sanitizeConfig, toQuery, type CalendarConfig } from '../src/config'
import { polar, SIZE } from '../src/geometry'
import { monthNames, weekdayNames } from '../src/i18n'
import { PAPERS, renderPdf, type Paper } from '../src/pdf'
import { buildScene } from '../src/scene'
import { renderSvg } from '../src/svg'
import { unsupportedCharacters, type Fonts } from '../src/text'
import { buildTimeline } from '../src/timeline'

const font = (name: string) => {
  const file = readFileSync(`node_modules/@fontsource/${name}-normal.woff`)
  return parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer)
}
const fonts: Fonts = {
  regular: [font('jost/files/jost-latin-400'), font('jost/files/jost-latin-ext-400')],
  medium: [font('jost/files/jost-latin-500')],
  mono: [font('jetbrains-mono/files/jetbrains-mono-latin-400')],
  monoBold: [font('jetbrains-mono/files/jetbrains-mono-latin-700')],
  symbols: [font('noto-sans-symbols/files/noto-sans-symbols-symbols-400')],
}
const base: CalendarConfig = { ...defaultConfig(new Date(2027, 0, 1)), timezone: 0 }
const DAY = 86_400_000
const at = (iso: string, start = '2027-01-01T00:00Z') => (Date.parse(iso) - Date.parse(start)) / DAY
const MINUTES = 3 / 1440

describe('timeline', () => {
  it('covers common, leap and yearless years', () => {
    expect(buildTimeline(base).total).toBe(365)
    expect(buildTimeline({ ...base, year: 2028 }).total).toBe(366)
    expect(buildTimeline({ ...base, yearless: true }).total).toBe(366)
  })

  it('spans two years when it does not start in January', () => {
    const t = buildTimeline({ ...base, startMonth: 3, topMonth: 2, topDay: 29 })
    expect(t.title).toBe('2027/28')
    expect(t.total).toBe(366)
    expect(t.top).toBe(365)
    expect(t.sun).toHaveLength(12)
  })

  it('has correct weekdays', () => {
    expect(buildTimeline(base).days[0].weekday).toBe(5) // Friday, January 1, 2027
  })

  it('matches published 2027 astronomical times', () => {
    const { sun, moons } = buildTimeline(base)
    const entry = (sign: number) => sun.find((e) => e.sign === sign)!.at
    expect(Math.abs(entry(0) - at('2027-03-20T20:25Z'))).toBeLessThan(MINUTES)
    expect(Math.abs(entry(3) - at('2027-06-21T14:11Z'))).toBeLessThan(MINUTES)
    expect(Math.abs(moons[0].at - at('2027-01-07T20:24Z'))).toBeLessThan(MINUTES)
    expect(moons[0].kind).toBe('new')
  })

  it('shifts events with the time zone', () => {
    const utc = buildTimeline(base).moons[0].at
    expect(buildTimeline({ ...base, timezone: 6 }).moons[0].at - utc).toBeCloseTo(0.25, 6)
  })

  it('always finds 12 sun entries', () => {
    for (let year = 2020; year < 2050; year++) {
      expect(buildTimeline({ ...base, year, startMonth: (year % 12) + 1 }).sun).toHaveLength(12)
    }
  })
})

describe('config', () => {
  it('round-trips through the URL', () => {
    const config: CalendarConfig = { ...base, variant: 'classic', place: 'Été & co', clockwise: false, timezone: -5 }
    expect(sanitizeConfig(Object.fromEntries(new URLSearchParams(toQuery(config))), base)).toEqual(config)
  })

  it('rejects invalid values', () => {
    const bad = { year: '1e9', language: 'xx', topMonth: '2', topDay: '31', timezone: '', place: 'x'.repeat(99) }
    expect(sanitizeConfig(bad, base)).toEqual({ ...base, topMonth: 2, topDay: 29, place: 'x'.repeat(24) })
  })
})

describe('rendering', () => {
  it('has every glyph it needs in each language', () => {
    for (const language of LANGUAGES) {
      expect(unsupportedCharacters(fonts.medium, monthNames(language).join(''))).toEqual([])
      expect(unsupportedCharacters(fonts.mono, weekdayNames(language).join(''))).toEqual([])
    }
    expect(unsupportedCharacters(fonts.regular, '日')).toEqual(['日'])
  })

  it('goes clockwise from the top', () => {
    const [x, y] = polar(Math.PI / 2, 100)
    expect([x, y].map(Math.round)).toEqual([4100, 4000])
  })

  it('stays inside the drawing for every option', () => {
    for (const language of LANGUAGES) {
      for (const variant of ['minimal', 'classic'] as const) {
        for (const yearless of [true, false]) {
          const scene = buildScene({ ...base, language, variant, yearless, startMonth: 4, place: 'W'.repeat(24) }, fonts)
          const points = scene.flatMap((s) => (s.type === 'path' ? s.commands.flatMap((c) => (c.op === 'Z' ? [] : c.p)) : []))
          expect(points.every((p) => p >= 0 && p <= SIZE)).toBe(true)
          expect(renderSvg(scene)).not.toMatch(/NaN|undefined/)
        }
      }
    }
  })

  it('writes a well-formed PDF for each paper size', async () => {
    const scene = buildScene({ ...base, variant: 'classic' }, fonts)
    for (const paper of Object.keys(PAPERS) as Paper[]) {
      const bytes = await renderPdf(scene, paper, 'Été')
      const text = Buffer.from(bytes).toString('latin1')
      const xref = Number(/startxref\n(\d+)/.exec(text)![1])
      expect(text.slice(xref, xref + 4)).toBe('xref')
      const offsets = [...text.slice(xref).matchAll(/^(\d{10}) 00000 n/gm)].map((m) => Number(m[1]))
      offsets.forEach((offset, i) => expect(text.slice(offset)).toMatch(new RegExp(`^${i + 1} 0 obj`)))
      const start = text.indexOf('stream\n') + 7
      const length = Number(/\/Length (\d+)/.exec(text)![1])
      expect(inflateSync(bytes.slice(start, start + length)).toString()).not.toMatch(/NaN|undefined|e-/)
    }
  })
})
