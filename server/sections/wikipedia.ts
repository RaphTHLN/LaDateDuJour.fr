import type { Celebrations, HistoricalEvent, Person, WikiSummary } from '../../shared/types.ts'
import { cached, dayMonthFr, fetchJson, pad2 } from '../lib.ts'

const API = 'https://fr.wikipedia.org/w/api.php'

// ---------- Événements, naissances, décès (flux "onthisday", comme wikipedia_helper.js) ----------

interface FeedPage {
  titles: { normalized: string }
  description?: string
  thumbnail?: { source: string }
  content_urls?: { desktop?: { page: string } }
}
interface FeedEntry {
  year?: number
  text: string
  pages?: FeedPage[]
}
interface Feed {
  events?: FeedEntry[]
  births?: FeedEntry[]
  deaths?: FeedEntry[]
}

function loadFeed(day: number, month: number) {
  return cached(`wiki:feed:${month}-${day}`, 24, () =>
    fetchJson<Feed>(`https://fr.wikipedia.org/api/rest_v1/feed/onthisday/all/${pad2(month)}/${pad2(day)}`, 15_000),
  )
}

const ucfirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export async function getEvents(day: number, month: number): Promise<HistoricalEvent[]> {
  const feed = await loadFeed(day, month)
  return (feed.events ?? [])
    .filter((e) => typeof e.year === 'number')
    .map((e) => ({
      year: e.year!,
      text: ucfirst(e.text.trim()),
      url: e.pages?.[0]?.content_urls?.desktop?.page ?? null,
    }))
    .sort((a, b) => a.year - b.year)
}

function toPerson(e: FeedEntry): Person | null {
  if (typeof e.year !== 'number') return null
  const comma = e.text.indexOf(',')
  const name = (comma > 0 ? e.text.slice(0, comma) : e.text).trim()
  const description = (comma > 0 ? e.text.slice(comma + 1) : '').trim().replace(/\.$/, '')
  const page = e.pages?.find((p) => name.startsWith(p.titles.normalized.split(' (')[0])) ?? e.pages?.[0]
  return {
    year: e.year,
    name,
    description,
    url: page?.content_urls?.desktop?.page ?? null,
    thumbnail: page?.thumbnail?.source ?? null,
    views: 0,
  }
}

/** Vues des 30 derniers jours, par lots de 50 titres (limite de l'API). */
async function pageViews(urls: string[]): Promise<Map<string, number>> {
  const titles = [...new Set(urls.map((u) => decodeURIComponent(u.split('/wiki/')[1] ?? '').replace(/_/g, ' ')).filter(Boolean))]
  const views = new Map<string, number>()
  const batches: string[][] = []
  for (let i = 0; i < titles.length; i += 50) batches.push(titles.slice(i, i + 50))

  await Promise.all(batches.map(async (batch) => {
    const url = `${API}?action=query&prop=pageviews&pvipdays=30&format=json&formatversion=2&redirects=1&titles=${encodeURIComponent(batch.join('|'))}`
    const res = await fetchJson<any>(url, 15_000)
    const aliases = new Map<string, string>()
    for (const n of res.query?.normalized ?? []) aliases.set(n.to, n.from)
    for (const r of res.query?.redirects ?? []) aliases.set(r.to, aliases.get(r.from) ?? r.from)
    for (const p of res.query?.pages ?? []) {
      const total = Object.values<number | null>(p.pageviews ?? {}).reduce<number>((s, v) => s + (v ?? 0), 0)
      views.set(p.title, total)
      const alias = aliases.get(p.title)
      if (alias) views.set(alias, total)
    }
  }))
  return views
}

async function rankedPeople(kind: 'births' | 'deaths', day: number, month: number): Promise<Person[]> {
  return cached(`wiki:${kind}:${month}-${day}`, 24 * 7, async () => {
    const feed = await loadFeed(day, month)
    const people = (feed[kind] ?? []).map(toPerson).filter((p): p is Person => p !== null)
    try {
      const views = await pageViews(people.map((p) => p.url).filter((u): u is string => !!u))
      for (const p of people) {
        const title = p.url ? decodeURIComponent(p.url.split('/wiki/')[1] ?? '').replace(/_/g, ' ') : ''
        p.views = views.get(title) ?? 0
      }
    } catch (err) {
      // Repli du bot : on garde l'ordre du flux, sans classement
      console.warn('[wikipedia] vues indisponibles', (err as Error).message)
    }
    return people.sort((a, b) => b.views - a.views)
  })
}

export const getBirths = (day: number, month: number) => rankedPeople('births', day, month)
export const getDeaths = (day: number, month: number) => rankedPeople('deaths', day, month)

// ---------- Fêtes, saints et dictons (page Wikipédia du jour, ex. « 28 novembre ») ----------

