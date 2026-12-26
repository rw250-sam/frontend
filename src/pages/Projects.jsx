import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { FiAlertCircle, FiArrowLeft, FiChevronLeft, FiChevronRight, FiFilter, FiGrid, FiLayers, FiX } from 'react-icons/fi'
import { useSiteContent } from '../data/SiteContentContext'
import { Grid, Section } from '../components/ui'
import { btn } from '../components/uiStyles'

export function Projects() {
  const { projects, loading, settings } = useSiteContent()
  const [type, setType] = useState('All')
  const categories = [...new Set(projects.map((project) => project.category).filter(Boolean))]
  return (
    <>
      <title>{settings?.company_name ? `Projects | ${settings.company_name}` : 'Projects | Form8 Studio'}</title>
      {loading ? <p role="status" className="px-5 py-20 text-center">Loading projects…</p> : (
        <Section title={<span role="heading" aria-level="1">Projects</span>} icon={FiGrid}>
          {projects.length > 0 && (
            <div className="mb-10 flex flex-wrap justify-center gap-3">
              <span className="inline-flex items-center gap-2 self-center text-sm font-semibold"><FiFilter aria-hidden="true" />Filter:</span>
              {['All', ...categories].map((category) => (
                <button key={category} aria-pressed={type === category} onClick={() => setType(category)}
                  className={`border border-black px-4 py-2 ${type === category ? 'bg-black text-white' : ''}`}>{category}</button>
              ))}
            </div>
          )}
          <Grid items={projects.filter((project) => type === 'All' || project.category === type)} />
        </Section>
      )}
    </>
  )
}

export function Project() {
  const { id } = useParams()
  const { projects, loading, settings } = useSiteContent()
  const [galleryIndex, setGalleryIndex] = useState(null)
  const p = projects.find((project) => String(project.id) === id)
  const gallery = Array.isArray(p?.gallery) ? p.gallery.filter(Boolean) : []

  useEffect(() => {
    if (galleryIndex === null) return undefined
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setGalleryIndex(null)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [galleryIndex])

  if (loading) return <p role="status" className="px-5 py-20 text-center">Loading project…</p>
  if (!p) return <Section title="Project not found" icon={FiAlertCircle}><Link to="/projects" data-analytics-event="view_projects" className={`${btn} inline-flex items-center gap-2`}><FiArrowLeft aria-hidden="true" />View projects</Link></Section>
  const showPrevious = () => setGalleryIndex((index) => (index - 1 + gallery.length) % gallery.length)
  const showNext = () => setGalleryIndex((index) => (index + 1) % gallery.length)

  return (
    <>
      <title>{settings?.company_name ? `${p.title} | ${settings.company_name}` : `${p.title} | Form8 Studio`}</title>
      <Section title={<span role="heading" aria-level="1">{p.title}</span>} icon={FiLayers}>
        {p.image_url && <img src={p.image_url} alt={p.title} className="mx-auto max-h-[75vh] w-full object-cover" />}
        {[p.category, p.location, p.year, p.size && `Size: ${p.size}`].filter(Boolean).length > 0 && (
          <p className="mt-8 text-center text-stone-600">{[p.category, p.location, p.year, p.size && `Size: ${p.size}`].filter(Boolean).join('. ')}</p>
        )}
        {p.description && <p className="mx-auto mt-4 max-w-2xl text-center text-lg leading-8">{p.description}</p>}
        {gallery.length > 0 && (
          <div className="mt-12 text-center">
            <h2 className="mb-6 flex items-center justify-center gap-3 font-serif text-3xl">
              <FiGrid aria-hidden="true" className="shrink-0 text-[0.7em]" />Project gallery
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {gallery.map((url, index) => (
                <button key={`${url}-${index}`} type="button" onClick={() => setGalleryIndex(index)}
                  aria-label={`Open ${p.title} gallery image ${index + 1}`}
                  className="group overflow-hidden border border-stone-200 bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2">
                  <img src={url} alt={`${p.title} gallery image ${index + 1}`}
                    loading="lazy" className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
                </button>
              ))}
            </div>
          </div>
        )}
      </Section>
      {galleryIndex !== null && gallery[galleryIndex] && (
        <div role="dialog" aria-modal="true" aria-label={`${p.title} gallery`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 sm:p-8"
          onClick={() => setGalleryIndex(null)}>
          <button type="button" onClick={() => setGalleryIndex(null)} aria-label="Close gallery"
            className="absolute right-4 top-4 grid h-11 w-11 place-items-center border border-white/50 bg-black text-white hover:bg-white hover:text-black">
            <FiX aria-hidden="true" />
          </button>
          {gallery.length > 1 && (
            <>
              <button type="button" onClick={(event) => { event.stopPropagation(); showPrevious() }} aria-label="Previous image"
                className="absolute left-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center border border-white/50 bg-black text-white hover:bg-white hover:text-black">
                <FiChevronLeft aria-hidden="true" />
              </button>
              <button type="button" onClick={(event) => { event.stopPropagation(); showNext() }} aria-label="Next image"
                className="absolute right-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center border border-white/50 bg-black text-white hover:bg-white hover:text-black">
                <FiChevronRight aria-hidden="true" />
              </button>
            </>
          )}
          <img src={gallery[galleryIndex]} alt={`${p.title} gallery image ${galleryIndex + 1}`}
            className="max-h-[90vh] max-w-[90vw] object-contain" onClick={(event) => event.stopPropagation()} />
        </div>
      )}
    </>
  )
}
