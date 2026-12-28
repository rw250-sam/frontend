import { Section } from '../components/ui'
import { useSiteContent } from '../data/SiteContentContext'

const guide = [
  {
    title: 'Find your way',
    text: 'Use the menu at the top to open Projects, Studio, Services, Journey, or Start Project. On a phone, tap Menu. Tap the logo to return to the home page.',
  },
  {
    title: 'Watch the home page',
    text: 'Use the arrows to move between the featured photos.',
  },
  {
    title: 'Explore our projects',
    text: 'Open Projects and choose a category filter. Select a project to see its photos and details.',
  },
  {
    title: 'Learn about our services',
    text: 'Open Services to see how we can help with your building or interior.',
  },
  {
    title: 'Send us a message',
    steps: [
      'Open Start Project.',
      'Enter your name, phone number and email.',
      'Choose your project type.',
      'Describe your project in at least 10 characters. Tell us the location, size and what you hope to build.',
      'Press Send message and wait for the confirmation.',
    ],
    note: 'If your message does not send, check your details and internet connection, wait a few minutes and try again, or contact us on WhatsApp.',
  },
  {
    title: 'Talk to us directly',
    text: 'Use the WhatsApp button to start a chat. You can also call or email us using the details on the Contact page.',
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

export default function Help() {
  const { settings } = useSiteContent()
  const company = settings?.company_name ?? 'Form8 Studio'

  return (
    <>
      <title>{`Help | ${company}`}</title>
      <meta name="description" content={`Learn how to navigate ${company}’s website, explore projects, and contact the studio.`} />
      <Section title={<span role="heading" aria-level="1">Help</span>}>
        <div className="grid gap-8 sm:grid-cols-2">
          {guide.map(({ title, text, steps, note }) => (
            <article key={title} className="border border-stone-200 bg-white p-6 text-stone-700 shadow-[8px_8px_0_rgba(214,211,209,0.65)] sm:p-8">
              <h2 className="font-serif text-2xl text-stone-950">{title}</h2>
              {text && <p className="mt-3 text-sm leading-6">{text}</p>}
              {steps && (
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6">
                  {steps.map((step) => <li key={step}>{step}</li>)}
                </ol>
              )}
              {note && <p className="mt-3 text-sm leading-6">{note}</p>}
            </article>
          ))}
        </div>
      </Section>
    </>
  )
}
