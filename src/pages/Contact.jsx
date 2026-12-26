import { useRef, useState } from 'react'
import { FaWhatsapp } from 'react-icons/fa'
import { FiBriefcase, FiMail, FiMapPin, FiPhone, FiSend } from 'react-icons/fi'
import { useSiteContent } from '../data/SiteContentContext'
import { Section } from '../components/ui'
import { btn, whatsappHref } from '../components/uiStyles'
import Toast from '../components/Toast'

const field = 'w-full border border-stone-400 bg-white px-4 py-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-600'
const submitButton = `${btn} inline-flex items-center justify-center gap-3 bg-black text-white disabled:cursor-wait disabled:opacity-60 motion-safe:active:translate-y-px`

function validateField(name, value) {
  const text = value.trim()
  if (name === 'name' && text.length < 2) return 'Enter at least 2 characters.'
  if (name === 'phone' && !/^\+?[0-9 ()-]{9,20}$/.test(text)) return 'Enter a phone number with 9–20 digits or phone characters.'
  if (name === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return 'Enter a valid email address.'
  if (name === 'message' && text.length < 10) return 'Please add at least 10 characters about your project.'
  if (name === 'message' && text.length > 1000) return 'Keep your message under 1,000 characters.'
  return ''
}

function FieldError({ id, message }) {
  return message ? <span id={id} className="mt-1 block text-sm text-red-700">{message}</span> : null
}

function ContactSkeleton() {
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div className="admin-card space-y-5 border border-stone-200 bg-white p-6 md:p-8">
        {[1, 2, 3, 4, 5].map((item) => <div key={item} className="h-12 motion-safe:animate-pulse bg-stone-200" />)}
      </div>
      <div className="space-y-5">
        <div className="h-6 w-2/3 motion-safe:animate-pulse bg-stone-200" />
        <div className="h-6 w-1/2 motion-safe:animate-pulse bg-stone-200" />
        <div className="h-72 motion-safe:animate-pulse bg-stone-200" />
      </div>
    </div>
  )
}

