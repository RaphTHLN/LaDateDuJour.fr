import { Link, NavLink } from 'react-router'
import { IconBirthdays } from './icons.ts'
import { SearchButton } from './SearchDialog.tsx'
import { useMeContext } from '../main.tsx'

const links = [
  { to: '/anniversaires', label: 'Anniversaires' },
]

/** Barre du haut, posée sur le hero ou sur l'en-tête bleu des pages secondaires. */
export function Nav() {
  const { me } = useMeContext()
  return (
    <nav className="flex h-14 items-center justify-between gap-6">
      <Link to="/" aria-label="LaDateDuJour, revenir à aujourd'hui" className="-m-1 rounded-lg p-1">
        <img src="/logo.svg" alt="" width={170} height={22} className="h-[22px] w-auto" />
      </Link>
      <div className="flex items-center gap-1 text-[15px]">
        <SearchButton className="flex items-center gap-2 rounded-lg px-3 py-2 text-white/70 transition-colors duration-150 hover:text-white" />
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            className={({ isActive }) =>
              `hidden rounded-lg px-3 py-2 transition-colors duration-150 sm:block ${isActive ? 'text-white' : 'text-white/70 hover:text-white'}`
            }
          >
            {l.label}
          </NavLink>
        ))}
        <Link to="/anniversaires" aria-label="Anniversaires" className="rounded-lg p-2 text-white/80 transition-colors duration-150 hover:text-white sm:hidden">
          <IconBirthdays size={18} />
        </Link>
        {me?.isAdmin && (
          <NavLink to="/admin" className="hidden rounded-lg px-3 py-2 text-white/70 transition-colors duration-150 hover:text-white sm:block">
            Admin
          </NavLink>
        )}
        {me ? (
          <Link to="/profil" className="ml-2 flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-white transition-colors duration-150 hover:bg-white/10">
            <Avatar src={me.avatar} name={me.name} size={28} />
            <span className="hidden max-w-32 truncate sm:inline">{me.name}</span>
          </Link>
        ) : (
          <Link
            to="/profil"
            className="ml-2 inline-flex h-9 items-center rounded-[10px] bg-paper px-4 font-medium text-ink transition-colors duration-150 hover:bg-white"
          >
            Se connecter
          </Link>
        )}
      </div>
    </nav>
  )
}

export function Avatar({ src, name, size = 32 }: { src: string | null; name: string; size?: number }) {
  if (src) {
    return <img src={src} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  }
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full bg-raised font-medium text-text-2"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  )
}
