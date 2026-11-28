import { useEffect, useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { IconTrash } from '../components/icons.ts'
import type { CommunityEvent } from '../../shared/types.ts'
import { useMeContext } from '../main.tsx'
import { api } from '../lib/api.ts'
import { MONTHS, dayMonth } from '../lib/date.ts'
import { PageShell } from '../components/PageShell.tsx'
import { RichText, Year } from '../components/ui.tsx'

/** Équivalent de /events (définir, voir, supprimer). */
export default function AdminPage() {
  const { me } = useMeContext()
  const [events, setEvents] = useState<CommunityEvent[] | null>(null)
  const [form, setForm] = useState({ day: '', month: '', year: '', text: '' })
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (me?.isAdmin) api<CommunityEvent[]>('/api/admin/events').then(setEvents).catch((e) => setError(e.message))
  }, [me])

  if (me === null || (me && !me.isAdmin)) return <Navigate to="/" replace />

  const add = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      setEvents(await api('/api/admin/events', { method: 'POST', body: JSON.stringify(form) }))
      setForm({ day: '', month: '', year: '', text: '' })
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const remove = async (ev: CommunityEvent) => {
    if (!confirm(`Supprimer « ${ev.text.slice(0, 60)} » ?`)) return
    setEvents(await api(`/api/admin/events/${ev.id}`, { method: 'DELETE' }))
  }

  return (
    <PageShell title="Événements de la communauté" intro="Ils s'affichent sur la page du jour, avant les événements historiques">
      <div className="grid max-w-6xl gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <form onSubmit={add} className="card h-fit space-y-4 p-6">
          <h2 className="text-lg font-medium">Ajouter un événement</h2>
          <div className="grid grid-cols-[5rem_minmax(0,1fr)_6.5rem] gap-3">
            <label><span className="mb-1.5 block text-sm text-text-2">Jour</span>
              <input className="input" type="number" min={1} max={31} required value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} />
            </label>
            <label><span className="mb-1.5 block text-sm text-text-2">Mois</span>
              <select className="input" required value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })}>
                <option value="" disabled>Choisir</option>
                {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
            </label>
            <label><span className="mb-1.5 block text-sm text-text-2">Année</span>
              <input className="input" type="number" min={1900} max={2100} placeholder="Facultatif" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
            </label>
          </div>
          <label className="block"><span className="mb-1.5 block text-sm text-text-2">Description</span>
            <textarea className="input h-28 py-2" required value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder="Création du [serveur](<https://discord.gg/…>)" />
          </label>
          <p className="text-sm text-muted">Liens au format Discord : [texte](&lt;https://…&gt;), gras avec **texte**</p>
          {error && <p role="alert" className="text-[15px] text-[#c23a3a]">{error}</p>}
          <button type="submit" className="btn-primary">Ajouter</button>
        </form>

        <div>
          <h2 className="mb-4 text-lg font-medium">{events ? `${events.length} événements` : 'Chargement'}</h2>
          <ol className="card divide-y divide-line">
            {events?.map((ev) => (
              <li key={ev.id} className="group flex items-start gap-4 px-5 py-3.5">
                <span className="w-28 shrink-0 pt-0.5 text-[15px] text-text-2">{dayMonth(ev.day, ev.month)}</span>
                <Year>{ev.year ?? '—'}</Year>
                <p className="min-w-0 flex-1 text-[15px]"><RichText text={ev.text} /></p>
                <button type="button" onClick={() => remove(ev)} aria-label="Supprimer" className="rounded-lg p-1.5 text-muted transition-colors duration-150 hover:bg-raised hover:text-[#c23a3a]">
                  <IconTrash size={16} />
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </PageShell>
  )
}
