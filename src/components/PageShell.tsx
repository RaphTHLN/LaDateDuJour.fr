import { useEffect, type ReactNode } from 'react'
import { Nav } from './Nav.tsx'
import { Footer } from './Footer.tsx'

/** Gabarit des pages secondaires : en-tête bleu court, contenu sur le papier. */
export function PageShell({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  useEffect(() => { document.title = `${title} · LaDateDuJour` }, [title])
  return (
    <>
      <header className="bg-[linear-gradient(120deg,#7b3ce7_0%,#4b33d0_45%,#2b2dc0_100%)] text-white">
        <div className="mx-auto max-w-[1440px] px-6 pt-4 pb-12 sm:px-12 lg:px-24 lg:pb-16">
          <Nav />
          <h1 className="mt-12 text-4xl font-medium tracking-[-0.02em] sm:text-5xl">{title}</h1>
          {intro && <p className="mt-3 max-w-xl text-lg text-white/75">{intro}</p>}
        </div>
      </header>
      <main className="mx-auto min-h-[50vh] w-full max-w-[1440px] px-6 py-12 sm:px-12 lg:px-24">{children}</main>
      <Footer />
    </>
  )
}
