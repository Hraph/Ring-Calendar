import { parseHex, seasonBlend, tint, type Season } from './color'
import type { CalendarConfig } from './config'
import { annulus, CENTER, placeAt, polar, polygon, rect, sector, transform, type Command, type Rgb, type Shape } from './geometry'
import { monthNames, translations, weekdayNames } from './i18n'
import { iconAt, type IconKind } from './icons'
import { curvedText, straightText, textWidth, type Fonts, type Run } from './text'
import { buildTimeline, dayIndex } from './timeline'

const R = {
  outer: 3700,
  dayLabelOuter: 3668,
  dayLineInner: 2350,
  monthYear: 2255,
  month: 2112,
  inner: 2000,
  zodiac: 1900,
  zodiacInner: 1800,
  icon: 3818,
  sunIcon: 3880,
  sunLabel: 3915,
}

const TAU = 2 * Math.PI
const SOLID = 0

/** Season starting when the sun enters Aries, Cancer, Libra and Capricorn (north). */
const SEASON_KEYS: Season[] = ['spring', 'summer', 'autumn', 'winter']

function dottedLine(angle: number, from: number, to: number): Command[] {
  const out: Command[] = []
  for (let r = from; r < to; r += 14) out.push(...transform(rect(-2, -r - 4, 4, 4), placeAt(CENTER, CENTER, angle)))
  return out
}

/** Drawn in white, a filled disc is bright: swapping keeps full moons bright and new moons dark. */
const DARK_ICONS: Record<IconKind, IconKind> = {
  full: 'new', new: 'full', summer: 'winter', winter: 'summer', equinox: 'equinox',
}

const toDark = (shape: Shape): Shape =>
  shape.type === 'ray'
    ? { ...shape, gray: 1 - shape.gray, background: shape.background ?? [0, 0, 0] }
    : { ...shape, gray: 1 - shape.gray }

