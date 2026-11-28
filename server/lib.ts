import { db } from './db.ts'

export const USER_AGENT = 'LaDateDuJour-Web/1.0 (+https://ladatedujour.fr)'

export async function fetchJson<T = any>(url: string, timeoutMs = 10_000): Promise<T> {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} — ${url}`)
  return res.json() as Promise<T>
}

export async function fetchText(url: string, timeoutMs = 10_000): Promise<string> {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} — ${url}`)
  return res.text()
}

const HOUR = 3600_000

/**
 * Cache SQLite, comme cache_manager.js du bot. `ttlHours` = durée de validité.
 * En cas d'erreur de la source, on renvoie la dernière valeur connue même périmée.
 */
export async function cached<T>(key: string, ttlHours: number, load: () => Promise<T>): Promise<T> {
  const row = db.prepare('SELECT data, created_at FROM cache WHERE key = ?').get(key) as
    | { data: string; created_at: number }
    | undefined

  if (row && Date.now() - row.created_at < ttlHours * HOUR) {
    return JSON.parse(row.data) as T
  }

  try {
    const value = await load()
    db.prepare('INSERT OR REPLACE INTO cache (key, data, created_at) VALUES (?, ?, ?)')
      .run(key, JSON.stringify(value), Date.now())
    return value
  } catch (err) {
    if (row) {
      console.warn(`[cache] ${key} : source en erreur, valeur périmée utilisée`, (err as Error).message)
      return JSON.parse(row.data) as T
    }
    throw err
  }
}

/** Promesse qui ne rejette jamais : log l'erreur et renvoie `fallback`. */
export async function safe<T>(label: string, p: Promise<T>, fallback: T): Promise<T> {
  try {
    return await p
  } catch (err) {
    console.error(`[${label}]`, (err as Error).message)
    return fallback
  }
}

// ---------- Dates (fuseau Europe/Paris, comme le bot) ----------

export const TZ = 'Europe/Paris'

export function todayIso(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date())
}

export function parseIso(iso: string) {
  const [year, month, day] = iso.split('-').map(Number)
  return { year, month, day }
}

export function isValidIso(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const { year, month, day } = parseIso(iso)
  const d = new Date(Date.UTC(year, month - 1, day))
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day
}

export function shiftIso(iso: string, days: number): string {
  const { year, month, day } = parseIso(iso)
  const d = new Date(Date.UTC(year, month - 1, day + days))
  return d.toISOString().slice(0, 10)
}

export const MONTHS_FR = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
]

export function dayMonthFr(day: number, month: number): string {
  return `${day === 1 ? '1er' : day} ${MONTHS_FR[month - 1]}`
}

export function pad2(n: number) {
  return String(n).padStart(2, '0')
}
