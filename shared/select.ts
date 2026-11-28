import type { HistoricalEvent, Person } from './types.ts'

/**
 * Même sélection que le bot (modules/2-evenements-historiques.js) :
 * les N événements les plus récents, affichés du plus ancien au plus récent.
 */
export function featuredEvents(events: HistoricalEvent[], n = 5): HistoricalEvent[] {
  return [...events]
    .sort((a, b) => b.year - a.year)
    .slice(0, n)
    .sort((a, b) => a.year - b.year)
}

/**
 * Même sélection que le bot (modules/4-naissances.js, 7-deces.js) :
 * les N personnes les plus populaires, affichées par année.
 * La popularité vient des vues Wikipédia (au lieu du score IA / nombre de mots).
 */
export function featuredPeople(people: Person[], n = 3): Person[] {
  return [...people]
    .sort((a, b) => b.views - a.views)
    .slice(0, n)
    .sort((a, b) => a.year - b.year)
}
