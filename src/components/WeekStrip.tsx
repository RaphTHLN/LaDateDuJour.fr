import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { IconCalendar, IconNext, IconPrev } from './icons.ts'
import { dayPath, isValidIso, parseIso, shiftIso, todayIso, weekOf, MONTHS } from '../lib/date.ts'

type Variant = 'card' | 'dock'

const styles = {
  card: {
    root: 'rounded-[20px] bg-paper p-2 text-ink',
    control: 'text-muted hover:bg-raised hover:text-ink',
    hoverDay: 'group-hover:bg-raised',
    label: 'text-text-2',
    divider: 'bg-line',
  },
  dock: {
    root: 'rounded-[24px] bg-ink p-1.5 text-paper shadow-[0_8px_24px_rgba(0,0,0,0.18)] ring-1 ring-white/10',
    control: 'text-paper/60 hover:bg-white/10 hover:text-paper',
    hoverDay: 'group-hover:bg-white/10',
    label: 'text-paper/50',
    divider: 'bg-white/10',
  },
} satisfies Record<Variant, Record<string, string>>

/**
 * Sélecteur de date : la semaine en cours, semaine précédente / suivante, calendrier.
 * « card » = le bandeau de la maquette dans le hero, « dock » = la barre flottante en bas.
 */
export function WeekStrip({ date, variant = 'card' }: { date: string; variant?: Variant }) {
  const navigate = useNavigate()
  const pickerRef = useRef<HTMLInputElement>(null)
  const today = todayIso()
  const days = weekOf(date)
  const s = styles[variant]
  const dock = variant === 'dock'
  const control = `flex h-10 items-center justify-center rounded-lg transition-colors duration-150 ${s.control}`

  return (
    <div className={`inline-flex max-w-full items-center gap-0.5 sm:gap-1 ${s.root}`}>
      <Link to={dayPath(shiftIso(date, -7))} aria-label="Semaine précédente" className={`${control} w-6 sm:w-7`}>
        <IconPrev size={16} />
      </Link>

      <ol className="flex">
        {days.map((d) => {
          const active = d.iso === date
          const isToday = d.iso === today
          return (
            <li key={d.iso}>
              <Link
                to={dayPath(d.iso)}
                aria-current={active ? 'date' : undefined}
                aria-label={d.iso}
                className={`group flex w-9 flex-col items-center rounded-xl sm:w-11 ${dock ? 'gap-0.5 py-1' : 'gap-2 py-2'}`}
              >
                <span className={`text-[10px] tracking-[0.02em] uppercase ${s.label}`}>{d.label}</span>
                <span
                  className={`relative flex h-7 w-7 items-center justify-center rounded-full text-[15px] tabular-nums transition-colors duration-150 ${
                    active ? 'bg-coral text-white' : s.hoverDay
                  }`}
                >
                  {d.day}
                  {isToday && !active && <span aria-hidden className="absolute -bottom-1 h-1 w-1 rounded-full bg-coral" />}
                </span>
              </Link>
            </li>
          )
        })}
      </ol>

      <Link to={dayPath(shiftIso(date, 7))} aria-label="Semaine suivante" className={`${control} w-6 sm:w-7`}>
        <IconNext size={16} />
      </Link>

      <span aria-hidden className={`mx-1 h-8 w-px ${s.divider} ${dock ? '' : 'hidden sm:block'}`} />

      {dock && date !== today && (
        <Link to="/" className={`${control} hidden px-3 text-[15px] sm:flex`}>
          Aujourd'hui
        </Link>
      )}

      <button
        type="button"
        aria-label="Choisir une date"
        onClick={() => pickerRef.current?.showPicker?.()}
        className={`${control} relative w-10 ${dock ? 'flex' : 'hidden sm:flex'}`}
      >
        <IconCalendar size={18} />
        <input
          ref={pickerRef}
          type="date"
          tabIndex={-1}
          aria-hidden
          value={date}
          onChange={(e) => isValidIso(e.target.value) && navigate(dayPath(e.target.value))}
          className="pointer-events-none absolute inset-0 opacity-0"
        />
      </button>
    </div>
  )
}

/**
 * Dock flottant en bas de l'écran. Il apparaît quand le bandeau du hero (#semaine)
 * sort de l'écran, pour ne pas doubler le sélecteur ni couvrir « En savoir plus ».
 */
export function DateDock({ date }: { date: string }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const target = document.getElementById('semaine')
    if (!target) return setVisible(true)
    const io = new IntersectionObserver(([entry]) => setVisible(!entry.isIntersecting))
    io.observe(target)
    return () => io.disconnect()
  }, [])

  const { month, year } = parseIso(date)

  return (
    <div
      aria-hidden={!visible}
      inert={!visible}
      className={`fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 transition-[opacity,transform] duration-300 ease-[var(--ease-out)] sm:bottom-6 ${
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
      }`}
    >
      <nav aria-label={`Choisir un jour, ${MONTHS[month - 1]} ${year}`}>
        <WeekStrip date={date} variant="dock" />
      </nav>
    </div>
  )
}
