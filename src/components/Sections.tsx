import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { IconBirthdays, IconWeather, IconDeaths, IconEvents, IconAnimalCrossing, IconSong, IconNews, IconPause, IconPlay, IconQuote, IconCelebrations, IconApod, IconExternal } from './icons.ts'
import type {
  Apod, Celebrations, CommunityBirthday, CommunityEvent, HistoricalEvent, NewsItem, Person, Quote, Song,
} from '../../shared/types.ts'
import { featuredEvents, featuredPeople } from '../../shared/select.ts'
import { Avatar } from './Nav.tsx'
import { RichText, Section, ShowMore, Year } from './ui.tsx'

// ---------- Événements historiques (+ événements de la communauté) ----------

export function EventsSection({ events, community }: { events: HistoricalEvent[]; community: CommunityEvent[] }) {
  const [open, setOpen] = useState(false)
  const shown = open ? events : featuredEvents(events)
  if (!events.length && !community.length) return null

  return (
    <Section id="evenements" icon={IconEvents} title="Événements historiques">
      {community.length > 0 && (
        <ol className="mb-6 space-y-3 rounded-2xl bg-violet/[0.07] p-5 ring-1 ring-violet/15">
          {community.map((e) => (
            <li key={e.id} className="flex gap-4">
              <Year className="text-violet">{e.year ?? '—'}</Year>
              <p className="text-text">
                <RichText text={e.text} />
                <span className="ml-2 text-sm text-violet">Communauté</span>
              </p>
            </li>
          ))}
        </ol>
      )}
      <ol className="space-y-4">
        {shown.map((e) => (
          <li key={`${e.year}-${e.text.slice(0, 24)}`} className="flex gap-4">
            <Year>{e.year}</Year>
            <p className="text-text">
              {e.text}
              {e.url && (
                <a href={e.url} target="_blank" rel="noreferrer" aria-label="Lire sur Wikipédia" className="ml-1.5 inline-flex align-[-2px] text-muted transition-colors duration-150 hover:text-blue">
                  <IconExternal size={14} />
                </a>
              )}
            </p>
          </li>
        ))}
      </ol>
      <ShowMore open={open} count={events.length - 5} onClick={() => setOpen(!open)} label="Voir toute la frise" />
    </Section>
  )
}

// ---------- Naissances / décès ----------

function PeopleList({ people }: { people: Person[] }) {
  return (
    <ol className="space-y-4">
      {people.map((p) => (
        <li key={`${p.year}-${p.name}`} className="flex gap-4">
          <Year>{p.year}</Year>
          <div className="flex min-w-0 flex-1 items-start gap-3">
            {p.thumbnail ? (
              <img src={p.thumbnail} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-full bg-raised object-cover object-top" />
            ) : (
              <Avatar src={null} name={p.name} size={40} />
            )}
            <p className="min-w-0 pt-0.5 leading-snug">
              {p.url ? (
                <a href={p.url} target="_blank" rel="noreferrer" className="font-medium text-text transition-colors duration-150 hover:text-blue">{p.name}</a>
              ) : (
                <span className="font-medium">{p.name}</span>
              )}
              {p.description && <span className="block text-[15px] text-text-2">{p.description}</span>}
            </p>
          </div>
        </li>
      ))}
    </ol>
  )
}

function usePeople(people: Person[]) {
  const [open, setOpen] = useState(false)
  // Déplié : les 20 plus consultés, rangés par année
  const shown = open ? featuredPeople(people, 20) : featuredPeople(people)
  return { open, toggle: () => setOpen(!open), shown, more: Math.min(people.length, 20) - 3 }
}

