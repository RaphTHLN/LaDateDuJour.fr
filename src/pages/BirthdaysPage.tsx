import { useState } from 'react'
import { Link } from 'react-router'
import { useApi } from '../lib/api.ts'
import { MONTHS, dayMonth, parseIso, todayIso } from '../lib/date.ts'
import { PageShell } from '../components/PageShell.tsx'
import { Avatar } from '../components/Nav.tsx'
import { Skeleton } from '../components/ui.tsx'

interface Row { day: number; discordId: string; name: string; avatar: string | null; year: number | null }

/** Équivalent de /anniversaire chercher. */
export default function BirthdaysPage() {
  const now = parseIso(todayIso())
  const [month, setMonth] = useState(now.month)
  const { data, loading, error } = useApi<Row[]>(`/api/anniversaires/${month}`)

  const byDay = new Map<number, Row[]>()
  for (const r of data ?? []) byDay.set(r.day, [...(byDay.get(r.day) ?? []), r])

  return (
    <PageShell title="Anniversaires de la communauté" intro="Les membres qui ont enregistré leur date, mois par mois">
      <div className="max-w-3xl">
        <div className="-mx-1 mb-8 flex flex-wrap gap-1" role="tablist" aria-label="Mois">
          {MONTHS.map((m, i) => (
            <button
              key={m}
              role="tab"
              aria-selected={month === i + 1}
              onClick={() => setMonth(i + 1)}
              className={`h-9 rounded-[10px] px-3 text-[15px] transition-colors duration-150 ${
                month === i + 1 ? 'bg-ink text-paper' : 'text-text-2 hover:bg-raised hover:text-ink'
              }`}
            >
              {m.charAt(0).toUpperCase() + m.slice(1, 4)}
              {m.length > 4 && <span className="sr-only">{m.slice(4)}</span>}
            </button>
          ))}
        </div>

        {loading ? <Skeleton lines={4} /> : error ? (
          <p role="alert" className="text-text-2">{error}</p>
        ) : byDay.size === 0 ? (
          <div className="card p-6 text-text-2">
            Personne n'a encore enregistré d'anniversaire en {MONTHS[month - 1]}.{' '}
            <Link to="/profil" className="link">Ajouter le mien</Link>
          </div>
        ) : (
          <ol className="card divide-y divide-line">
            {[...byDay.entries()].map(([day, rows]) => {
              const iso = `${now.year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
              return (
                <li key={day} className="flex gap-6 px-5 py-4">
                  <Link to={`/jour/${iso}`} className="w-24 shrink-0 pt-1.5 font-mono text-[14px] text-blue tabular-nums hover:text-ink">
                    {dayMonth(day, month)}
                  </Link>
                  <ul className="flex flex-wrap gap-x-6 gap-y-3">
                    {rows.map((r) => (
                      <li key={r.discordId} className="flex items-center gap-3">
                        <Avatar src={r.avatar} name={r.name} size={32} />
                        <span>
                          {r.name}
                          {r.year && <span className="ml-2 text-sm text-muted tabular-nums">{now.year - r.year} ans cette année</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </li>
              )
            })}
          </ol>
        )}
      </div>
    </PageShell>
  )
}
