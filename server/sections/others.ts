import fs from 'node:fs'
import path from 'node:path'
import type { Apod, NewsItem, Quote, Song } from '../../shared/types.ts'
import { cached, fetchJson, fetchText, pad2, parseIso, shiftIso, USER_AGENT } from '../lib.ts'

// ---------- NASA APOD (image du hero) ----------

const APOD_FIRST_DAY = '1995-06-16'

const MONTHS_EN_LOWER = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']

const stripHtml = (s: string) => decodeXml(s.replace(/<(script|style)[\s\S]*?<\/\1>/g, '')).replace(/\s+/g, ' ').trim()

/**
 * Depuis la migration d'APOD vers science.nasa.gov, l'API api.nasa.gov renvoie le logo NASA
 * au lieu de l'image. On lit donc directement l'article APOD du jour.
 */
async function scrapeApod(date: string): Promise<Apod> {
  const { year, month, day } = parseIso(date)
  let articleUrl: string | null = null

  // 1. L'ancienne URL apod.nasa.gov redirige vers l'article (pour les dates archivées)
  const legacy = await fetch(`https://apod.nasa.gov/apod/ap${String(year).slice(2)}${pad2(month)}${pad2(day)}.html`, {
    headers: { 'User-Agent': USER_AGENT }, redirect: 'follow', signal: AbortSignal.timeout(15_000),
  })
  if (legacy.ok && legacy.url.includes('/image-article/apod-')) articleUrl = legacy.url

  // 2. Sinon, recherche WordPress sur science.nasa.gov
  if (!articleUrl) {
    const label = `${year} ${MONTHS_EN_LOWER[month - 1]} ${day}`
    const results = await fetchJson<any[]>(
      `https://science.nasa.gov/wp-json/wp/v2/search?subtype=image-article&per_page=5&search=${encodeURIComponent(`APOD ${label}`)}`,
    )
    const slug = `/apod-${year}-${MONTHS_EN_LOWER[month - 1]}-${day}-`
    articleUrl = results.find((r) => typeof r.url === 'string' && r.url.includes(slug))?.url ?? null
  }
  if (!articleUrl) throw new Error(`APOD introuvable pour ${date}`)

  const page = await fetchText(articleUrl, 15_000)
  const meta = (p: string) => page.match(new RegExp(`<meta property="og:${p}" content="([^"]*)"`))?.[1]
  const title = decodeXml(meta('title') ?? '')
    .replace(/^APOD:\s*\d{4} \w+ \d{1,2}\s*[-–]\s*/, '')
    .replace(/\s*-\s*NASA Science$/, '')
  const text = stripHtml(page)
  const credit = (text.match(/(?:Image )?Credit(?: & Copyright)?:\s*(.*?)\s*(?:Authors & editors|Explanation:|$)/)?.[1] ?? '')
    .split(/\s;\s*Text:/)[0].replace(/\s+([,;.)])/g, '$1').replace(/\(\s+/g, '(').trim() || null
  const explanation = text.match(/Explanation:\s*(.*?)\s*(?:Tomorrow's picture|Authors & editors|Credit Image|$)/)?.[1] ?? null
  const image = meta('image') ?? null
  const video = page.match(/<iframe[^>]+src="(https:\/\/(?:www\.youtube\.com|player\.vimeo\.com)[^"]+)"/)?.[1] ?? null

  return {
    date,
    title,
    image,
    hdImage: image,
    mediaType: video ? 'video' : image ? 'image' : 'other',
    videoUrl: video,
    credit: credit && credit.length < 200 ? credit : null,
    pageUrl: articleUrl,
    explanation: explanation?.replace(/\s+([,;.)!?])/g, '$1').slice(0, 2000) ?? null,
    fallback: false,
  }
}

async function fetchApod(date: string): Promise<Apod> {
  const key = process.env.NASA_API_KEY || 'DEMO_KEY'
  const r = await fetchJson<any>(`https://api.nasa.gov/planetary/apod?api_key=${key}&date=${date}&thumbs=true`, 15_000)
    .catch(() => null)
  if (!r || String(r.url ?? '').includes('nasa-logo')) return scrapeApod(date)
  const isImage = r.media_type === 'image'
  const isVideo = r.media_type === 'video'
  return {
    date: r.date,
    title: r.title,
    image: isImage ? r.url : (r.thumbnail_url ?? null),
    hdImage: isImage ? (r.hdurl ?? r.url) : null,
    mediaType: isImage ? 'image' : isVideo ? 'video' : 'other',
    videoUrl: isVideo ? r.url : null,
    credit: r.copyright ? String(r.copyright).replace(/\s+/g, ' ').trim() : null,
    explanation: r.explanation ?? null,
    pageUrl: `https://apod.nasa.gov/apod/ap${date.slice(2).replace(/-/g, '')}.html`,
    fallback: false,
  }
}

export async function getApod(date: string, isToday: boolean): Promise<Apod | null> {
  if (date < APOD_FIRST_DAY) return null
  try {
    // Le jour même, l'image peut ne pas être encore publiée (fuseau américain) : cache court.
    return await cached(`apod:${date}`, isToday ? 3 : 24 * 365, () => fetchApod(date))
  } catch (err) {
    if (!isToday) throw err
    const prev = await cached(`apod:${shiftIso(date, -1)}`, 24 * 365, () => fetchApod(shiftIso(date, -1)))
    return { ...prev, fallback: true }
  }
}