/** Transforme une ligne de wikitexte en texte lisible. */
export function cleanWikitext(src: string): string {
  let s = src
  s = s.replace(/<ref[^>]*\/>/g, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
  s = s.replace(/<!--[\s\S]*?-->/g, '')
  // {{Lien|…|texte=X}} / {{Lien|fr=X}} / {{s|IV}} / {{IVe siècle}} / {{date|…}}
  for (let i = 0; i < 4 && s.includes('{{'); i++) {
    s = s.replace(/\{\{([^{}]*)\}\}/g, (_m, inner: string) => {
      const parts = inner.split('|').map((p) => p.trim())
      const name = parts[0].toLowerCase()
      const named = (k: string) => parts.find((p) => p.startsWith(`${k}=`))?.slice(k.length + 1)
      if (name === 'lien') return named('texte') ?? named('fr') ?? parts[1] ?? ''
      if (/^(s|s-|siècle)$/.test(name)) return `${parts[1] ?? ''}e siècle`
      if (/^[ivxl]+e? siècle$/i.test(parts[0])) return parts[0].replace(/^([IVXL]+)e?/i, '$1e')
      if (/^[ivxl]+(er|e)$/i.test(parts[0])) return parts[0]
      if (name === 'ier siècle' || name === 'ier') return 'Ier siècle'
      if (name === 'date' || name === 'date-') return parts.slice(1).filter((p) => !p.includes('=')).join(' ')
      if (name === 'nobr' || name === 'nowrap' || name === 'lang') return parts[parts.length - 1]
      if (name === ',') return ', '
      return ''
    })
  }
  s = s.replace(/\[\[(?:Fichier|File|Image):[^\]]*\]\]/gi, '')
  s = s.replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, '$2').replace(/\[\[([^\]]*)\]\]/g, '$1')
  s = s.replace(/\[https?:\/\/\S+ ([^\]]*)\]/g, '$1')
  s = s.replace(/'''([^']+)'''/g, '$1').replace(/''([^']+)''/g, '$1').replace(/''/g, "'").replace(/<[^>]+>/g, '')
  s = s.replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').replace(/\s+([,.)])/g, '$1').replace(/(\S)([:;])(\s)/g, '$1 $2$3').replace(/\(\s+/g, '(')
  return s.trim()
}

function bullets(wikitext: string): string[] {
  return wikitext
    .split('\n')
    .filter((l) => /^\*(?!\*)/.test(l))
    .map((l) => cleanWikitext(l.replace(/^\*\s*/, '')))
    .filter((l) => l.length > 2)
}

/** Découpe le wikitexte par titres (== X ==, === Y ===…) en conservant le niveau. */
function splitSections(wikitext: string) {
  const out: { level: number; title: string; body: string }[] = []
  let current = { level: 1, title: '', body: '' }
  for (const line of wikitext.split('\n')) {
    const m = line.match(/^(={2,5})\s*(.*?)\s*\1\s*$/)
    if (m) {
      out.push(current)
      current = { level: m[1].length, title: cleanWikitext(m[2]), body: '' }
    } else {
      current.body += line + '\n'
    }
  }
  out.push(current)
  return out
}

export async function getCelebrations(day: number, month: number): Promise<Celebrations> {
  const page = dayMonthFr(day, month).replace(' ', '_')
  return cached(`wiki:fetes:${month}-${day}`, 24 * 7, async () => {
    const res = await fetchJson<any>(
      `${API}?action=parse&page=${encodeURIComponent(page)}&prop=wikitext&format=json&formatversion=2&redirects=1`,
      15_000,
    )
    const sections = splitSections(res.parse?.wikitext ?? '')
    const result: Celebrations = {
      days: [], religious: [], saints: [], sayings: [],
      source: `https://fr.wikipedia.org/wiki/${page}`,
    }
    let parent = ''
    for (const s of sections) {
      if (s.level === 2) parent = s.title
      const t = s.title.toLowerCase()
      if (s.level === 2 && t === 'célébrations') result.days.push(...bullets(s.body))
      else if (t.startsWith('célébrations religieuses')) result.religious.push(...bullets(s.body))
      else if (parent.toLowerCase() === 'célébrations' && /saint|bienheureux|catholiques|orthodoxes/.test(t)) {
        result.saints.push(...bullets(s.body))
      } else if (t === 'dictons') result.sayings.push(...bullets(s.body))
    }
    // Les saints : on ne garde que le nom (« Catherine Labouré († 1876), religieuse… » → « Catherine Labouré »)
    result.saints = [...new Set(result.saints.map((x) => x.split(/\s[(—–-]|,/)[0].trim()).filter(Boolean))]
    result.sayings = result.sayings.map((x) => x.replace(/^«\s*|\s*»\.?$/g, ''))
    return result
  })
}

// ---------- Recherche (commande /recherche du bot) ----------

export async function searchWikipedia(query: string): Promise<WikiSummary | null> {
  // On passe par la recherche pour tolérer les fautes et la casse, puis on prend le résumé.
  const search = await fetchJson<any>(
    `${API}?action=query&list=search&srlimit=1&format=json&formatversion=2&srsearch=${encodeURIComponent(query)}`,
  )
  const title: string | undefined = search.query?.search?.[0]?.title
  if (!title) return null
  const d = await fetchJson<any>(`https://fr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`)
  return {
    title: d.title,
    description: d.description ?? '',
    extract: d.extract ?? '',
    url: d.content_urls?.desktop?.page ?? `https://fr.wikipedia.org/wiki/${encodeURIComponent(title)}`,
    image: d.thumbnail?.source ?? null,
  }
}
