import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { IconCheck, IconCopy } from '../components/icons.ts'
import type { DayPayload } from '../../shared/types.ts'
import { api, useApi } from '../lib/api.ts'
import { dayMonth, heroTitle, isValidIso, parseIso, todayIso } from '../lib/date.ts'
import { Hero } from '../components/Hero.tsx'
import {
  ApodSection, BirthsSection, CelebrationsSection, DeathsSection, EventsSection, NewsSection, QuoteSection,
  SongSection, WeatherSection,
} from '../components/Sections.tsx'
import { Skeleton } from '../components/ui.tsx'
import { Footer } from '../components/Footer.tsx'
import { DateDock } from '../components/WeekStrip.tsx'

export default function DayPage() {
  const params = useParams()
  const date = params.date ?? todayIso()
  const valid = isValidIso(date)
  const { data, error, loading } = useApi<DayPayload>(valid ? `/api/day/${date}` : null)

  useEffect(() => {
    if (!valid) return
    const t = heroTitle(date)
    document.title = `${t.weekday} ${t.rest} ${parseIso(date).year} · LaDateDuJour`
  }, [date, valid])

  if (!valid) return <Navigate to="/" replace />
  if (params.date === todayIso()) return <Navigate to="/" replace />

  const { day, month } = parseIso(date)
  const current = data?.date === date ? data : null

  return (
    <>
      <Hero date={date} apod={current?.apod} />

      <main id="contenu" className="mx-auto w-full max-w-[1440px] scroll-mt-4 px-6 py-12 sm:px-12 lg:px-24 lg:py-16">
        <div className="mb-12 flex flex-col gap-6 border-b border-line pb-10 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-text-2">La date du jour</p>
            <p className="mt-1 max-w-2xl text-3xl leading-tight font-medium tracking-[-0.01em] text-balance sm:text-4xl">
              Bon anniversaire à ceux qui sont nés un {dayMonth(day, month)}
            </p>
          </div>
          <CopyDiscordButton date={date} disabled={!current} />
        </div>

        {error && (
          <p role="alert" className="card mb-10 p-5 text-text-2">
            Impossible de charger cette journée pour le moment. {error}
          </p>
        )}

        {loading && !current ? (
          <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
            <Skeleton lines={8} />
            <Skeleton lines={5} />
          </div>
        ) : current && (
          <div className="rise space-y-16">
            <div className="grid gap-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
              <div className="space-y-14">
                <EventsSection events={current.events} community={current.communityEvents} />
                <BirthsSection
                  date={date}
                  births={current.births}
                  community={current.communityBirthdays}
                  animalCrossing={current.animalCrossing}
                />
                <DeathsSection deaths={current.deaths} />
                <CelebrationsSection c={current.celebrations} />
              </div>
              <aside className="space-y-12">
                <NewsSection news={current.news} />
                <WeatherSection image={current.weatherImage} />
                <SongSection song={current.song} />
                <QuoteSection quote={current.quote} />
              </aside>
            </div>
            <ApodSection apod={current.apod} />
          </div>
        )}
      </main>

      <Footer date={date} withDock />
      <DateDock date={date} />
    </>
  )
}

/** Équivalent du message envoyé par le bot : à coller dans un salon Discord. */
function CopyDiscordButton({ date, disabled }: { date: string; disabled: boolean }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')

  useEffect(() => setState('idle'), [date])

  const copy = async () => {
    setState('busy')
    try {
      const text = await api<string>(`/api/day/${date}/discord`)
      await navigator.clipboard.writeText(text)
      setState('done')
      setTimeout(() => setState('idle'), 2400)
    } catch {
      setState('error')
    }
  }

  return (
    <div className="flex flex-col items-start gap-2 md:items-end">
      <button type="button" onClick={copy} disabled={disabled || state === 'busy'} className="btn-primary h-11 px-5">
        {state === 'done' ? <IconCheck size={18} /> : <IconCopy size={18} />}
        {state === 'done' ? 'Message copié' : 'Copier le message Discord'}
      </button>
      <p className="text-sm text-muted">
        {state === 'error' ? "La copie n'a pas marché, réessaie" : 'Le même message que le bot, prêt à coller'}
      </p>
    </div>
  )
}
