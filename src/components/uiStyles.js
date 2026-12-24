export const wrap = 'mx-auto max-w-7xl px-5 md:px-12'
export const btn = 'inline-block border px-7 py-4 text-sm font-semibold'

export function whatsappHref(number, text = 'Hello, I would like a consultation.') {
  const digits = String(number ?? '').replace(/\D/g, '')
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : null
}
