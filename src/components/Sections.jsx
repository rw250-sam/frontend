import { FiBarChart2, FiInfo, FiLayers, FiUsers } from 'react-icons/fi'
import { useSiteContent } from '../data/SiteContentContext'
import { Section } from './ui'

const WEBSITE_GUIDE = [
  {
    title: 'Find your way',
    text: 'Use the menu at the top to open About, Services, Projects and Contact. On a phone, tap Menu. Tap the logo to return to the home page.',
  },
  {
    title: 'Watch the home page',
    text: 'Use the arrows to move between photos, or pause the slideshow. You can also pause the 3D animation.',
  },
  {
    title: 'Explore our projects',
    text: 'Open Projects and choose All, Residential, Commercial or Hospitality. Select a project to see its photos and details.',
  },
  {
    title: 'Learn about our services',
    text: 'Open Services to see how we can help with your building or interior.',
  },
  {
    title: 'Send us a message',
    steps: [
      'Open Contact.',
      'Enter your name, phone number and email.',
      'Choose your project type.',
      'Describe your project in at least 10 characters. Tell us the location, size and what you hope to build.',
      'Press Send message and wait for the confirmation.',
    ],
    note: 'If your message does not send, check your details and internet connection, wait a few minutes and try again, or contact us on WhatsApp.',
  },
  {
    title: 'Talk to us directly',
    text: 'Tap the WhatsApp button to start a chat. You can also call or email us using the details on the Contact page.',
  },
  {
    title: 'Visit our office',
    text: 'Find our address and map on the Contact page. Please contact us before visiting.',
  },
  {
    title: 'Your privacy',
    text: 'Choose Accept or Reject on the privacy notice. You can change your choice at any time using “Privacy choices” at the bottom of the page. See the Privacy page to learn how your information is used.',
  },
]

export const About = ({ blueprint = false }) => {
  const { settings } = useSiteContent()
  const hasContent = settings?.about_title?.trim() || settings?.about_text?.trim()
  if (!hasContent && !settings?.about_video_url) return null

  return (
    <Section id="about" title={settings.about_title?.trim()} icon={FiInfo} blueprint={blueprint}>
      <div className="grid items-start gap-10 md:grid-cols-2">
        {hasContent && (
          <article className="mx-auto max-w-xl rounded-sm border border-stone-200 bg-white p-8 text-center text-lg leading-8 text-stone-700 shadow-[12px_12px_0_rgba(214,211,209,0.9),20px_20px_35px_rgba(28,25,23,0.12)] transition-transform duration-300 hover:-translate-y-1 md:p-10">
            <p className="whitespace-pre-line">{settings.about_text}</p>
          </article>
        )}
        {settings.about_video_url && (
          <div className="flex flex-col items-center gap-8">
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
            <section aria-labelledby="about-help-title" className="mb-4 w-full max-w-xl border border-stone-200 bg-white p-5 text-center text-stone-700 shadow-[8px_8px_0_rgba(214,211,209,0.9)] sm:p-6">
              <h3 id="about-help-title" className="font-serif text-2xl">Help</h3>
              <p className="mt-2 text-xs font-bold uppercase tracking-[0.16em] text-stone-500">How to use this website</p>
              <div className="mt-4 space-y-4">
                {WEBSITE_GUIDE.map(({ title, text, steps, note }) => (
                  <section key={title}>
                    <h4 className="text-sm font-bold">{title}</h4>
                    {text && <p className="mt-1 text-sm leading-5">{text}</p>}
                    {steps && (
                      <ol className="mt-1 list-inside list-decimal space-y-1 text-sm leading-5">
                        {steps.map((step) => <li key={step}>{step}</li>)}
                      </ol>
                    )}
                    {note && <p className="mt-2 text-sm leading-5">{note}</p>}
                  </section>
                ))}
              </div>
            </section>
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
          <article key={service.id} className="bg-white p-10 text-center">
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
    <Section id="people" title="Our Team" icon={FiUsers} tone="bg-white" blueprint={blueprint}>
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
    <Section id="experience" title={settings.experience_title?.trim()} icon={FiBarChart2} tone="bg-[#eee4d3]" blueprint={blueprint}>
      <dl className="grid gap-10 text-center md:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.id}><dt>{stat.label}</dt><dd className="mt-3 font-serif text-6xl">{stat.value}</dd></div>
        ))}
      </dl>
    </Section>
  )
}