/** `dark` draws in white, for a black background. */
export function buildScene(config: CalendarConfig, fonts: Fonts, now = new Date(), dark = false): Shape[] {
  const timeline = buildTimeline(config)
  const { total, months, days, sun, moons, top } = timeline
  const t = translations[config.language]
  const classic = config.variant === 'classic'
  const zodiac = classic && config.zodiac
  const direction = config.clockwise ? 1 : -1
  const angleOf = (at: number) => (direction * TAU * (at - top)) / total

  const shown = (kind: IconKind) => (dark ? DARK_ICONS[kind] : kind)

  const shapes: Shape[] = []
  // Glyphs of the same tone are merged to keep the output light.
  const black: Command[] = []
  const soft: Command[] = []

  const south = config.hemisphere === 'south'
  const seasonOf = (sign: number) => SEASON_KEYS[(sign / 3 + (south ? 2 : 0)) % 4]
  const ordered = [...sun].sort((a, b) => a.at - b.at)
  const quarters = ordered.filter((e) => e.sign % 3 === 0)

  const plain = parseHex(config.color)
  // Heart of each season, brought back into the ring when it falls after its end.
  const hearts = quarters.map(({ sign, at }, i) => {
    const end = i + 1 < quarters.length ? quarters[i + 1].at : quarters[0].at + total
    return { season: seasonOf(sign), at: ((at + end) / 2) % total }
  }).sort((a, b) => a.at - b.at)
  /** Colour of a day: the chosen one, or a blend between the hearts of the seasons around it. */
  const colorOf = (index: number): Rgb => {
    if (!config.seasonColors) return plain
    const position = index + 0.5
    const next = Math.max(0, hearts.findIndex((heart) => heart.at > position))
    const to = hearts[next]
    const from = hearts[(next + 3) % 4]
    const distance = (a: number, b: number) => (b - a + total) % total
    return seasonBlend(from.season, to.season, distance(from.at, position) / distance(from.at, to.at))
  }

  // Elapsed days, below everything else
  const today = config.progress ? dayIndex(timeline, now, config.yearless) : -1
  const elapsed = Math.min(total, Math.max(0, today))
  const pastColors = Array.from({ length: elapsed }, (_, i) => tint(colorOf(i), 0.35, dark))
  const todayColor = tint(colorOf(today), 0.65, dark)
  if (elapsed > 0 && !config.seasonColors) {
    shapes.push({ type: 'path', gray: 0, color: pastColors[0], commands: sector(angleOf(0), angleOf(elapsed), R.inner, R.outer) })
  } else {
    pastColors.forEach((color, i) => {
      // Each day runs under the next one, so that no gap shows between them.
      const end = Math.min(elapsed, i + 1.5)
      shapes.push({ type: 'path', gray: 0, color, commands: sector(angleOf(i), angleOf(end), R.inner, R.outer) })
    })
  }
  if (today >= 0 && today < total) {
    shapes.push({ type: 'path', gray: 0, color: todayColor, commands: sector(angleOf(today), angleOf(today + 1), R.inner, R.outer) })
    const pointer = polygon([[0, -R.outer - 10], [34, -R.outer - 66], [-34, -R.outer - 66]])
    shapes.push({
      type: 'path', gray: 0, color: colorOf(today),
      commands: transform(pointer, placeAt(CENTER, CENTER, angleOf(today + 0.5))),
    })
  }
  const backgroundOf = (index: number) => (index < elapsed ? pastColors[index] : index === today ? todayColor : undefined)

  // Rings
  shapes.push({ type: 'path', gray: 0.87, evenOdd: true, commands: annulus(CENTER, CENTER, R.outer, 8) })
  if (classic) {
    shapes.push({ type: 'path', gray: 0, evenOdd: true, commands: annulus(CENTER, CENTER, R.inner, 8) })
    if (zodiac) shapes.push({ type: 'path', gray: 0, evenOdd: true, commands: annulus(CENTER, CENTER, R.zodiacInner, 8) })
  }

  // Lines starting each day
  for (const { index, day, weekday } of days) {
    const angle = angleOf(index)
    if (day === 1) {
      const outer = index === 0 && !config.yearless ? R.outer + 170 : R.outer
      shapes.push({ type: 'ray', angle, inner: R.inner, outer, width: 7, gray: 0, solidAt: classic ? SOLID : 0.06, background: backgroundOf(index) })
    } else {
      const monday = weekday === 1
      shapes.push({
        type: 'ray', angle, inner: R.dayLineInner, outer: R.outer,
        width: monday ? 6 : 4,
        gray: classic ? (monday ? 0 : 0.1) : monday ? 0.45 : 0.7,
        solidAt: classic ? 0.5 : 0.8,
        background: backgroundOf(index),
      })
    }
  }

  // Day labels: the number always sits on the outside
  const weekdays = weekdayNames(config.language)
  const daySize = 54
  for (const { index, day, weekday, monthIndex } of days) {
    const angle = angleOf(index + 0.5)
    const weekend = weekday === 0 || weekday === 6
    const number = String(day).padStart(2, '0')
    // Without weekdays, months alternate to stay distinguishable.
    const bold = !config.yearless || monthIndex % 2 === 1
    const right = Math.sin(angle) >= 0
    const [x, y] = polar(angle, R.dayLabelOuter)
    const matrix = placeAt(x, y, right ? angle - Math.PI / 2 : angle + Math.PI / 2)
    const numberFont = bold ? fonts.monoBold : fonts.mono
    const numberWidth = textWidth(numberFont, number, daySize)
    const gap = daySize * 0.35
    const baseline = daySize * 0.36
    const put = (target: Command[], stack: typeof fonts.mono, text: string, dx: number) =>
      target.push(...transform(transform(straightText(stack, text, daySize), [1, 0, 0, 1, dx, baseline]), matrix))

    put(bold ? black : soft, numberFont, number, right ? -numberWidth : 0)
    if (weekday !== null) {
      const name = weekdays[weekday]
      const stack = weekend ? fonts.monoBold : fonts.mono
      const dx = right ? -numberWidth - gap - textWidth(stack, name, daySize) : numberWidth + gap
      put(weekend ? black : soft, stack, name, dx)
    }
  }

  /** Curved label shrunk when it would exceed the available arc. */
  const fitted = (runs: Run[], from: number, to: number, radius: number): Command[] => {
    const arc = Math.abs(angleOf(to) - angleOf(from)) * radius * 0.9
    const width = runs.reduce((sum, r) => sum + textWidth(r.stack, r.text, r.size), 0)
    const scale = Math.min(1, arc / width)
    return curvedText(runs.map((r) => ({ ...r, size: r.size * scale })), angleOf((from + to) / 2), radius)
  }

  // Months
  const names = monthNames(config.language)
  const spansTwoYears = months[0].year !== months[11].year
  for (const { month, year, start, length } of months) {
    black.push(...fitted([{ stack: fonts.medium, text: names[month], size: 165 }], start, start + length, R.month))
    if (spansTwoYears) {
      const text = String(year % 100).padStart(2, '0')
      soft.push(...curvedText([{ stack: fonts.regular, text, size: 85 }], angleOf(start + length / 2), R.monthYear))
    }
  }

  const spans = ordered.map((entry, i) => ({
    ...entry,
    end: i + 1 < ordered.length ? ordered[i + 1].at : ordered[0].at + total,
  }))

  if (zodiac) {
    for (const { sign, at, end } of spans) {
      const tick = rect(-4, -R.zodiac - 48, 8, 96)
      black.push(...transform(tick, placeAt(CENTER, CENTER, angleOf(at))))
      // U+2648 is Aries; the other signs follow.
      const symbol = String.fromCodePoint(0x2648 + sign)
      black.push(...fitted([
        { stack: fonts.symbols, text: symbol, size: 95 },
        { stack: fonts.regular, text: ` ${t.zodiac[sign]}`, size: 85 },
      ], at, end, R.zodiac))
    }
  }

  if (classic) {
    const edge = zodiac ? R.zodiacInner : R.inner
    quarters.forEach(({ sign, at }, i) => {
      const end = i + 1 < quarters.length ? quarters[i + 1].at : quarters[0].at + total
      shapes.push({ type: 'ray', angle: angleOf(at), inner: edge - 390, outer: edge, width: 12, gray: 0, solidAt: 0.6 })
      black.push(...fitted([{ stack: fonts.regular, text: t.seasons[seasonOf(sign)], size: 155 }], at, end, edge - 170))
    })
  }

  // Astronomical events
  if (!config.yearless) {
    for (const { sign, at } of quarters) {
      const angle = angleOf(at)
      const season = seasonOf(sign)
      const kind = season === 'summer' || season === 'winter' ? season : 'equinox'
      if (classic) {
        soft.push(...dottedLine(angle, R.outer + 10, R.sunLabel - 45))
        black.push(...curvedText([{ stack: fonts.regular, text: t.events[kind], size: 62 }], angle, R.sunLabel))
      } else {
        shapes.push(...iconAt(shown(kind), placeAt(...polar(angle, R.sunIcon))))
      }
    }
    for (const { kind, at } of moons) {
      const angle = angleOf(at)
      if (classic) soft.push(...dottedLine(angle, R.outer + 10, R.icon - 50))
      shapes.push(...iconAt(shown(kind), placeAt(...polar(angle, R.icon))))
    }
  }

  // Centre
  const place = config.place.trim()
  const centred = (stack: typeof fonts.mono, text: string, size: number, middle: number) => {
    const fit = Math.min(size, (size * 2900) / Math.max(1, textWidth(stack, text, size)))
    black.push(...transform(straightText(stack, text, fit), [
      1, 0, 0, 1, CENTER - textWidth(stack, text, fit) / 2, CENTER + middle + fit * 0.35,
    ]))
  }
  if (timeline.title) centred(fonts.medium, timeline.title, 580, place ? -70 : 0)
  if (place) centred(fonts.regular, place, timeline.title ? 190 : 320, timeline.title ? 310 : 0)

  shapes.push({ type: 'path', gray: 0.5, commands: soft }, { type: 'path', gray: 0, commands: black })
  return dark ? shapes.map(toDark) : shapes
}
