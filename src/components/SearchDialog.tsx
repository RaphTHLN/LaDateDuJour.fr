import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { WikiSummary } from '../../shared/types.ts'
import { api } from '../lib/api.ts'
import { IconExternal, IconSearch } from './icons.ts'
import { Skeleton } from './ui.tsx'

/** Recherche Wikipédia (commande /recherche du bot) en fenêtre par-dessus la page. */
const SearchContext = createContext<{ open: () => void }>({ open: () => {} })
export const useSearch = () => useContext(SearchContext)

export function SearchProvider({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [state, setState] = useState<{ status: 'idle' | 'loading' | 'done' | 'error'; result: WikiSummary | null; error?: string; asked?: string }>({
    status: 'idle', result: null,
  })

  const open = useCallback(() => {
    if (dialog.current?.open) return
    dialog.current?.showModal()
    input.current?.focus()
    input.current?.select()
  }, [])

  // Raccourcis : « / » ou Ctrl+K ouvrent la recherche
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)
      if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
        e.preventDefault()
        open()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    if (!q) return
    setState({ status: 'loading', result: null, asked: q })
    try {
      const result = await api<WikiSummary | null>(`/api/recherche?q=${encodeURIComponent(q)}`)
      setState({ status: 'done', result, asked: q })
    } catch (err) {
      setState({ status: 'error', result: null, error: (err as Error).message, asked: q })
    }
  }

  return (
    <SearchContext.Provider value={{ open }}>
      {children}
      <dialog
        ref={dialog}
        aria-label="Recherche Wikipédia"
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        className="search-dialog m-auto mt-[12vh] w-[min(640px,calc(100vw-32px))] max-w-none rounded-2xl bg-card p-0 text-text shadow-[0_8px_24px_rgba(0,0,0,0.12)] ring-1 ring-line backdrop:bg-ink/40"
      >
        <form onSubmit={submit} role="search" className="flex items-center gap-3 border-b border-line px-5">
          <IconSearch size={18} className="shrink-0 text-muted" aria-hidden />
          <input
            ref={input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Chercher sur Wikipédia"
            aria-label="Sujet"
            className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
          />
          <kbd className="rounded-[6px] bg-raised px-1.5 py-0.5 font-mono text-[12px] text-muted ring-1 ring-line">Échap</kbd>
        </form>

        <div className="max-h-[60vh] overflow-y-auto p-5">
          {state.status === 'idle' && (
            <p className="text-[15px] text-muted">Une personne, un lieu, un événement : le résumé Wikipédia s'affiche ici</p>
          )}
          {state.status === 'loading' && <Skeleton lines={4} />}
          {state.status === 'error' && <p role="alert" className="text-[15px] text-text-2">{state.error}</p>}
          {state.status === 'done' && !state.result && (
            <p className="text-[15px] text-text-2">Aucun résultat pour « {state.asked} »</p>
          )}
          {state.result && (
            <article className="flex gap-5">
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-medium">{state.result.title}</h2>
                {state.result.description && <p className="mt-0.5 text-[15px] text-text-2">{state.result.description}</p>}
                <p className="mt-3 text-[15px] leading-relaxed">{state.result.extract}</p>
                <a href={state.result.url} target="_blank" rel="noreferrer" className="link mt-4 inline-flex items-center gap-1.5 text-[15px]">
                  Lire sur Wikipédia
                  <IconExternal size={14} aria-hidden />
                </a>
              </div>
              {state.result.image && (
                <img src={state.result.image} alt="" className="hidden h-28 w-28 shrink-0 rounded-xl bg-raised object-cover sm:block" />
              )}
            </article>
          )}
        </div>
      </dialog>
    </SearchContext.Provider>
  )
}

/** Bouton d'ouverture, avec le raccourci clavier en keycap. */
export function SearchButton({ className = '' }: { className?: string }) {
  const { open } = useSearch()
  return (
    <button type="button" onClick={open} aria-label="Recherche" aria-keyshortcuts="/ Control+K" className={className}>
      <IconSearch size={16} aria-hidden />
      <span className="hidden sm:inline">Recherche</span>
      <kbd className="hidden rounded-[5px] bg-white/15 px-1.5 font-mono text-[12px] leading-5 text-white/80 lg:inline">/</kbd>
    </button>
  )
}
