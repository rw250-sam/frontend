import { Link } from 'react-router'
import BlueprintBackground from './BlueprintBackground'
import { wrap } from './uiStyles'

export function Section({ id, title, icon: Icon, tone = 'bg-stone-50', blueprint = false, children }) {
  return (
    <section id={id} className={`${blueprint ? 'relative isolate' : ''} scroll-mt-20 py-20 md:py-28 ${tone}`}>
      {blueprint && <BlueprintBackground className="z-0 opacity-60" />}
      <div className={`${wrap} ${blueprint ? 'relative z-10' : ''}`}>
        {title && (
          <h2 className="mb-12 flex items-center justify-center gap-3 text-center font-serif text-4xl md:text-5xl">
            {Icon && <Icon aria-hidden="true" className="shrink-0 text-[0.7em]" />}
            {title}
          </h2>
        )}
        {children}
      </div>
    </section>
  )
}

export function Grid({ items }) {
  if (!items.length) return null
  return (
    <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((p, index) => (
        <article key={p.id} className="group text-center">
          <Link to={`/projects/${p.id}`} data-analytics-event="project_card" className="block">
            {p.image_url && <img src={p.image_url} alt={`${p.title}${p.category ? `, ${String(p.category).toLowerCase()} project` : ''}`}
              loading="lazy" className="aspect-[3/4] w-full bg-stone-200 object-cover" />}
            <div className="mt-5">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-stone-500">
                {String(index + 1).padStart(2, '0')} <span aria-hidden="true">/</span> {p.category || 'Project'}
              </p>
              <h3 className="mt-3 font-serif text-2xl leading-tight text-stone-950 transition-colors group-hover:text-stone-600 md:text-[1.7rem]">
                {p.title}
              </h3>
              <div className="mt-3 flex flex-wrap items-end justify-center gap-x-3 gap-y-1">
                <p className="text-[0.68rem] font-semibold uppercase leading-5 tracking-[0.17em] text-stone-600">
                  {p.location}
                </p>
                {p.year && <p className="shrink-0 text-[0.68rem] font-semibold uppercase tracking-[0.17em] text-stone-500">{p.year}</p>}
              </div>
            </div>
          </Link>
        </article>
      ))}
    </div>
  )
}
