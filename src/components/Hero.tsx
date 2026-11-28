import { IconArrowDown } from './icons.ts'
import type { Apod } from '../../shared/types.ts'
import { heroTitle } from '../lib/date.ts'
import { Nav } from './Nav.tsx'
import { WeekStrip } from './WeekStrip.tsx'

/**
 * Hero de la maquette Figma (_CLAUDE/Frame 5000.png) : l'image NASA du jour en plein cadre,
 * teintée bleu → violet, la semaine en haut à gauche, la date en bas à gauche,
 * « En savoir plus » au centre et le crédit de l'image en bas à droite.
 */
export function Hero({ date, apod }: { date: string; apod: Apod | null | undefined }) {
  const title = heroTitle(date)
  // Le titre court de la maquette (« Samedi 5 mai ») garde 72px, les plus longs réduisent pour laisser la flèche au centre
  const long = `${title.weekday} ${title.rest}${title.year ? ` ${title.year}` : ''}`.length > 14

  return (
    <header className="relative isolate flex min-h-[640px] flex-col overflow-hidden bg-blue text-white h-[100svh] max-h-[960px]">
      {/* Fond : base violet → bleu de la palette, image en niveaux de gris fondue par-dessus */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(120deg,#7b3ce7_0%,#4b33d0_45%,#2b2dc0_100%)]" />
      {apod?.image && (
        <img
          key={apod.image}
          src={apod.image}
          alt=""
          className="rise absolute inset-0 -z-10 h-full w-full object-cover opacity-45 mix-blend-screen [filter:grayscale(1)_contrast(1.15)_brightness(0.85)]"
        />
      )}
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-40 bg-[linear-gradient(to_bottom,rgb(43_45_192/0.45),transparent)]" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-3/5 bg-[linear-gradient(to_top,rgb(43_45_192/0.75),transparent)]" />

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-6 pt-4 pb-10 sm:px-12 lg:px-24 lg:pb-12">
        <Nav />

        <div id="semaine" className="mt-6 lg:mt-8">
          <WeekStrip date={date} />
        </div>

        <div className="relative mt-auto flex flex-col gap-8 lg:flex-row lg:items-end lg:gap-10">
          <div className="rise shrink-0 xl:max-w-[calc(50%-4rem)] xl:shrink">
            <p className="text-lg text-white/70">Nous sommes le</p>
            <h1 className={`mt-1 text-[44px] text-balance lg:whitespace-nowrap leading-[1.04] font-medium tracking-[-0.02em] sm:text-6xl xl:whitespace-normal ${long ? 'xl:text-[clamp(52px,4.2vw,60px)]' : 'xl:text-[72px]'}`}>
              {title.weekday} {title.rest}
              {title.year && <span className="text-white/60"> {title.year}</span>}
            </h1>
          </div>

          <a
            href="#contenu"
            className="group absolute bottom-0 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 rounded-lg px-3 py-1 xl:flex text-[15px] text-white/80 transition-colors duration-150 hover:text-white"
          >
            <IconArrowDown size={28} className="transition-transform duration-150 group-hover:translate-y-0.5" />
            En savoir plus
          </a>

          <div className="max-w-md text-left lg:ml-auto lg:max-w-[30%] lg:text-right">
            {apod && (
              <a href={apod.pageUrl} target="_blank" rel="noreferrer" className="group block rounded-lg">
                <p className="text-[15px] text-white/65">
                  {apod.fallback ? "L'image de la veille est par" : "L'image du jour est par"}
                </p>
                <p className="mt-0.5 line-clamp-2 text-xl font-medium text-white/90 transition-colors duration-150 group-hover:text-white">
                  Nasa{apod.credit ? ` - ${apod.credit}` : ''}
                </p>
              </a>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
