import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { FaWhatsapp } from 'react-icons/fa'
import { FiBriefcase, FiGrid, FiInfo, FiLayers, FiMail, FiMenu, FiX } from 'react-icons/fi'
import logo from '../assets/Images/Logo.png'
import PrivacyConsent from './PrivacyConsent'
import { useSiteContent } from '../data/SiteContentContext'
import { ContentNotices } from '../data/SiteContent'
import {
  WHATSAPP_CONSULTATION_MESSAGE,
  WHATSAPP_HIRE_MESSAGE,
  whatsappHref,
  wrap,
} from './uiStyles'
import { getAnalyticsConsent, saveAnalyticsConsent } from '../services/analytics'
import { useVisitorAnalytics } from '../hooks/useVisitorAnalytics'

const links = [
  ['/about', 'About', FiInfo],
  ['/services', 'Services', FiLayers],
  ['/projects', 'Projects', FiGrid],
  ['/contact', 'Contact', FiMail],
]

const studioLinks = [
  ['/about#about', 'Our Practice'],
  ['/services', 'Expertise'],
  ['/about#people', 'Our Team'],
  ['/about#experience', 'Experience'],
  ['/projects', 'Projects'],
  ['/contact', 'Contact'],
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
  const contactUrl = whatsappHref(settings?.whatsapp, WHATSAPP_HIRE_MESSAGE)
  const consultationUrl = whatsappHref(settings?.whatsapp, WHATSAPP_CONSULTATION_MESSAGE)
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
    const active = pathname === to || (to === '/projects' && pathname.startsWith('/projects/'))
    return (
      <Link key={to} to={to} onClick={() => setOpen(false)} aria-current={active ? 'page' : undefined}
        data-analytics-event={to === '/contact' ? 'contact' : to === '/projects' ? 'view_projects' : undefined}
        className={`inline-flex items-center gap-2 border-b-2 py-2 transition-[border-color] ${active ? 'border-black font-semibold' : 'border-transparent hover:border-stone-400'}`}>
        <Icon aria-hidden="true" />
        {label}
      </Link>
    )
  })
  return (
    <>
      <header className="sticky top-0 z-20 border-b bg-white">
        <div className={`${wrap} flex h-20 items-center justify-between`}>
          <Link to="/" onClick={handleLogoClick}><img src={logo} alt={settings?.company_name ?? 'Form8 Studio'} className="h-12 w-auto" /></Link>
          <nav className="hidden gap-10 md:flex">{nav}</nav>
          <button className="inline-flex items-center gap-2 md:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <FiX aria-hidden="true" /> : <FiMenu aria-hidden="true" />}
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
        {open && <nav className={`${wrap} flex flex-col pb-4 md:hidden`}>{nav}</nav>}
      </header>
      <ContentNotices loading={loading} errors={errors} />
      <main><Outlet /></main>
      <footer ref={footerRef} className="site-footer border-t border-stone-300 bg-white">
        <div className={`${wrap} grid gap-12 py-16 md:grid-cols-2 md:gap-16 md:py-20`}>
          <div>
            <Link to="/" onClick={handleLogoClick} className="inline-block">
              <img src={logo} alt={settings?.company_name ?? 'Form8 Studio'} className="h-10 w-auto object-contain object-left" />
            </Link>
            <p className="mt-5 font-serif text-lg text-stone-700">Designed and Built for Value.</p>
          </div>
          <div className="grid gap-10 sm:grid-cols-2">
            <nav aria-label="Studio footer" className="space-y-2">
              <h2 className="mb-5 flex items-center gap-2 font-serif text-2xl text-stone-900">
                <FiGrid aria-hidden="true" className="text-[0.8em]" />Studio
              </h2>
              {studioLinks.map(([to, label]) => (
                <Link key={label} to={to}
                  data-analytics-event={to === '/contact' ? 'contact' : to === '/projects' ? 'view_projects' : undefined}
                  className="block w-fit py-1 text-sm font-medium tracking-wide text-stone-600 hover:text-stone-950 hover:underline">
                  {label}
                </Link>
              ))}
            </nav>
            <address className="not-italic">
              <h2 className="mb-5 flex items-center gap-2 font-serif text-2xl text-stone-900">
                <FiMail aria-hidden="true" className="text-[0.8em]" />Contact
              </h2>
              <div className="space-y-3 text-sm leading-7 tracking-wide text-stone-600">
                {settings?.address && <p className="whitespace-pre-line">{settings.address}</p>}
                {settings?.email && <p><a className="hover:text-stone-950 hover:underline" href={`mailto:${settings.email}`}>{settings.email}</a></p>}
                {phoneNumbers.map((phone) => (
                  <p key={phone}><a className="hover:text-stone-950 hover:underline" href={`tel:${phone}`}>{phone}</a></p>
                ))}
              </div>
            </address>
          </div>
        </div>
        <div className={`${wrap} flex flex-col gap-5 border-t border-stone-300 py-6 text-xs tracking-wide text-stone-600 md:flex-row md:items-center md:justify-between`}>
          <p>© {new Date().getFullYear()} {settings?.company_name ?? 'Form8 Studio'}. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-2">
            {settings?.email && (
              <a className="inline-flex min-h-10 items-center gap-2 px-3 font-medium hover:text-stone-950" href={`mailto:${settings.email}`}>
                <FiMail aria-hidden="true" />{settings.email}
              </a>
            )}
            <Link to="/privacy" className="inline-flex min-h-10 items-center border border-stone-300 px-3 font-medium hover:border-stone-900 hover:text-stone-950">
              Privacy policy
            </Link>
            <button type="button" onClick={() => { setConsentError(''); setConsentOpen(true) }}
              className="inline-flex min-h-10 items-center border border-stone-300 px-3 font-medium hover:border-stone-900 hover:text-stone-950">
              Cookie preferences
            </button>
            <Link to="/terms" className="inline-flex min-h-10 items-center border border-stone-300 px-3 font-medium hover:border-stone-900 hover:text-stone-950">
              Terms of service
            </Link>
          </div>
        </div>
      </footer>
      {!footerInView && pathname !== '/contact' && (
        <div className="fixed right-4 bottom-4 z-30 flex gap-2 text-sm font-semibold">
          {consultationUrl
            ? <a href={consultationUrl} target="_blank" rel="noreferrer" data-analytics-event="contact" className="inline-flex items-center gap-2 bg-black px-4 py-3 text-white shadow-lg"><FiBriefcase aria-hidden="true" />Get free consultation</a>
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
