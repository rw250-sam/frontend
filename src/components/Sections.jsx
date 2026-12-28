import { FiBarChart2, FiInfo, FiLayers, FiUsers } from 'react-icons/fi'
import { useSiteContent } from '../data/SiteContentContext'
import { Section } from './ui'

export const About = ({ blueprint = false }) => {
  const { settings } = useSiteContent()
  const hasContent = settings?.about_title?.trim() || settings?.about_text?.trim()
  if (!hasContent && !settings?.about_video_url) return null

  return (
    <Section id="about" title={settings.about_title?.trim()} icon={FiInfo} blueprint={blueprint}>
      <div className="grid items-start gap-6 md:grid-cols-[1.2fr_0.8fr]">
        {hasContent && (
          <article className="w-full rounded-sm border border-stone-200 bg-white p-8 text-lg leading-8 text-stone-700 shadow-[12px_12px_0_rgba(214,211,209,0.9),20px_20px_35px_rgba(28,25,23,0.12)] transition-transform duration-300 hover:-translate-y-1 md:p-10">
            <p className="whitespace-pre-line">{settings.about_text}</p>
          </article>
        )}
        {settings.about_video_url && (
          <div className="flex justify-center md:justify-end">
            <div className="w-[min(78vw,19rem)] rounded-[3rem] border-[10px] border-stone-900 bg-stone-900 p-1 shadow-[18px_18px_35px_rgba(28,25,23,0.22)]">
              <div className="relative aspect-[9/16] overflow-hidden rounded-[2.1rem] bg-black">
                <div className="absolute left-1/2 top-2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-stone-950" aria-hidden="true" />
                <video
                  src={settings.about_video_url}
                  className="h-full w-full object-cover"
                  autoPlay
                  muted
                  loop
                  playsInline
                  controls
                  preload="metadata"
                  aria-label="About Form8 Studio"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </Section>
  )
}

export const Services = ({ blueprint = false }) => {
  const { settings, services } = useSiteContent()
  if (!services.length) return null

  return (
    <Section id="services" title={settings.services_title?.trim()} icon={FiLayers} tone="bg-stone-100" blueprint={blueprint}>
      <div className="grid gap-8 md:grid-cols-2">
        {services.map((service) => (
          <article key={service.id} className="bg-white p-10">
            <h3 className="mb-4 font-serif text-3xl">{service.title}</h3>
            <p className="leading-7 text-stone-600">{service.description}</p>
          </article>
        ))}
      </div>
    </Section>
  )
}

export const People = ({ blueprint = false }) => {
  const { teamMembers } = useSiteContent()
  if (!teamMembers.length) return null

  return (
    <Section id="people" title="Our Team" icon={FiUsers} tone="bg-white" blueprint={blueprint} centerTitle>
      <div className="grid gap-x-10 gap-y-14 md:grid-cols-3">
        {teamMembers.map((member) => {
          const credentials = member.credentials
          const description = member.bio
          return (
            <article key={member.id} className="text-center">
              {member.photo_url && <img src={member.photo_url} alt={`${member.name}, ${member.role}`} loading="lazy"
                className="mx-auto aspect-square w-48 max-w-full rounded-full bg-stone-200 object-cover grayscale" />}
              {member.role && <p className="mt-5 text-xs font-bold uppercase leading-5 tracking-[0.15em] text-stone-900">{member.role}</p>}
              <h3 className="mt-3 font-serif text-2xl leading-tight md:text-3xl">{member.name}</h3>
              {credentials && <p className="mt-2 text-xs uppercase tracking-[0.14em] text-stone-500">{credentials}</p>}
              {description && (
                <>
                  <div className="mt-4 border-t border-stone-200" />
                  <p className="mt-3 whitespace-pre-line text-sm leading-6 text-stone-600">{description}</p>
                </>
              )}
            </article>
          )
        })}
      </div>
    </Section>
  )
}

export const Stats = ({ blueprint = false }) => {
  const { settings, stats } = useSiteContent()
  if (!stats.length) return null

  return (
    <Section id="experience" title={settings.experience_title?.trim()} icon={FiBarChart2} tone="bg-[#eee4d3]" blueprint={blueprint} centerTitle>
      <dl className="grid gap-10 text-center md:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.id}><dt>{stat.label}</dt><dd className="mt-3 font-serif text-6xl">{stat.value}</dd></div>
        ))}
      </dl>
    </Section>
  )
}
