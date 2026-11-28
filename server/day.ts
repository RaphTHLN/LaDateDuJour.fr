import type { DayPayload } from '../shared/types.ts'
import { featuredEvents, featuredPeople } from '../shared/select.ts'
import { dayMonthFr, parseIso, safe, todayIso, MONTHS_FR } from './lib.ts'
import { getBirths, getCelebrations, getDeaths, getEvents } from './sections/wikipedia.ts'
import { getAnimalCrossing, getApod, getNews, getQuote, getSong, getWeatherImage } from './sections/others.ts'
import { getCommunityBirthdays, getCommunityEvents } from './sections/community.ts'

/** Assemble toutes les sections d'une journée (l'équivalent de generateDailyMessage du bot). */
export async function buildDay(date: string): Promise<DayPayload> {
  const { year, month, day } = parseIso(date)
  const isToday = date === todayIso()

  const [events, births, deaths, celebrations, news, weatherImage, apod, song] = await Promise.all([
    safe('événements', getEvents(day, month), []),
    safe('naissances', getBirths(day, month), []),
    safe('décès', getDeaths(day, month), []),
    safe('fêtes', getCelebrations(day, month), null),
    // Les actus n'ont de sens que pour aujourd'hui
    isToday ? safe('actus', getNews(), []) : Promise.resolve([]),
    safe('météo', getWeatherImage(date), null),
    safe('apod', getApod(date, isToday), null),
    safe('chanson', getSong(date), null),
  ])

  return {
    date,
    isToday,
    events,
    communityEvents: getCommunityEvents(day, month),
    births,
    communityBirthdays: getCommunityBirthdays(day, month, year),
    animalCrossing: getAnimalCrossing(day, month),
    deaths,
    celebrations,
    news,
    weatherImage,
    apod,
    song,
    quote: getQuote(date),
  }
}

/**
 * Reproduit le message Discord du bot, à coller tel quel dans un salon.
 * Même ordre et même mise en forme que les modules 1 à 9.
 */
export function discordMessage(d: DayPayload): string {
  const { year, month, day } = parseIso(d.date)
  const long = `${dayMonthFr(day, month)} ${year}`
  const parts: string[] = []

  parts.push(`# Nous sommes le ${long} !\n\n## Bon anniversaire à ceux qui sont nés un ${dayMonthFr(day, month)} ! :tada:`)

  const ev = featuredEvents(d.events)
  if (ev.length) parts.push(`### - Événements historiques :  \n\n${ev.map((e) => `**${e.year}** : ${e.text}`).join('\n\n')}`)

  if (d.communityEvents.length) {
    parts.push(d.communityEvents.map((e) => `**${e.year ?? '????'}** : ${e.text}`).join('\n'))
  }

  const people = (list: typeof d.births) =>
    featuredPeople(list).map((p) => `**${p.year}** : ${p.url ? `[${p.name}](<${p.url}>)` : p.name} ${p.description}`).join('\n\n')

  if (d.births.length) parts.push(`### - Anniversaires :  \n\n${people(d.births)}`)

  if (d.communityBirthdays.length) {
    parts.push(d.communityBirthdays
      .map((b) => `**${b.year ?? '????'}** : C'est l'anniversaire de <@${b.discordId}> ! ${b.age ? `${b.age} ans déjà !` : ''}`.trim())
      .join('\n'))
  }

  if (d.animalCrossing.length) {
    parts.push(`🎉 Sur **Animal Crossing** c'est l'anniversaire de ${d.animalCrossing.map((n) => `- ${n}`).join(', ')}`)
  }

  if (d.deaths.length) parts.push(`### - Décès : \n${people(d.deaths)}`)

  const fetes = d.celebrations?.days ?? []
  if (fetes.length) parts.push(`### - Fêtes et Journées Internationales :   \n${fetes.join('\n')}`)

  if (d.news.length) {
    parts.push(`### - Actus du jour :\n${d.news.slice(0, 5).map((n) => `- [${n.title}](<${n.url}>)`).join('\n')}`)
  }

  parts.push(`### - Sources :

Tout : [Wikipédia](<https://fr.wikipedia.org/wiki/${dayMonthFr(day, month).replace(' ', '_')}>)
Météo : [Météo Express](<https://meteo-express.com/>)
Anniversaires Animal Crossing : [Animal Crossing Wiki](<https://animalcrossing.fandom.com/wiki/Animal_Crossing_Wiki/>)

**Retrouve la date du jour sur [LaDateDuJour.fr](<${(process.env.SITE_URL ?? 'https://ladatedujour.fr').replace(/\/$/, '')}/jour/${d.date}>)**`)

  return parts.join('\n\n')
}

export { MONTHS_FR }
