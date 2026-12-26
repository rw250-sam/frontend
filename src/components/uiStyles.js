export const wrap = 'mx-auto max-w-7xl px-5 md:px-12'
export const btn = 'inline-block border px-7 py-4 text-sm font-semibold'

export const CONSULTATION_MESSAGE = "Hello Form8 Studio, I have a project in mind and I would like to book a free consultation. I'm interested in your design services and would like to discuss my ideas, budget and timeline. When would you be available to talk? Thank you."
export const WHATSAPP_HIRE_MESSAGE = "Hello Form8 Studio, I have decided that I would like to hire you for my project. I'm ready to share the details, location, budget and timeline. Please let me know the next steps so we can get started. Thank you."

export function consultationEmailHref(email) {
  const recipient = String(email ?? '').trim()
  if (!recipient) return null
  const subject = encodeURIComponent('Free consultation request')
  const body = encodeURIComponent(CONSULTATION_MESSAGE)
  return `mailto:${recipient}?subject=${subject}&body=${body}`
}

export function whatsappHref(number, text = 'Hello, I would like a consultation.') {
  const digits = String(number ?? '').replace(/\D/g, '')
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : null
}
