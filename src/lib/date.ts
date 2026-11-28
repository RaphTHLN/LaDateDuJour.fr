export const TZ = 'Europe/Paris'

export const MONTHS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
]
export const WEEKDAYS_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']

export function todayIso(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date())
}

export function parseIso(iso: string) {
  const [year, month, day] = iso.split('-').map(Number)
  return { year, month, day }
}

export function isValidIso(iso: string | undefined): iso is string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const { year, month, day } = parseIso(iso)
  const d = new Date(Date.UTC(year, month - 1, day))
  return d.getUTCMonth() === month - 1 && d.getUTCDate() === day
}

const utc = (iso: string) => {
  const { year, month, day } = parseIso(iso)
  return new Date(Date.UTC(year, month - 1, day))
}
const toIso = (d: Date) => d.toISOString().slice(0, 10)

export const shiftIso = (iso: string, days: number) => {
  const d = utc(iso)
  d.setUTCDate(d.getUTCDate() + days)
  return toIso(d)
}

export const dayMonth = (day: number, month: number) => `${day === 1 ? '1er' : day} ${MONTHS[month - 1]}`

/** « Samedi 5 mai », avec l'année si ce n'est pas l'année en cours */
export function heroTitle(iso: string): { weekday: string; rest: string; year: number | null } {
  const { year, month, day } = parseIso(iso)
  const weekday = WEEKDAYS[utc(iso).getUTCDay()]
  const currentYear = parseIso(todayIso()).year
  return {
    weekday: weekday.charAt(0).toUpperCase() + weekday.slice(1),
    rest: dayMonth(day, month),
    year: year === currentYear ? null : year,
  }
}

/** Les 7 jours (lundi → dimanche) de la semaine qui contient `iso`. */
export function weekOf(iso: string) {
  const dow = (utc(iso).getUTCDay() + 6) % 7
  const monday = shiftIso(iso, -dow)
  return Array.from({ length: 7 }, (_, i) => {
    const d = shiftIso(monday, i)
    return { iso: d, label: WEEKDAYS_SHORT[i], day: parseIso(d).day }
  })
}

export const dayPath = (iso: string) => (iso === todayIso() ? '/' : `/jour/${iso}`)
