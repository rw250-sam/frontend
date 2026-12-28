import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { FaWhatsapp } from 'react-icons/fa'
import { FiBookOpen, FiBriefcase, FiGrid, FiInfo, FiLayers, FiMail, FiMenu, FiX } from 'react-icons/fi'
import logo from '../assets/Images/Logo.png'
import PrivacyConsent from './PrivacyConsent'
import { useSiteContent } from '../data/SiteContentContext'
import { ContentNotices } from '../data/SiteContent'
import {
  WHATSAPP_HIRE_MESSAGE,
  consultationEmailHref,
  whatsappHref,
  wrap,
} from './uiStyles'
import { getAnalyticsConsent, saveAnalyticsConsent } from '../services/analytics'
import { useVisitorAnalytics } from '../hooks/useVisitorAnalytics'

const links = [
  ['/projects', 'Projects', FiGrid],
  ['/about', 'Studio', FiInfo],
  ['/services', 'Services', FiLayers],
  ['/journal', 'Journey', FiBookOpen],
  ['/contact', 'Start Project', FiMail],
]

export default function Layout() {
  const [open, setOpen] = useState(false)
  const [analyticsConsent, setAnalyticsConsent] = useState(getAnalyticsConsent)
  const [consentOpen, setConsentOpen] = useState(() => getAnalyticsConsent() === null)
  const [consentError, setConsentError] = useState('')
  const [footerInView, setFooterInView] = useState(false)
  const logoClickTimes = useRef([])
  const footerRef = useRef(null)
  const { pathname, hash } = useLocation()
  const navigate = useNavigate()
  const { settings, loading, errors } = useSiteContent()
  const isHome = pathname === '/'
  const contactUrl = whatsappHref(settings?.whatsapp, WHATSAPP_HIRE_MESSAGE)
  const consultationUrl = consultationEmailHref(settings?.email)
  const phoneNumbers = [...new Set([settings?.phone, settings?.whatsapp].filter(Boolean))]
  useVisitorAnalytics(pathname, analyticsConsent)
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  useEffect(() => {
    const footer = footerRef.current
    if (!footer || !('IntersectionObserver' in window)) return undefined
    const observer = new IntersectionObserver(([entry]) => setFooterInView(entry.isIntersecting))
    observer.observe(footer)
    return () => observer.disconnect()
  }, [])
  const chooseAnalyticsPreference = (preference) => {
    const saved = saveAnalyticsConsent(preference)
    setAnalyticsConsent(preference)
    setConsentError(saved ? '' : 'We could not save this preference. Analytics is disabled for this visit; your choice may be requested again.')
    setConsentOpen(!saved)
  }
  const handleLogoClick = (event) => {
    const now = Date.now()
    const clicks = logoClickTimes.current.filter((time) => now - time <= 2000)
    clicks.push(now)
    logoClickTimes.current = clicks
    if (clicks.length === 5) {
      event.preventDefault()
      logoClickTimes.current = []
      navigate('/admin')
    }
  }
  const nav = links.map(([to, label, Icon]) => {
    const active = pathname === to || (['/projects', '/journal'].includes(to) && pathname.startsWith(`${to}/`))
    return (
      <Link key={to} to={to} onClick={() => setOpen(false)} aria-current={active ? 'page' : undefined}
        data-analytics-event={to === '/contact' ? 'contact' : to === '/projects' ? 'view_projects' : undefined}
        className={`inline-flex items-center gap-2 border-b-2 py-2 transition-[border-color] ${isHome
          ? `${active ? 'border-white font-semibold' : 'border-transparent hover:border-white/60'} text-white`
          : `${active ? 'border-black font-semibold' : 'border-transparent hover:border-stone-400'}`}`}>
        <Icon aria-hidden="true" />
        {label}
      </Link>
    )
  })
  return (
    <>
      <header id="top" className={`${isHome
        ? 'absolute inset-x-0 top-0 border-b border-white/30 bg-transparent'
        : 'sticky top-0 border-b border-stone-200 bg-white'} z-20`}>
        <div className={`${wrap} flex h-24 items-center justify-between sm:h-28`}>
          <Link to="/" onClick={handleLogoClick}>
            <img src={logo} alt={settings?.company_name ?? 'Form8 Studio'}
              className={`h-20 w-auto sm:h-24 ${isHome ? 'brightness-0 invert' : ''}`} />
          </Link>
          <nav className="hidden gap-10 md:flex">{nav}</nav>
          <button className={`inline-flex items-center gap-2 md:hidden ${isHome ? 'text-white' : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <FiX aria-hidden="true" /> : <FiMenu aria-hidden="true" />}
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
        {open && <nav className={`${wrap} flex flex-col pb-4 md:hidden`}>{nav}</nav>}
      </header>
      <ContentNotices loading={loading} errors={errors} />
      <main><Outlet /></main>
      <footer ref={footerRef} className="site-footer border-t border-stone-300 bg-white">
        <div className={`${wrap} grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.8fr_1fr] lg:gap-16 lg:py-20`}>
          <div>
            <Link to="/" onClick={handleLogoClick} className="inline-block">
              <img src={logo} alt={settings?.company_name ?? 'Form8 Studio'} className="h-14 w-auto object-contain object-left" />
            </Link>
            <p className="mt-5 text-sm tracking-wide text-stone-600">Kigali, Rwanda</p>
          </div>
          <nav aria-label="Explore">
            <h2 className="mb-5 font-serif text-2xl text-stone-900">Explore</h2>
            <div className="space-y-2">
              <Link to="/projects" className="block w-fit py-1 text-sm text-stone-600 hover:text-stone-950 hover:underline">Projects</Link>
              <Link to="/about" className="block w-fit py-1 text-sm text-stone-600 hover:text-stone-950 hover:underline">Studio</Link>
              <Link to="/services" className="block w-fit py-1 text-sm text-stone-600 hover:text-stone-950 hover:underline">Services</Link>
              <Link to="/journal" className="block w-fit py-1 text-sm text-stone-600 hover:text-stone-950 hover:underline">Journal</Link>
            </div>
          </nav>
          <div>
            <h2 className="mb-5 font-serif text-2xl text-stone-900">Connect</h2>
            <div className="space-y-2">
              <Link to="/contact" data-analytics-event="contact" className="block w-fit py-1 text-sm text-stone-600 hover:text-stone-950 hover:underline">Contact us</Link>
              {contactUrl && <a href={contactUrl} target="_blank" rel="noreferrer" className="block w-fit py-1 text-sm text-stone-600 hover:text-stone-950 hover:underline">WhatsApp</a>}
              {settings?.instagram_url && <a href={settings.instagram_url} target="_blank" rel="noreferrer" className="block w-fit py-1 text-sm text-stone-600 hover:text-stone-950 hover:underline">Instagram</a>}
              {settings?.tiktok_url && <a href={settings.tiktok_url} target="_blank" rel="noreferrer" className="block w-fit py-1 text-sm text-stone-600 hover:text-stone-950 hover:underline">TikTok</a>}
            </div>
            <address className="mt-6 space-y-2 text-sm leading-6 tracking-wide text-stone-600 not-italic">
              {settings?.address && <p className="whitespace-pre-line">{settings.address}</p>}
              {settings?.email && <p><a className="hover:text-stone-950 hover:underline" href={`mailto:${settings.email}`}>{settings.email}</a></p>}
              {phoneNumbers.map((phone) => (
                <p key={phone}><a className="hover:text-stone-950 hover:underline" href={`tel:${phone}`}>{phone}</a></p>
              ))}
            </address>
          </div>
        </div>
        <div className={`${wrap} flex flex-col gap-5 border-t border-stone-300 py-6 text-xs tracking-wide text-stone-600 md:flex-row md:items-center md:justify-between`}>
          <p>© {new Date().getFullYear()} {settings?.company_name ?? 'Form8 Studio'}. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => { setConsentError(''); setConsentOpen(true) }}
              className="inline-flex min-h-10 items-center px-3 font-medium hover:text-stone-950 hover:underline">
              Privacy choices
            </button>
            <Link to="/help" className="inline-flex min-h-10 items-center px-3 font-medium hover:text-stone-950 hover:underline">Help</Link>
            <Link to="/privacy" className="inline-flex min-h-10 items-center px-3 font-medium hover:text-stone-950 hover:underline">Privacy policy</Link>
            <Link to="/terms" className="inline-flex min-h-10 items-center px-3 font-medium hover:text-stone-950 hover:underline">Terms of service</Link>
            <a href="#top" className="inline-flex min-h-10 items-center px-3 font-medium hover:text-stone-950 hover:underline">Back to top ↑</a>
          </div>
        </div>
      </footer>
      {!footerInView && pathname !== '/contact' && (
        <div className="fixed right-4 bottom-4 z-30 flex gap-2 text-sm font-semibold">
          {consultationUrl
            ? <a href={consultationUrl} data-analytics-event="contact" className="inline-flex items-center gap-2 bg-black px-4 py-3 text-white shadow-lg"><FiBriefcase aria-hidden="true" />Get free consultation</a>
            : <Link to="/contact" data-analytics-event="contact" className="inline-flex items-center gap-2 bg-black px-4 py-3 text-white shadow-lg"><FiBriefcase aria-hidden="true" />Get free consultation</Link>}
          {contactUrl && <a href={contactUrl} target="_blank" rel="noreferrer" data-analytics-event="whatsapp" className="inline-flex items-center gap-2 bg-green-700 px-4 py-3 text-white shadow-lg"><FaWhatsapp aria-hidden="true" />WhatsApp</a>}
        </div>
      )}
      <PrivacyConsent open={consentOpen}
        onAccept={() => chooseAnalyticsPreference('accepted')}
        onReject={() => chooseAnalyticsPreference('rejected')}
        onClose={() => setConsentOpen(false)}
        error={consentError} />
    </>
  )
}
