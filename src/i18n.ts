import type { Season } from './color'
import type { Language } from './config'
import type { IconKind } from './icons'

const UI_KEYS = [
  'tagline', 'intro', 'preview', 'symbols', 'variant', 'minimal', 'classic', 'year', 'yearless', 'language',
  'customize', 'layout', 'zodiacSigns', 'show', 'hide', 'startMonth', 'topDay', 'topMonth', 'direction',
  'clockwise', 'counterClockwise', 'details', 'hemisphere', 'north', 'south', 'place', 'placeHint', 'timezone',
  'paper', 'downloadPdf', 'downloadPng', 'preparing', 'exportHint', 'exportError', 'loadError', 'unsupported',
  'aboutTitle', 'about', 'progress', 'color', 'colors', 'plainColor', 'seasonColors', 'notStarted',
  'wallpaper', 'light', 'dark', 'computer', 'computerHint', 'phone', 'phoneHint', 'model', 'copy', 'copied',
] as const

export type UiKey = (typeof UI_KEYS)[number]

export interface Translation {
  name: string
  locale: string
  /** From Aries to Pisces. */
  zodiac: string[]
  seasons: Record<Season, string>
  events: Record<IconKind, string>
  ui: Record<UiKey, string>
}

export const translations: Record<Language, Translation> = {
  en: {
    name: 'English',
    locale: 'en-GB',
    zodiac: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'],
    seasons: { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' },
    events: { full: 'Full moon', new: 'New moon', summer: 'Summer solstice', winter: 'Winter solstice', equinox: 'Equinox' },
    ui: {
      tagline: 'The whole year, in a ring', intro: 'Design your circular calendar, then print it.',
      preview: 'Circular calendar preview', symbols: 'Symbols', variant: 'Style', minimal: 'Minimal', classic: 'Classic',
      year: 'Year', yearless: 'Yearless', language: 'Language', customize: 'Customise', layout: 'Layout',
      zodiacSigns: 'Zodiac signs', show: 'Show', hide: 'Hide', startMonth: 'Start month', topDay: 'Day on top',
      topMonth: 'Month on top', direction: 'Direction', clockwise: 'Clockwise', counterClockwise: 'Counterclockwise',
      details: 'Details', hemisphere: 'Hemisphere', north: 'Northern', south: 'Southern', place: 'Place or text (optional)',
      placeHint: 'Your text', timezone: 'Time zone', paper: 'Paper size', downloadPdf: 'Download PDF',
      downloadPng: 'Download PNG', preparing: 'Preparing…', exportHint: 'The PDF is vector-based: sharp at any size. A3 or larger is best for reading the days.',
      exportError: 'The export failed. Please try again.', loadError: 'The calendar could not be loaded. Please reload the page.',
      unsupported: 'Some characters cannot be drawn:', aboutTitle: 'How to read it',
      about: 'Each line marks the start of a day, heavier on Mondays and at the start of a month. New and full moons, solstices and equinoxes sit outside the ring, at their exact time in your time zone (without daylight saving).',
      progress: 'Colour elapsed days', color: 'Colour',
      colors: 'Colours', plainColor: 'Plain', seasonColors: 'Season gradient',
      notStarted: 'This calendar has not started yet: no day to colour.',
      wallpaper: 'Live wallpaper', light: 'Light version', dark: 'Dark version', computer: 'Computer',
      computerHint: 'This full-screen page uses your settings and colours one more day every day. Paste its address into Plash (Mac) or Lively Wallpaper (Windows).',
      phone: 'Phone', model: 'Model', copy: 'Copy address', copied: 'Copied',
      phoneHint: 'An image redrawn every night at the same address, in the style, language and colours chosen above (plain is always orange). An automation can apply it every morning: Shortcuts on iPhone, an automation app on Android.',
    },
  },
  es: {
    name: 'Español',
    locale: 'es-ES',
    zodiac: ['Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo', 'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis'],
    seasons: { spring: 'Primavera', summer: 'Verano', autumn: 'Otoño', winter: 'Invierno' },
    events: { full: 'Luna llena', new: 'Luna nueva', summer: 'Solsticio de verano', winter: 'Solsticio de invierno', equinox: 'Equinoccio' },
    ui: {
      tagline: 'Todo el año en un anillo', intro: 'Diseña tu calendario circular e imprímelo.',
      preview: 'Vista previa del calendario circular', symbols: 'Símbolos', variant: 'Estilo', minimal: 'Minimalista', classic: 'Clásico',
      year: 'Año', yearless: 'Sin año', language: 'Idioma', customize: 'Personalizar', layout: 'Diseño',
      zodiacSigns: 'Signos del zodiaco', show: 'Mostrar', hide: 'Ocultar', startMonth: 'Mes inicial', topDay: 'Día arriba',
      topMonth: 'Mes arriba', direction: 'Sentido', clockwise: 'Horario', counterClockwise: 'Antihorario',
      details: 'Detalles', hemisphere: 'Hemisferio', north: 'Norte', south: 'Sur', place: 'Lugar o texto (opcional)',
      placeHint: 'Tu texto', timezone: 'Zona horaria', paper: 'Tamaño del papel', downloadPdf: 'Descargar PDF',
      downloadPng: 'Descargar PNG', preparing: 'Preparando…', exportHint: 'El PDF es vectorial: nítido a cualquier tamaño. A3 o mayor es ideal para leer los días.',
      exportError: 'La exportación ha fallado. Inténtalo de nuevo.', loadError: 'No se pudo cargar el calendario. Recarga la página.',
      unsupported: 'Algunos caracteres no se pueden dibujar:', aboutTitle: 'Cómo leerlo',
      about: 'Cada línea marca el inicio de un día, más gruesa los lunes y a principios de mes. Las lunas nuevas y llenas, los solsticios y los equinoccios aparecen fuera del anillo, a su hora exacta en tu zona horaria (sin horario de verano).',
      progress: 'Colorear los días pasados', color: 'Color',
      colors: 'Colores', plainColor: 'Liso', seasonColors: 'Degradado de estaciones',
      notStarted: 'Este calendario aún no ha empezado: no hay días que colorear.',
      wallpaper: 'Fondo de pantalla dinámico', light: 'Versión clara', dark: 'Versión oscura', computer: 'Ordenador',
      computerHint: 'Esta página a pantalla completa usa tus ajustes y colorea un día más cada día. Pega su dirección en Plash (Mac) o Lively Wallpaper (Windows).',
      phone: 'Teléfono', model: 'Modelo', copy: 'Copiar dirección', copied: 'Copiada',
      phoneHint: 'Una imagen redibujada cada noche en la misma dirección, con el estilo, el idioma y los colores elegidos arriba (el color liso siempre es naranja). Una automatización puede aplicarla cada mañana: Atajos en iPhone, una app de automatización en Android.',
    },
  },
  de: {
    name: 'Deutsch',
    locale: 'de-DE',
    zodiac: ['Widder', 'Stier', 'Zwillinge', 'Krebs', 'Löwe', 'Jungfrau', 'Waage', 'Skorpion', 'Schütze', 'Steinbock', 'Wassermann', 'Fische'],
    seasons: { spring: 'Frühling', summer: 'Sommer', autumn: 'Herbst', winter: 'Winter' },
    events: { full: 'Vollmond', new: 'Neumond', summer: 'Sommersonnenwende', winter: 'Wintersonnenwende', equinox: 'Tagundnachtgleiche' },
    ui: {
      tagline: 'Das ganze Jahr in einem Ring', intro: 'Gestalte deinen Kreiskalender und drucke ihn aus.',
      preview: 'Vorschau des Kreiskalenders', symbols: 'Symbole', variant: 'Stil', minimal: 'Minimal', classic: 'Klassisch',
      year: 'Jahr', yearless: 'Ohne Jahr', language: 'Sprache', customize: 'Anpassen', layout: 'Layout',
      zodiacSigns: 'Sternzeichen', show: 'Anzeigen', hide: 'Ausblenden', startMonth: 'Startmonat', topDay: 'Tag oben',
      topMonth: 'Monat oben', direction: 'Richtung', clockwise: 'Im Uhrzeigersinn', counterClockwise: 'Gegen den Uhrzeigersinn',
      details: 'Details', hemisphere: 'Hemisphäre', north: 'Nord', south: 'Süd', place: 'Ort oder Text (optional)',
      placeHint: 'Dein Text', timezone: 'Zeitzone', paper: 'Papierformat', downloadPdf: 'PDF herunterladen',
      downloadPng: 'PNG herunterladen', preparing: 'Wird vorbereitet…', exportHint: 'Das PDF ist vektorbasiert und in jeder Größe scharf. Ab A3 sind die Tage gut lesbar.',
      exportError: 'Der Export ist fehlgeschlagen. Bitte versuche es erneut.', loadError: 'Der Kalender konnte nicht geladen werden. Bitte lade die Seite neu.',
      unsupported: 'Einige Zeichen können nicht dargestellt werden:', aboutTitle: 'So liest du ihn',
      about: 'Jede Linie markiert den Beginn eines Tages, kräftiger an Montagen und am Monatsanfang. Neu- und Vollmonde, Sonnenwenden und Tagundnachtgleichen stehen außerhalb des Rings, zur genauen Uhrzeit in deiner Zeitzone (ohne Sommerzeit).',
      progress: 'Vergangene Tage einfärben', color: 'Farbe',
      colors: 'Farben', plainColor: 'Einfarbig', seasonColors: 'Verlauf der Jahreszeiten',
      notStarted: 'Dieser Kalender hat noch nicht begonnen: keine Tage zum Einfärben.',
      wallpaper: 'Dynamisches Hintergrundbild', light: 'Helle Version', dark: 'Dunkle Version', computer: 'Computer',
      computerHint: 'Diese Vollbildseite nutzt deine Einstellungen und färbt jeden Tag einen weiteren Tag ein. Füge ihre Adresse in Plash (Mac) oder Lively Wallpaper (Windows) ein.',
      phone: 'Handy', model: 'Modell', copy: 'Adresse kopieren', copied: 'Kopiert',
      phoneHint: 'Ein Bild, das jede Nacht unter derselben Adresse neu gezeichnet wird, mit dem oben gewählten Stil, der Sprache und den Farben (einfarbig ist immer Orange). Eine Automation kann es jeden Morgen anwenden: Kurzbefehle auf dem iPhone, eine Automations-App auf Android.',
    },
  },
  fr: {
    name: 'Français',
    locale: 'fr-FR',
    zodiac: ['Bélier', 'Taureau', 'Gémeaux', 'Cancer', 'Lion', 'Vierge', 'Balance', 'Scorpion', 'Sagittaire', 'Capricorne', 'Verseau', 'Poissons'],
    seasons: { spring: 'Printemps', summer: 'Été', autumn: 'Automne', winter: 'Hiver' },
    events: { full: 'Pleine lune', new: 'Nouvelle lune', summer: 'Solstice d’été', winter: 'Solstice d’hiver', equinox: 'Équinoxe' },
    ui: {
      tagline: 'Toute l’année dans un anneau', intro: 'Composez votre calendrier circulaire, puis imprimez-le.',
      preview: 'Aperçu du calendrier circulaire', symbols: 'Symboles', variant: 'Style', minimal: 'Minimal', classic: 'Classique',
      year: 'Année', yearless: 'Sans année', language: 'Langue', customize: 'Personnaliser', layout: 'Disposition',
      zodiacSigns: 'Signes du zodiaque', show: 'Afficher', hide: 'Masquer', startMonth: 'Mois de départ', topDay: 'Jour en haut',
      topMonth: 'Mois en haut', direction: 'Sens', clockwise: 'Horaire', counterClockwise: 'Antihoraire',
      details: 'Détails', hemisphere: 'Hémisphère', north: 'Nord', south: 'Sud', place: 'Lieu ou texte (facultatif)',
      placeHint: 'Votre texte', timezone: 'Fuseau horaire', paper: 'Format du papier', downloadPdf: 'Télécharger le PDF',
      downloadPng: 'Télécharger le PNG', preparing: 'Préparation…', exportHint: 'Le PDF est vectoriel : net à toutes les tailles. Préférez l’A3 ou plus grand pour bien lire les jours.',
      exportError: 'L’export a échoué. Veuillez réessayer.', loadError: 'Le calendrier n’a pas pu être chargé. Veuillez recharger la page.',
      unsupported: 'Certains caractères ne peuvent pas être dessinés :', aboutTitle: 'Comment le lire',
      about: 'Chaque trait marque le début d’un jour, plus appuyé le lundi et en début de mois. Nouvelles et pleines lunes, solstices et équinoxes figurent hors de l’anneau, à leur heure exacte dans votre fuseau (sans heure d’été).',
      progress: 'Colorer les jours écoulés', color: 'Couleur',
      colors: 'Couleurs', plainColor: 'Unie', seasonColors: 'Dégradé des saisons',
      notStarted: 'Ce calendrier n’a pas encore commencé : aucun jour à colorer.',
      wallpaper: 'Fond d’écran dynamique', light: 'Version claire', dark: 'Version sombre', computer: 'Ordinateur',
      computerHint: 'Cette page plein écran reprend vos réglages et colorie un jour de plus chaque jour. Collez son adresse dans Plash (Mac) ou Lively Wallpaper (Windows).',
      phone: 'Téléphone', model: 'Modèle', copy: 'Copier l’adresse', copied: 'Copiée',
      phoneHint: 'Une image redessinée chaque nuit à la même adresse, avec le style, la langue et les couleurs choisis plus haut (la couleur unie est toujours orange). Une automatisation peut l’appliquer chaque matin : Raccourcis sur iPhone, une app d’automatisation sur Android.',
    },
  },
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** Names from January to December. */
export function monthNames(language: Language): string[] {
  const format = new Intl.DateTimeFormat(translations[language].locale, { month: 'long', timeZone: 'UTC' })
  return Array.from({ length: 12 }, (_, m) => capitalize(format.format(Date.UTC(2000, m, 1))))
}

/** Short names from Sunday to Saturday, three letters at most. */
export function weekdayNames(language: Language): string[] {
  const format = new Intl.DateTimeFormat(translations[language].locale, { weekday: 'short', timeZone: 'UTC' })
  // January 2, 2000 was a Sunday.
  return Array.from({ length: 7 }, (_, d) => capitalize(format.format(Date.UTC(2000, 0, 2 + d)).replace('.', '').slice(0, 3)))
}
