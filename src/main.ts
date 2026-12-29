import '@fontsource/jost/400.css'
import '@fontsource/jost/500.css'
import './style.css'
import {
  daysInMonth, defaultConfig, LANGUAGES, MAX_YEAR, MIN_YEAR, ringYear, sanitizeConfig, toQuery, wallpaperConfig,
  wallpaperQuery, wallpaperTheme, type CalendarConfig,
} from './config'
import { loadFonts } from './fonts'
import type { Shape } from './geometry'
import { monthNames, translations, type UiKey } from './i18n'
import { iconAt, type IconKind } from './icons'
import { PAPERS, renderPdf, type Paper } from './pdf'
import { DEFAULT_FORMAT, detectFormat, PHONE_FORMATS, phoneImage } from './phone'
import { renderPng } from './png'
import { buildScene } from './scene'
import { renderShapes } from './svg'
import { unsupportedCharacters, type Fonts } from './text'

const STORAGE_KEY = 'ring-calendar'

const $ = <T extends Element = HTMLElement>(selector: string): T => document.querySelector<T>(selector)!
const form = $<HTMLFormElement>('#form')
const field = <T extends HTMLElement = HTMLSelectElement>(name: string) => form.elements.namedItem(name) as unknown as T
const paper = $<HTMLSelectElement>('#paper')
const phoneFormat = $<HTMLSelectElement>('#phone-format')

function initialConfig(): CalendarConfig {
  const base = defaultConfig(new Date(), navigator.language)
  const query = Object.fromEntries(new URLSearchParams(location.search))
  if (Object.keys(query).length) return sanitizeConfig(query, base)
  try {
    return sanitizeConfig(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') ?? {}, base)
  } catch {
    return base
  }
}

const wallpaper = wallpaperTheme(Object.fromEntries(new URLSearchParams(location.search)))
if (wallpaper) document.body.classList.add('wallpaper', wallpaper)

let config = initialConfig()
let fonts: Fonts | null = null
let scene: Shape[] = []

const ui = (key: UiKey) => translations[config.language].ui[key]

function setOptions(select: HTMLSelectElement, options: [string | number, string | number][], value: string | number) {
  select.replaceChildren(...options.map(([v, label]) => new Option(String(label), String(v))))
  select.value = String(value)
}

const formatOffset = (hours: number) => `UTC${hours < 0 ? '−' : '+'}${Math.abs(hours)}`

function linkItem(label: string, url: string): HTMLLIElement {
  const link = Object.assign(document.createElement('a'), { href: url, target: '_blank', textContent: label })
  const copy = Object.assign(document.createElement('button'), { type: 'button', textContent: ui('copy') })
  copy.setAttribute('aria-label', `${ui('copy')} (${label})`)
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(url)
      copy.textContent = ui('copied')
    } catch {
      // Clipboard refused: let the user copy it by hand.
      prompt(ui('copy'), url)
    }
  })
  const item = document.createElement('li')
  item.append(link, copy)
  return item
}

function renderWallpaperLinks() {
  const page = location.origin + location.pathname
  const themes = ['light', 'dark'] as const
  $('#computer-links').replaceChildren(...themes.map((theme) =>
    linkItem(ui(theme), `${page}?${wallpaperQuery(config, theme)}`)))
  $('#phone-links').replaceChildren(...themes.map((theme) =>
    linkItem(ui(theme), new URL(`wallpaper/${phoneImage(config, theme, PHONE_FORMATS[phoneFormat.selectedIndex])}`, page).href)))
}

/** Reflects the configuration in every control and label. */
function syncForm() {
  document.documentElement.lang = config.language
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = ui(el.dataset.i18n as UiKey)
  })
  const months = monthNames(config.language).map((name, i): [number, string] => [i + 1, name])
  setOptions(field('startMonth'), months, config.startMonth)
  setOptions(field('topMonth'), months, config.topMonth)
  const topDays = daysInMonth(config.topMonth)
  setOptions(field('topDay'), Array.from({ length: topDays }, (_, i) => [i + 1, i + 1]), config.topDay)
  setOptions(field('year'), Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, i) => [MIN_YEAR + i, MIN_YEAR + i]), config.year)
  setOptions(field('language'), LANGUAGES.map((l) => [l, translations[l].name]), config.language)
  setOptions(field('timezone'), Array.from({ length: 27 }, (_, i) => [i - 12, formatOffset(i - 12)]), config.timezone)
  for (const name of ['variant', 'zodiac', 'clockwise', 'hemisphere', 'seasonColors'] as const) field(name).value = String(config[name])
  field<HTMLInputElement>('yearless').checked = config.yearless
  const place = field<HTMLInputElement>('place')
  if (place.value !== config.place) place.value = config.place
  place.placeholder = ui('placeHint')

  field<HTMLInputElement>('progress').checked = config.progress
  field<HTMLInputElement>('color').value = config.color
  $('#color-mode-field').hidden = !config.progress
  $('#color-field').hidden = !config.progress || config.seasonColors
  const notStarted = config.progress && !config.yearless && config.year > ringYear(new Date(), config.startMonth)
  $('#progress-hint').hidden = !notStarted
  $('#progress-hint').textContent = notStarted ? ui('notStarted') : ''

  renderWallpaperLinks()

  field('year').disabled = config.yearless
  $('#start-month-field').hidden = config.yearless
  $('#timezone-field').hidden = config.yearless
  $('#zodiac-field').hidden = config.variant !== 'classic'
  $('#legend').hidden = config.yearless
  $('#preview').setAttribute('aria-label', `${ui('preview')} ${config.yearless ? '' : config.year}`.trim())
}

