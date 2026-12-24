import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { FiAlertCircle, FiArrowLeft, FiFilter, FiGrid, FiLayers } from 'react-icons/fi'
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
            <div className="mb-10 flex flex-wrap gap-3">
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
  const p = projects.find((project) => String(project.id) === id)
  if (loading) return <p role="status" className="px-5 py-20 text-center">Loading project…</p>
  if (!p) return <Section title="Project not found" icon={FiAlertCircle}><Link to="/projects" data-analytics-event="view_projects" className={`${btn} inline-flex items-center gap-2`}><FiArrowLeft aria-hidden="true" />View projects</Link></Section>
  return (
    <>
      <title>{settings?.company_name ? `${p.title} | ${settings.company_name}` : `${p.title} | Form8 Studio`}</title>
      <Section title={<span role="heading" aria-level="1">{p.title}</span>} icon={FiLayers}>
        {p.image_url && <img src={p.image_url} alt={p.title} className="max-h-[75vh] w-full object-cover" />}
        {[p.category, p.location, p.year, p.size && `Size: ${p.size}`].filter(Boolean).length > 0 && (
          <p className="mt-8 text-stone-600">{[p.category, p.location, p.year, p.size && `Size: ${p.size}`].filter(Boolean).join('. ')}</p>
        )}
        {p.description && <p className="mt-4 max-w-2xl text-lg leading-8">{p.description}</p>}
        {Array.isArray(p.gallery) && p.gallery.length > 0 && (
          <div className="mt-12">
            <h2 className="mb-6 flex items-center gap-3 font-serif text-3xl">
              <FiGrid aria-hidden="true" className="shrink-0 text-[0.7em]" />Project gallery
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {p.gallery.filter(Boolean).map((url, index) => (
                <img key={`${url}-${index}`} src={url} alt={`${p.title} gallery image ${index + 1}`}
                  loading="lazy" className="aspect-[4/3] w-full bg-stone-200 object-cover" />
              ))}
            </div>
          </div>
        )}
      </Section>
    </>
  )
}
