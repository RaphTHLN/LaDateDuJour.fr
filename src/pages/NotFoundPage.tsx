import { Link } from 'react-router'
import { PageShell } from '../components/PageShell.tsx'

export default function NotFoundPage() {
  return (
    <PageShell title="Page introuvable" intro="Cette page n'existe pas, ou plus">
      <Link to="/" className="btn-primary">Revenir à la date du jour</Link>
    </PageShell>
  )
}