function renderLegend() {
  const kinds: IconKind[] = ['full', 'new']
  if (config.variant === 'minimal') kinds.push('summer', 'winter', 'equinox')
  $('#legend-list').innerHTML = kinds.map((kind) =>
    `<li><svg viewBox="-65 -65 130 130" aria-hidden="true">${renderShapes(iconAt(kind))}</svg>` +
    `${translations[config.language].events[kind]}</li>`).join('')
}

function render() {
  if (wallpaper) config = wallpaperConfig(config, new Date())
  syncForm()
  renderLegend()
  if (!fonts) return
  const missing = unsupportedCharacters(fonts.regular, config.place)
  const warning = $('#place-warning')
  warning.hidden = missing.length === 0
  warning.textContent = missing.length ? `${ui('unsupported')} ${[...new Set(missing)].join(' ')}` : ''
  scene = buildScene(config, fonts, new Date(), wallpaper === 'dark')
  const preview = $('#preview')
  preview.innerHTML = renderShapes(scene)
  preview.setAttribute('aria-busy', 'false')
}

function save() {
  history.replaceState(null, '', `?${toQuery(config)}${location.hash}`)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
  } catch {
    // Storage can be unavailable (private browsing); the URL still holds the state.
  }
}

form.addEventListener('submit', (event) => event.preventDefault())
form.addEventListener('input', (event) => {
  const target = event.target as HTMLInputElement
  if (!target.name) return
  const raw: Record<string, unknown> = {
    ...config,
    [target.name]: target.type === 'checkbox' ? target.checked : target.value,
  }
  // Keep the first day of the calendar on top when the start changes.
  if (target.name === 'startMonth') Object.assign(raw, { topMonth: target.value, topDay: 1 })
  // Show the running year, otherwise there may be nothing to colour.
  if (target.name === 'progress' && target.checked) raw.year = ringYear(new Date(), config.startMonth)
  config = sanitizeConfig(raw, config)
  render()
  save()
})

// Follow the calendar when the page stays open past midnight.
let renderedDay = new Date().toDateString()
function refreshDay() {
  const day = new Date().toDateString()
  if (day === renderedDay) return
  renderedDay = day
  if (config.progress) render()
}
setInterval(refreshDay, 60_000)
document.addEventListener('visibilitychange', refreshDay)

function download(blob: Blob, extension: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `ring-calendar${config.yearless ? '' : `-${config.year}`}${extension}`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}

const exportButtons = ['#download-pdf', '#download-png'].map((s) => $<HTMLButtonElement>(s))

async function runExport(button: HTMLButtonElement, task: () => Promise<void>) {
  const error = $('#export-error')
  error.hidden = true
  exportButtons.forEach((b) => (b.disabled = true))
  button.textContent = ui('preparing')
  // Let the browser paint the busy state before the heavy work.
  await new Promise((resolve) => setTimeout(resolve, 30))
  try {
    await task()
  } catch (cause) {
    console.error(cause)
    error.textContent = ui('exportError')
    error.hidden = false
  } finally {
    exportButtons.forEach((b) => (b.disabled = false))
    button.textContent = ui(button.dataset.i18n as UiKey)
  }
}

exportButtons[0].addEventListener('click', () => runExport(exportButtons[0], async () => {
  const size = paper.value as Paper
  const title = ['Ring Calendar', config.yearless ? '' : config.year, config.place].filter(Boolean).join(' ')
  download(new Blob([await renderPdf(scene, size, title)], { type: 'application/pdf' }), `-${size}.pdf`)
}))
exportButtons[1].addEventListener('click', () => runExport(exportButtons[1], async () => {
  download((await renderPng(scene)).blob, '.png')
}))

const phone = detectFormat(screen.width, screen.height, devicePixelRatio) ?? DEFAULT_FORMAT
setOptions(phoneFormat, PHONE_FORMATS.map(({ id, width, height, models }) =>
  [id, `${models}${id ? '' : ', Android'} (${width} × ${height})`]), phone.id)
phoneFormat.addEventListener('change', renderWallpaperLinks)

setOptions(paper, Object.entries(PAPERS).map(([name, [w, h]]) => [name, `${name} (${w} × ${h} mm)`]), 'A3')
render()
loadFonts().then((loaded) => {
  fonts = loaded
  render()
  exportButtons.forEach((b) => (b.disabled = false))
}).catch((cause) => {
  console.error(cause)
  const error = $('#load-error')
  error.textContent = ui('loadError')
  error.hidden = false
})
