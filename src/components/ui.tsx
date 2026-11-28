import { Fragment, type ReactNode } from 'react'
import type { Icon as IconType } from './icons.ts'

export function Section({
  id, icon: Icon, title, aside, children, className = '',
}: {
  id?: string
  icon: IconType
  title: string
  aside?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-titre` : undefined} className={className}>
      <div className="mb-4 flex items-center gap-2.5">
        <Icon size={18} className="text-muted" aria-hidden />
        <h2 id={id ? `${id}-titre` : undefined} className="text-xl font-medium">{title}</h2>
        {aside && <div className="ml-auto text-sm text-muted">{aside}</div>}
      </div>
      {children}
    </section>
  )
}

/** Année en mono, dans une colonne fixe : la signature de la frise. */
export function Year({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`w-14 shrink-0 font-mono text-[14px] leading-6 text-blue tabular-nums ${className}`}>{children}</span>
}

/** Markdown léger des événements de la communauté : **gras** et [lien](<url>). */
export function RichText({ text }: { text: string }) {
  const tokens = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(<?[^)>]+>?\))/g)
  return (
    <>
      {tokens.map((t, i) => {
        const bold = t.match(/^\*\*([^*]+)\*\*$/)
        if (bold) return <strong key={i} className="font-medium">{bold[1]}</strong>
        const link = t.match(/^\[([^\]]+)\]\(<?([^)>]+)>?\)$/)
        if (link && /^https?:\/\//.test(link[2])) {
          return <a key={i} href={link[2]} target="_blank" rel="noreferrer" className="link">{link[1]}</a>
        }
        return <Fragment key={i}>{t}</Fragment>
      })}
    </>
  )
}

export function Skeleton({ lines = 4 }: { lines?: number }) {
  return (
    <div className="space-y-3" aria-hidden>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="h-5 rounded-md bg-raised" style={{ width: `${90 - ((i * 17) % 35)}%` }} />
      ))}
    </div>
  )
}

export function ShowMore({ open, count, onClick, label }: { open: boolean; count: number; onClick: () => void; label: string }) {
  if (count <= 0) return null
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-4 rounded-lg text-[15px] font-medium text-blue transition-colors duration-150 hover:text-ink"
    >
      {open ? 'Réduire' : `${label} (${count} de plus)`}
    </button>
  )
}