// ---------- Météo (même image que le bot : meteo-express.com) ----------

export async function getWeatherImage(date: string): Promise<string | null> {
  const { year, month, day } = parseIso(date)
  const url = `https://meteo-express.com/wp-content/uploads/${year}/${pad2(month)}/${pad2(month)}-${pad2(day)}matin.png`
  return cached(`meteo:${date}`, 6, async () => {
    const res = await fetch(url, { method: 'HEAD', headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(8000) })
    return res.ok ? url : null
  })
}

// ---------- Chanson du jour : tirage dans le Top France Deezer ----------

const TOP_FRANCE = 1109890291

function hash(s: string) {
  let h = 2166136261
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}

export async function getSong(date: string): Promise<Song | null> {
  const tracks = await cached('deezer:top-france', 24, async () => {
    const r = await fetchJson<any>(`https://api.deezer.com/playlist/${TOP_FRANCE}/tracks?limit=100`)
    return (r.data ?? []).map((t: any, i: number): Song => ({
      title: t.title,
      artist: t.artist?.name ?? '',
      album: t.album?.title ?? '',
      cover: t.album?.cover_xl ?? t.album?.cover_big ?? null,
      preview: t.preview || null,
      link: t.link,
      rank: i + 1,
    }))
  })
  if (!tracks.length) return null
  // Les 50 premiers du top, choisis de façon stable pour une date donnée.
  const pool = tracks.slice(0, 50)
  return pool[hash(date) % pool.length]
}

// ---------- Actus (remplace NewsAPI : flux RSS, sans clé) ----------

const FEEDS = [
  { source: 'Le Monde', url: 'https://www.lemonde.fr/rss/une.xml' },
  { source: 'franceinfo', url: 'https://www.francetvinfo.fr/titres.rss' },
]

function decodeXml(s: string) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#039;|&apos;|&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .trim()
}

export async function getNews(): Promise<NewsItem[]> {
  return cached('news:une', 1, async () => {
    for (const feed of FEEDS) {
      try {
        const xml = await fetchText(feed.url)
        const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 6).map(([, item]) => {
          const tag = (t: string) => decodeXml(item.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1] ?? '')
          const pub = tag('pubDate')
          return {
            title: tag('title'),
            url: tag('link'),
            description: tag('description'),
            publishedAt: pub ? new Date(pub).toISOString() : null,
            source: feed.source,
          }
        }).filter((n) => n.title && n.url)
        if (items.length) return items
      } catch (err) {
        console.warn(`[actus] ${feed.source}`, (err as Error).message)
      }
    }
    throw new Error('aucun flux disponible')
  })
}

// ---------- Animal Crossing (modules/6-naissances-ac.js) ----------

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const acnh: Record<string, Record<string, string>> = JSON.parse(
  fs.readFileSync(path.resolve('data/acnh.json'), 'utf-8'),
)

export function getAnimalCrossing(day: number, month: number): string[] {
  const m = acnh[MONTHS_EN[month - 1]] ?? {}
  // Le bot cherchait "05" alors que le fichier utilise "5" : les jours 1 à 9 n'étaient jamais trouvés.
  const v = m[String(day)] ?? m[pad2(day)]
  return v ? v.split(' et ').map((n) => n.trim()) : []
}

// ---------- Citation du jour (commande /citation du bot) ----------

const QUOTES: Quote[] = [
  { text: "La vraie sagesse est de connaître l'étendue de son ignorance.", author: 'Socrate' },
  { text: 'Le futur appartient à ceux qui croient en la beauté de leurs rêves.', author: 'Eleanor Roosevelt' },
  { text: "La seule façon de faire du grand travail est d'aimer ce que vous faites.", author: 'Steve Jobs' },
  { text: 'The design is how it works.', author: 'Steve Jobs' },
  { text: 'Le code est la poésie écrite en machine.', author: 'Anonyme' },
  { text: 'Le meilleur moment pour planter un arbre était il y a 20 ans. Le deuxième meilleur moment est maintenant.', author: 'Proverbe chinois' },
  { text: "On ne peut pas aider quelqu'un si on ne l'écoute pas.", author: 'Robert Nozick' },
  { text: "Le secret de l'avancement est de commencer.", author: 'Mark Twain' },
  { text: "La persévérance n'est pas une course longue. C'est beaucoup de petites courses les unes après les autres.", author: 'Walter Elliot' },
  { text: "Le succès n'est pas final, l'échec n'est pas fatal : seul le courage de continuer compte.", author: 'Winston Churchill' },
  { text: 'Dans une minute, il y a 60 secondes. Utilisez-les.', author: 'Benjamin Franklin' },
  { text: 'Vous ne pouvez pas construire une réputation sur ce que vous allez faire.', author: 'Henry Ford' },
]

export function getQuote(date: string): Quote {
  const { year, month, day } = parseIso(date)
  const dayOfYear = Math.round((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 0)) / 86400000)
  return QUOTES[dayOfYear % QUOTES.length]
}
