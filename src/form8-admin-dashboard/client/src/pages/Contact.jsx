import { useState } from 'react'
import { firm } from '../data/content'
import { Section, btn, wa } from '../components/ui'

const field = 'w-full border border-stone-400 bg-white p-4'

export default function Contact() {
  const [status, setStatus] = useState('')
  const send = async (e) => {
    e.preventDefault()
    const form = e.target
    setStatus('Sending…')
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      form.reset()
      setStatus('Message sent successfully.')
    } catch {
      setStatus('Something went wrong, try WhatsApp.')
    }
  }
  return (
    <Section title={<span role="heading" aria-level="1">Contact us</span>}>
      <title>Contact | Form8 Studio</title>
      <meta name="description" content="Visit, call or message Form8 Studio in Remera, Kigali." />
      <div className="grid gap-12 md:grid-cols-2">
        <form onSubmit={send} className="space-y-4">
          <input name="name" aria-label="Name" placeholder="Name" required minLength={2} maxLength={50} className={field} />
          <input name="phone" aria-label="Phone" placeholder="Phone" type="tel" required className={field} />
          <input name="email" aria-label="Email" placeholder="Email" type="email" required className={field} />
          <select name="type" aria-label="Project type" className={field}>
            <option>Residential</option><option>Commercial</option><option>Hospitality</option>
          </select>
          <textarea name="message" aria-label="Message" placeholder="About your project" required minLength={10} maxLength={1000} rows={5} className={field} />
          <button className={`${btn} bg-black text-white`}>Send message</button>
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
          <p role="status">{status}</p>
          <a href={wa} className="underline">Or message us on WhatsApp</a>
        </form>
        <div className="space-y-4">
          <p>{firm.address}</p>
          <p><a href={`mailto:${firm.email}`}>{firm.email}</a></p>
          <p><a href={`tel:${firm.phone}`}>{firm.phone}</a></p>
          <iframe title="Map to Form8 Studio" loading="lazy" className="h-80 w-full border-0"
            src={`https://www.google.com/maps?q=${encodeURIComponent('Irembo House, KG 5 Rd, Remera, Kigali')}&output=embed`} />
        </div>
      </div>
    </Section>
  )
}
