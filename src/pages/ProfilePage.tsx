import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { IconLogout } from '../components/icons.ts'
import type { Me } from '../../shared/types.ts'
import { useMeContext } from '../main.tsx'
import { api } from '../lib/api.ts'
import { MONTHS, dayMonth, parseIso, todayIso } from '../lib/date.ts'
import { PageShell } from '../components/PageShell.tsx'
import { Avatar } from '../components/Nav.tsx'

const ERRORS: Record<string, string> = {
  connexion: 'La connexion a expiré, recommence',
  discord: "Discord n'a pas répondu, réessaie dans un instant",
}

export default function ProfilePage() {
  const { me, setMe } = useMeContext()
  const [params] = useSearchParams()
  const loginError = ERRORS[params.get('erreur') ?? '']

  return (
    <PageShell title="Mon anniversaire" intro="Enregistre ta date de naissance : le jour venu, tu apparais sur la page du jour et dans le message Discord">
      <div className="grid max-w-5xl gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div>
          {loginError && <p role="alert" className="mb-6 rounded-xl bg-coral/10 p-4 text-[15px] text-ink ring-1 ring-coral/30">{loginError}</p>}
          {me === undefined ? (
            <div className="card h-48" aria-busy />
          ) : me === null ? (
            <LoginCard />
          ) : (
            <BirthdayForm me={me} onSaved={setMe} onLogout={() => setMe(null)} />
          )}
        </div>
        <aside className="space-y-4 text-[15px] text-text-2">
          <h2 className="text-lg font-medium text-text">Ce qui est affiché</h2>
          <p>Ton pseudo et ton avatar Discord, sur la page du jour de ton anniversaire et dans la liste des <Link to="/anniversaires" className="link">anniversaires</Link>.</p>
          <p>Ton âge seulement si tu as donné ton année et coché la case. Ton année n'est jamais montrée sinon.</p>
          <p>La connexion Discord ne donne accès qu'à ton identifiant, ton pseudo et ton avatar.</p>
        </aside>
      </div>
    </PageShell>
  )
}

function LoginCard() {
  return (
    <div className="card p-6">
      <h2 className="text-xl font-medium">Connecte-toi avec Discord</h2>
      <p className="mt-2 text-[15px] text-text-2">Le même compte que sur le serveur : si tu avais déjà enregistré ton anniversaire avec la commande /anniversaire, il sera retrouvé.</p>
      <a href="/api/auth/login" className="btn mt-6 h-11 bg-[#5865f2] px-5 text-white hover:bg-[#4752c4]">
        <DiscordIcon />
        Continuer avec Discord
      </a>
    </div>
  )
}

function BirthdayForm({ me, onSaved, onLogout }: { me: Me; onSaved: (m: Me) => void; onLogout: () => void }) {
  const b = me.birthday
  const [day, setDay] = useState(b ? String(b.day) : '')
  const [month, setMonth] = useState(b ? String(b.month) : '')
  const [year, setYear] = useState(b?.year ? String(b.year) : '')
  const [showAge, setShowAge] = useState(b?.showAge ?? true)
  const [isPublic, setIsPublic] = useState(b?.isPublic ?? true)
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => setStatus(null), [day, month, year, showAge, isPublic])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const updated = await api<Me>('/api/me/birthday', {
        method: 'PUT',
        body: JSON.stringify({ day: Number(day), month: Number(month), year: year ? Number(year) : null, showAge, isPublic }),
      })
      onSaved(updated)
      setStatus({ kind: 'ok', text: `Enregistré au ${dayMonth(Number(day), Number(month))}` })
    } catch (err) {
      setStatus({ kind: 'error', text: (err as Error).message })
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!confirm('Supprimer ton anniversaire ?')) return
    const updated = await api<Me>('/api/me/birthday', { method: 'DELETE' })
    onSaved(updated)
    setDay(''); setMonth(''); setYear('')
    setStatus({ kind: 'ok', text: 'Anniversaire supprimé' })
  }

  const logout = async () => {
    await api('/api/auth/logout', { method: 'POST' })
    onLogout()
  }

  const currentYear = parseIso(todayIso()).year

  return (
    <div className="card p-6">
      <div className="flex items-center gap-3">
        <Avatar src={me.avatar} name={me.name} size={44} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-medium">{me.name}</p>
          <p className="text-sm text-muted">Connecté avec Discord</p>
        </div>
        <button type="button" onClick={logout} className="btn-secondary h-9 px-3 text-sm">
          <IconLogout size={16} />
          Se déconnecter
        </button>
      </div>

      <form onSubmit={save} className="mt-8 border-t border-line pt-6">
        <fieldset>
          <legend className="text-[15px] font-medium">Date de naissance</legend>
          <div className="mt-3 grid grid-cols-[5rem_minmax(0,1fr)_6.5rem] gap-3">
            <label className="block">
              <span className="mb-1.5 block text-sm text-text-2">Jour</span>
              <input className="input tabular-nums" inputMode="numeric" type="number" min={1} max={31} required value={day} onChange={(e) => setDay(e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm text-text-2">Mois</span>
              <select className="input" required value={month} onChange={(e) => setMonth(e.target.value)}>
                <option value="" disabled>Choisir</option>
                {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm text-text-2">Année</span>
              <input className="input tabular-nums" inputMode="numeric" type="number" min={1900} max={currentYear} placeholder="Facultatif" value={year} onChange={(e) => setYear(e.target.value)} />
            </label>
          </div>
        </fieldset>

        <div className="mt-6 space-y-3">
          <Checkbox checked={isPublic} onChange={setIsPublic} label="Apparaître sur la page du jour" />
          <Checkbox checked={showAge} onChange={setShowAge} disabled={!year} label="Afficher mon âge" />
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy} className="btn-primary h-11 px-5">Enregistrer</button>
          {b && <button type="button" onClick={remove} className="btn h-11 px-4 text-text-2 hover:bg-raised hover:text-ink">Supprimer</button>}
          {status && (
            <p role="status" className={`text-[15px] ${status.kind === 'ok' ? 'text-text-2' : 'text-[#c23a3a]'}`}>{status.text}</p>
          )}
        </div>
      </form>
    </div>
  )
}

function Checkbox({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <label className={`flex items-center gap-3 text-[15px] ${disabled ? 'opacity-50' : 'cursor-pointer'}`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="h-[18px] w-[18px] rounded accent-blue" />
      {label}
    </label>
  )
}

function DiscordIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
      <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z" />
    </svg>
  )
}
