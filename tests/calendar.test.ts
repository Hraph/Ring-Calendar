import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { nodeFonts } from '../scripts/fonts'
import { defaultConfig, LANGUAGES, ringYear, sanitizeConfig, toQuery, wallpaperConfig, wallpaperQuery, wallpaperTheme, type CalendarConfig } from '../src/config'
import { polar, SIZE } from '../src/geometry'
import { monthNames, weekdayNames } from '../src/i18n'
import { PAPERS, renderPdf, type Paper } from '../src/pdf'
import { DEFAULT_FORMAT, detectFormat, PHONE_FORMATS, phoneDrawings, phoneImage } from '../src/phone'
import { buildScene } from '../src/scene'
import { renderSvg, renderWallpaper } from '../src/svg'
import { unsupportedCharacters } from '../src/text'
import { buildTimeline, dayIndex } from '../src/timeline'

const fonts = nodeFonts()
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

describe('progress', () => {
  const index = (options: Partial<CalendarConfig>, today: Date) => {
    const config = { ...base, ...options }
    return dayIndex(buildTimeline(config), today, config.yearless)
  }
  const colors = (today: Date, options: Partial<CalendarConfig> = {}) =>
    buildScene({ ...base, progress: true, ...options }, fonts, today).filter((s) => s.type === 'path' && s.color).length

  it('locates the current day, whatever the hour', () => {
    expect(index({}, new Date(2027, 0, 1, 0, 1))).toBe(0)
    expect(index({}, new Date(2027, 11, 31, 23, 59))).toBe(364)
    expect(index({}, new Date(2026, 11, 31))).toBe(-1)
    expect(index({ startMonth: 4 }, new Date(2028, 1, 29))).toBe(334)
    expect(index({ yearless: true }, new Date(2027, 2, 1))).toBe(60)
  })

  it('finds the year of the running ring', () => {
    expect(ringYear(new Date(2027, 2, 31), 4)).toBe(2026)
    expect(ringYear(new Date(2027, 3, 1), 4)).toBe(2027)
  })

  it('colours past days, today and its pointer', () => {
    expect(colors(new Date(2026, 5, 1))).toBe(0) // not started
    expect(colors(new Date(2027, 0, 1))).toBe(2) // no past day yet
    expect(colors(new Date(2027, 5, 1))).toBe(3)
    expect(colors(new Date(2028, 5, 1))).toBe(1) // over: fully coloured
    expect(colors(new Date(2027, 5, 1), { progress: false })).toBe(0)
  })

  it('blends season colours, following the hemisphere', () => {
    const at = (index: number, options: Partial<CalendarConfig> = {}) => {
      const scene = buildScene({ ...base, progress: true, seasonColors: true, ...options }, fonts, new Date(2028, 5, 1))
      const paths = scene.filter((s) => s.type === 'path' && s.color)
      expect(paths).toHaveLength(options.yearless ? 152 + 2 : 365)
      return (paths[index] as { color: number[] }).color
    }
    const distance = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]))
    const [r, , b] = at(34) // heart of winter
    expect(b).toBeGreaterThan(r)
    expect(at(34, { hemisphere: 'south' })[0]).toBeGreaterThan(at(34, { hemisphere: 'south' })[2])
    // Smooth everywhere, including from December 31 to January 1.
    for (let i = 0; i < 365; i += 7) expect(distance(at(i), at((i + 1) % 365))).toBeLessThan(0.02)
    expect(distance(at(364), at(0))).toBeLessThan(0.02)
    at(0, { yearless: true })
  })

  it('only accepts hexadecimal colours', () => {
    expect(sanitizeConfig({ color: '#12ABef' }, base).color).toBe('#12abef')
    expect(sanitizeConfig({ color: '"/><script>' }, base).color).toBe(base.color)
  })
})

describe('wallpaper', () => {
  it('follows the running year and keeps the settings', () => {
    const query = Object.fromEntries(new URLSearchParams(wallpaperQuery({ ...base, color: '#123456', startMonth: 4 }, 'dark')))
    expect(wallpaperTheme(query)).toBe('dark')
    expect(query).not.toHaveProperty('year')
    const config = wallpaperConfig(sanitizeConfig(query, base), new Date(2030, 1, 1))
    expect(config).toMatchObject({ year: 2029, progress: true, color: '#123456', startMonth: 4 })
  })

  it('draws in white on black when dark', () => {
    const scene = buildScene(base, fonts, new Date(2027, 5, 1), true)
    expect(scene.at(-1)!.gray).toBe(1)
    expect(scene.every((s) => s.type !== 'ray' || s.background)).toBe(true)
    const svg = renderWallpaper(scene, 1000, 2000, true)
    expect(svg).toContain('fill="#000"')
    expect(svg).toContain('x="20" y="624" width="960"')
  })

  it('recognises an iPhone from its screen', () => {
    expect(detectFormat(402, 874, 3)?.models).toContain('17 Pro')
    expect(detectFormat(414, 896, 2)?.models).toBe('iPhone 11')
    expect(detectFormat(414, 896, 3)?.models).toBe('iPhone 11 Pro Max')
    expect(detectFormat(430, 932, 3)).toBe(DEFAULT_FORMAT)
    expect(detectFormat(1920, 1080, 1)).toBeUndefined()
  })

  it('draws an image for every address the site can give', () => {
    const files = phoneDrawings(new Date(2027, 5, 1)).flatMap(({ config, theme }) =>
      PHONE_FORMATS.map((format) => phoneImage(config, theme, format)))
    expect(new Set(files).size).toBe(320)
    // Address already in use on phones: it must not change.
    expect(phoneImage({ variant: 'minimal', language: 'fr', seasonColors: true }, 'dark')).toBe('phone-minimal-fr-seasons-dark.png')
    for (const variant of ['minimal', 'classic'] as const) {
      for (const language of LANGUAGES) {
        for (const seasonColors of [true, false]) {
          for (const theme of ['light', 'dark'] as const) {
            for (const format of PHONE_FORMATS) {
              expect(files).toContain(phoneImage({ variant, language, seasonColors }, theme, format))
            }
          }
        }
      }
    }
  })

  it('ignores unknown themes', () => {
    expect(wallpaperTheme({})).toBeNull()
    expect(wallpaperTheme({ wallpaper: 'x y' })).toBeNull()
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