export default function Contact() {
  const { settings, loading } = useSiteContent()
  const [toast, setToast] = useState(null)
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [submitError, setSubmitError] = useState(false)
  const toastSequence = useRef(0)
  const contactUrl = whatsappHref(settings?.whatsapp)

  const notify = (type, message) => {
    toastSequence.current += 1
    setToast({ id: toastSequence.current, type, message })
  }
  const dismissToast = (id) => {
    if (toast?.id === id && toast.type === 'error') setSubmitError(false)
    setToast((current) => current?.id === id ? null : current)
  }

  const validate = (form) => {
    const values = Object.fromEntries(new FormData(form))
    const next = Object.fromEntries(
      ['name', 'phone', 'email', 'message']
        .map((name) => [name, validateField(name, String(values[name] ?? ''))])
        .filter(([, message]) => message),
    )
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const send = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    setSent(false)
    setSubmitError(false)
    if (!validate(form)) {
      notify('error', 'Please correct the highlighted fields, then try sending again.')
      form.querySelector('[aria-invalid="true"]')?.focus()
      return
    }

    setSending(true)
    notify('info', 'Sending your message…')
    try {
      const apiUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '')
      if (!apiUrl) throw new Error('Contact service unavailable')
      const response = await fetch(`${apiUrl}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      })
      if (!response.ok) throw new Error('Contact request failed')
      form.reset()
      setErrors({})
      setSent(true)
      setSubmitError(false)
      notify('success', 'Your message was sent successfully.')
    } catch {
      setSubmitError(true)
      notify('error', 'We couldn’t send your message. Please try again or use WhatsApp below.')
    } finally {
      setSending(false)
    }
  }

  const updateField = (event) => {
    const { name, value } = event.currentTarget
    setErrors((current) => {
      if (!(name in current)) return current
      const nextError = validateField(name, value)
      if (nextError) return { ...current, [name]: nextError }
      const next = { ...current }
      delete next[name]
      return next
    })
  }

  if (loading) {
    return (
      <Section title={<span role="heading" aria-level="1">Contact us</span>} icon={FiMail}>
        <ContactSkeleton />
      </Section>
    )
  }

  return (
    <>
      <title>{settings?.company_name ? `Contact | ${settings.company_name}` : 'Contact | Form8 Studio'}</title>
      <section aria-labelledby="contact-statement-title"
        className="flex min-h-[calc(100svh-5rem)] items-center bg-black px-5 py-24 text-white md:py-32">
        <div className="mx-auto w-full max-w-6xl text-center">
          <h1 id="contact-statement-title" className="flex flex-wrap items-center justify-center gap-3 font-serif text-4xl leading-tight sm:text-5xl md:text-6xl lg:text-7xl">
            <FiBriefcase aria-hidden="true" className="shrink-0 text-[0.55em]" />
            <span>Let us discuss your next project.</span>
          </h1>
          {settings?.email && (
            <a href={`mailto:${settings.email}`}
              className="mt-8 inline-block max-w-full break-words font-serif text-3xl leading-tight underline decoration-stone-400 underline-offset-4 sm:text-4xl md:mt-12 md:text-5xl lg:text-6xl">
              {settings.email}
            </a>
          )}
          {settings?.address && (
            <p className="mx-auto mt-14 max-w-3xl whitespace-pre-line text-[0.68rem] font-semibold uppercase leading-6 tracking-[0.2em] text-stone-400 md:mt-20">
              {settings.address}
            </p>
          )}
        </div>
      </section>
      <Section title="Send us an enquiry" icon={FiMail}>
      <Toast toast={toast} onDismiss={dismissToast} />
      <div className="grid gap-10 md:grid-cols-2 md:gap-12">
        <form noValidate onSubmit={send} className="admin-entrance admin-card space-y-5 border border-stone-200 bg-white p-5 text-center md:p-8">
          <div>
            <label htmlFor="contact-name" className="mb-2 block text-sm font-semibold">Your name</label>
            <input id="contact-name" name="name" autoComplete="name" required minLength={2} maxLength={50}
              aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'contact-name-error' : undefined}
              onBlur={updateField} onChange={updateField} disabled={sending} className={`${field} text-center`} />
            <FieldError id="contact-name-error" message={errors.name} />
          </div>
          <div>
            <label htmlFor="contact-phone" className="mb-2 block text-sm font-semibold">Phone</label>
            <input id="contact-phone" name="phone" type="tel" autoComplete="tel" required maxLength={20}
              aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'contact-phone-error' : undefined}
              onBlur={updateField} onChange={updateField} disabled={sending} className={`${field} text-center`} />
            <FieldError id="contact-phone-error" message={errors.phone} />
          </div>
          <div>
            <label htmlFor="contact-email" className="mb-2 block text-sm font-semibold">Email</label>
            <input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={100}
              aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'contact-email-error' : undefined}
              onBlur={updateField} onChange={updateField} disabled={sending} className={`${field} text-center`} />
            <FieldError id="contact-email-error" message={errors.email} />
          </div>
          <div>
            <label htmlFor="contact-type" className="mb-2 block text-sm font-semibold">Project type</label>
            <select id="contact-type" name="type" className={`${field} text-center`} disabled={sending}>
              <option>Residential</option>
              <option>Commercial</option>
              <option>Hospitality</option>
            </select>
          </div>
          <div>
            <label htmlFor="contact-message" className="mb-2 block text-sm font-semibold">Tell us about your project</label>
            <textarea id="contact-message" name="message" required minLength={10} maxLength={1000} rows={5}
              aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? 'contact-message-error' : undefined}
              onBlur={updateField} onChange={updateField} disabled={sending} className={`${field} text-center`} />
            <FieldError id="contact-message-error" message={errors.message} />
          </div>
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
          <button type="submit" className={`${submitButton} mx-auto w-full md:w-auto`} disabled={sending}>
            {sending && <span aria-hidden="true" className="h-4 w-4 rounded-full border-2 border-stone-300 border-t-white motion-safe:animate-spin" />}
            {!sending && <FiSend aria-hidden="true" />}
            <span>{sending ? 'Sending…' : 'Send message'}</span>
          </button>
          {sent && (
            <div role="status" className="border border-green-800 p-4 text-green-800">
              <p className="font-semibold">Thank you. Your message has been received.</p>
              <p className="mt-1 text-sm">Our studio will be in touch soon.</p>
            </div>
          )}
          {submitError && (
            <p role="alert" className="text-sm text-red-700">
              We couldn’t send your message. Your details are still here. Please try again
              {contactUrl ? ' or use WhatsApp below.' : '.'}
            </p>
          )}
          {contactUrl && (
            <a href={contactUrl} data-analytics-event="whatsapp" target="_blank" rel="noreferrer"
              className={`${btn} mx-auto inline-flex items-center justify-center gap-3 bg-green-700 text-white hover:bg-green-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800`}>
              <FaWhatsapp aria-hidden="true" />
              Or message us on WhatsApp
            </a>
          )}
        </form>

        <div className="admin-entrance space-y-6 md:pt-4">
          <div className="space-y-4 text-center leading-7">
            {settings?.address && <p className="flex flex-col items-center gap-2"><FiMapPin aria-hidden="true" className="mt-1 shrink-0" />{settings.address}</p>}
            {settings?.email && <p><a className="inline-flex items-center gap-2 underline underline-offset-4" href={`mailto:${settings.email}`}><FiMail aria-hidden="true" />{settings.email}</a></p>}
            {settings?.phone && <p><a className="inline-flex items-center gap-2 underline underline-offset-4" href={`tel:${settings.phone}`}><FiPhone aria-hidden="true" />{settings.phone}</a></p>}
          </div>
          {settings?.map_query && (
            <iframe title={settings?.company_name ? `Map to ${settings.company_name}` : 'Map'} loading="lazy"
              className="h-72 w-full border-0 md:h-96"
              src={`https://www.google.com/maps?q=${encodeURIComponent(settings.map_query)}&output=embed`} />
          )}
        </div>
      </div>
      </Section>
    </>
  )
}