export function BirthsSection({
  date, births, community, animalCrossing,
}: { date: string; births: Person[]; community: CommunityBirthday[]; animalCrossing: string[] }) {
  const { open, toggle, shown, more } = usePeople(births)
  if (!births.length && !community.length && !animalCrossing.length) return null

  return (
    <Section id="anniversaires" icon={IconBirthdays} title="Anniversaires">
      {community.length > 0 && (
        <div className="mb-6 rounded-2xl bg-violet/[0.07] p-5 ring-1 ring-violet/15">
          <p className="mb-3 text-[15px] text-text-2">Dans la communauté</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-3">
            {community.map((b) => (
              <li key={b.discordId} className="flex items-center gap-3">
                <Avatar src={b.avatar} name={b.name} size={36} />
                <span className="leading-tight">
                  <span className="block font-medium">{b.name}</span>
                  {b.age !== null && <span className="text-sm text-violet tabular-nums">{b.age} ans</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <PeopleList people={shown} />
      <ShowMore open={open} count={more} onClick={toggle} label="Voir plus de naissances" />

      {animalCrossing.length > 0 && (
        <p className="mt-6 flex items-start gap-2.5 border-t border-line pt-4 text-[15px] text-text-2">
          <IconAnimalCrossing size={16} className="mt-1 shrink-0 text-muted" aria-hidden />
          <span>
            Sur Animal Crossing, c'est l'anniversaire de{' '}
            {animalCrossing.map((n, i) => (
              <span key={n}>
                {i > 0 && (i === animalCrossing.length - 1 ? ' et ' : ', ')}
                <span className="font-medium text-text">{n}</span>
              </span>
            ))}
          </span>
        </p>
      )}

      <p className="mt-4 text-[15px] text-text-2">
        Ton anniversaire tombe le {date.slice(8, 10).replace(/^0/, '')} ?{' '}
        <Link to="/profil" className="link">Ajoute-le</Link> pour apparaître ici
      </p>
    </Section>
  )
}

export function DeathsSection({ deaths }: { deaths: Person[] }) {
  const { open, toggle, shown, more } = usePeople(deaths)
  if (!deaths.length) return null
  return (
    <Section id="deces" icon={IconDeaths} title="Décès">
      <PeopleList people={shown} />
      <ShowMore open={open} count={more} onClick={toggle} label="Voir plus de décès" />
    </Section>
  )
}

// ---------- Colonne de droite ----------

export function CelebrationsSection({ c }: { c: Celebrations | null }) {
  const [allSaints, setAllSaints] = useState(false)
  if (!c || (!c.days.length && !c.religious.length && !c.saints.length && !c.sayings.length)) return null
  const saints = allSaints ? c.saints : c.saints.slice(0, 6)

  return (
    <Section id="fetes" icon={IconCelebrations} title="Fêtes et journées">
      <div className="card space-y-5 p-5">
        {c.days.length > 0 && (
          <ul className="space-y-2">
            {c.days.map((d) => <li key={d} className="text-[15px]">{d}</li>)}
          </ul>
        )}
        {c.religious.length > 0 && (
          <div>
            <p className="mb-2 text-sm text-muted">Célébrations religieuses</p>
            <ul className="space-y-2">
              {c.religious.map((d) => <li key={d} className="text-[15px] text-text-2">{d}</li>)}
            </ul>
          </div>
        )}
        {c.saints.length > 0 && (
          <div>
            <p className="mb-2 text-sm text-muted">On fête les saints</p>
            <p className="text-[15px] text-text-2">
              {saints.join(', ')}
              {c.saints.length > 6 && (
                <button type="button" onClick={() => setAllSaints(!allSaints)} className="ml-1 font-medium text-blue transition-colors duration-150 hover:text-ink">
                  {allSaints ? 'moins' : `et ${c.saints.length - 6} autres`}
                </button>
              )}
            </p>
          </div>
        )}
        {c.sayings.length > 0 && (
          <blockquote className="border-l-2 border-coral pl-4 text-[15px] text-text">
            {c.sayings[0]}
            <span className="mt-1 block text-sm text-muted">Dicton du jour</span>
          </blockquote>
        )}
      </div>
    </Section>
  )
}

export function WeatherSection({ image }: { image: string | null }) {
  if (!image) return null
  return (
    <Section id="meteo" icon={IconWeather} title="Météo du matin">
      <a href="https://meteo-express.com/" target="_blank" rel="noreferrer" className="card block overflow-hidden p-2 transition-shadow duration-150 hover:ring-ink/20">
        <img src={image} alt="Carte de France de la météo du matin" loading="lazy" className="w-full rounded-xl bg-raised" />
      </a>
    </Section>
  )
}

export function SongSection({ song }: { song: Song | null }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  if (!song) return null

  const toggle = () => {
    const a = audio.current
    if (!a) return
    if (a.paused) a.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    else { a.pause(); setPlaying(false) }
  }

  return (
    <Section id="chanson" icon={IconSong} title="La chanson du jour">
      <div className="card flex items-center gap-4 p-3">
        {song.cover && <img src={song.cover} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-[10px] object-cover" />}
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{song.title}</p>
          <p className="truncate text-[15px] text-text-2">{song.artist}</p>
          <a href={song.link} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm text-muted transition-colors duration-150 hover:text-blue">
            N° {song.rank} du Top France Deezer
          </a>
        </div>
        {song.preview && (
          <>
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Mettre l'extrait en pause" : "Écouter l'extrait"}
              className="mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-paper transition-[background-color,transform] duration-150 hover:bg-blue active:scale-[0.97]"
            >
              {playing ? <IconPause size={18} /> : <IconPlay size={18} className="ml-0.5" />}
            </button>
            <audio ref={audio} src={song.preview} preload="none" onEnded={() => setPlaying(false)} />
          </>
        )}
      </div>
    </Section>
  )
}

export function QuoteSection({ quote }: { quote: Quote }) {
  return (
    <Section id="citation" icon={IconQuote} title="Citation du jour">
      <figure className="card p-5">
        <blockquote className="text-lg leading-relaxed">« {quote.text} »</blockquote>
        <figcaption className="mt-3 text-[15px] text-text-2">{quote.author}</figcaption>
      </figure>
    </Section>
  )
}

export function NewsSection({ news }: { news: NewsItem[] }) {
  if (!news.length) return null
  const time = (iso: string | null) =>
    iso ? new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }) : ''
  return (
    <Section id="actus" icon={IconNews} title="Les actus du jour" aside={news[0].source}>
      <ul className="card divide-y divide-line">
        {news.slice(0, 5).map((n) => (
          <li key={n.url}>
            <a href={n.url} target="_blank" rel="noreferrer" className="group flex gap-4 px-5 py-3.5 transition-colors duration-150 hover:bg-raised/60">
              <span className="w-11 shrink-0 pt-0.5 font-mono text-[13px] text-muted tabular-nums">{time(n.publishedAt)}</span>
              <span className="text-[15px] leading-snug transition-colors duration-150 group-hover:text-blue">{n.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </Section>
  )
}

// ---------- L'image du jour (APOD) ----------

export function ApodSection({ apod }: { apod: Apod | null }) {
  const [open, setOpen] = useState(false)
  if (!apod) return null
  const long = (apod.explanation ?? '').length > 420
  return (
    <Section id="image-du-jour" icon={IconApod} title="L'image du jour">
      <div className="card grid gap-6 overflow-hidden p-2 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {apod.image && (
          <a href={apod.hdImage ?? apod.image} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl bg-ink">
            <img src={apod.image} alt={apod.title} loading="lazy" className="aspect-[4/3] h-full w-full object-cover" />
          </a>
        )}
        <div className="px-3 py-3 md:py-5 md:pr-6">
          <p className="text-sm text-muted">
            NASA · Astronomy Picture of the Day{apod.fallback ? ', image de la veille' : ''}
          </p>
          <h3 className="mt-1 text-2xl font-medium">{apod.title}</h3>
          {apod.credit && <p className="mt-1 text-[15px] text-text-2">{apod.credit}</p>}
          {apod.explanation && (
            <p lang="en" className={`mt-4 text-[15px] leading-relaxed text-text-2 ${!open && long ? 'line-clamp-5' : ''}`}>
              {apod.explanation}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            {long && (
              <button type="button" onClick={() => setOpen(!open)} className="text-[15px] font-medium text-blue transition-colors duration-150 hover:text-ink">
                {open ? 'Réduire' : 'Lire la suite'}
              </button>
            )}
            {apod.mediaType === 'video' && apod.videoUrl && (
              <a href={apod.videoUrl} target="_blank" rel="noreferrer" className="link text-[15px]">Voir la vidéo</a>
            )}
          </div>
        </div>
      </div>
    </Section>
  )
}
