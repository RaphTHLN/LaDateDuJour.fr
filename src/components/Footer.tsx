import { Link } from 'react-router'
import { useSearch } from './SearchDialog.tsx'
import { dayMonth, parseIso, todayIso } from '../lib/date.ts'

export function Footer({ date = todayIso(), withDock = false }: { date?: string; withDock?: boolean }) {
  const { day, month } = parseIso(date)
  const search = useSearch()
  const wikiDay = dayMonth(day, month).replace(' ', '_')
  const sources = [
    { label: 'Wikipédia', href: `https://fr.wikipedia.org/wiki/${wikiDay}`, what: 'Événements, naissances, décès, fêtes' },
    { label: 'NASA APOD', href: 'https://apod.nasa.gov', what: "L'image du jour" },
    { label: 'Météo Express', href: 'https://meteo-express.com/', what: 'Météo du matin' },
    { label: 'Deezer', href: 'https://www.deezer.com/playlist/1109890291', what: 'Top France' },
    { label: 'Le Monde', href: 'https://www.lemonde.fr', what: 'Actus' },
    { label: 'Animal Crossing Wiki', href: 'https://animalcrossing.fandom.com/wiki/Animal_Crossing_Wiki', what: 'Anniversaires des habitants' },
  ]

  return (
    <footer className="mt-8 bg-ink text-paper">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-6 py-14 sm:px-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:px-24">
        <div>
          <img src="/logo.svg" alt="LaDateDuJour" width={170} height={22} className="h-[22px] w-auto" />
          <p className="mt-4 max-w-sm text-[15px] text-paper/65">
            La version web du bot Discord LaDateDuJour, qui publie chaque jour à minuit ce qui s'est passé à la même date dans l'histoire.
          </p>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[15px]">
            <button type="button" onClick={search.open} className="text-paper/80 transition-colors duration-150 hover:text-white">Recherche</button>
            <Link to="/anniversaires" className="text-paper/80 transition-colors duration-150 hover:text-white">Anniversaires</Link>
            <Link to="/profil" className="text-paper/80 transition-colors duration-150 hover:text-white">Mon anniversaire</Link>
            <a href="https://github.com/RaphTHLN/LaDateDuJour" target="_blank" rel="noreferrer" className="text-paper/80 transition-colors duration-150 hover:text-white">Le bot sur GitHub</a>
          </div>
        </div>
        <div>
          <p className="mb-4 text-sm text-paper/50">Sources</p>
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {sources.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noreferrer" className="group block">
                  <span className="text-[15px] text-paper transition-colors duration-150 group-hover:text-white">{s.label}</span>
                  <span className="block text-sm text-paper/50">{s.what}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className={`mx-auto max-w-[1440px] border-t border-paper/10 px-6 pt-5 text-sm text-paper/45 sm:px-12 lg:px-24 ${withDock ? 'pb-28' : 'pb-5'}`}>
        Créé par Christianf67 et RaphTHLN, selon une idée originale du{' '}
        <a href="https://discord.gg/staar" target="_blank" rel="noreferrer" className="text-paper/70 underline decoration-paper/30 underline-offset-[3px] transition-colors duration-150 hover:text-white hover:decoration-white">StaaRCord</a>
      </div>
    </footer>
  )
}
