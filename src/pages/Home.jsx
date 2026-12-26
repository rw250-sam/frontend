import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { FaWhatsapp } from 'react-icons/fa'
import { FiArrowLeft, FiArrowRight, FiBriefcase, FiGrid } from 'react-icons/fi'
import { useSiteContent } from '../data/SiteContentContext'
import { Grid, Section } from '../components/ui'
import { btn, whatsappHref, wrap } from '../components/uiStyles'
import HeroScene from '../components/HeroScene'
import { About, Services, People, Stats } from '../components/Sections'

function HeroSlideCopy({ slide }) {
  return (
    <>
      {slide.title && (
        <h1 className="max-w-[16ch] font-serif text-4xl leading-[0.98] tracking-[-0.025em] sm:text-5xl md:text-6xl lg:text-7xl">
          {slide.title}
        </h1>
      )}
      {slide.location && (
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.24em] text-white/75 sm:text-sm">
          {slide.location}
        </p>
      )}
      {(slide.description || slide.subtitle) && (
        <p className="mt-4 max-w-2xl text-sm leading-6 text-white/85 sm:text-base sm:leading-7">
          {slide.description || slide.subtitle}
        </p>
      )}
    </>
  )
}

export default function Home() {
  const { settings, projects, heroSlides, loading } = useSiteContent()
  const [slideState, setSlideState] = useState({ index: 0, previousIndex: null })
  const [motionEnabled] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const currentSlideIndex = heroSlides.length ? slideState.index % heroSlides.length : 0
  const slide = heroSlides[currentSlideIndex] ?? null
  const previousSlide = slideState.previousIndex === null ? null : heroSlides[slideState.previousIndex]
  const contactUrl = whatsappHref(settings?.whatsapp)

  useEffect(() => {
    if (!motionEnabled || heroSlides.length < 2) return undefined
    const timer = window.setInterval(() => {
      setSlideState(({ index }) => ({
        index: (index + 1) % heroSlides.length,
        previousIndex: index,
      }))
    }, 8000)
    return () => window.clearInterval(timer)
  }, [motionEnabled, heroSlides.length])

  const move = (step) => {
    setSlideState(({ index }) => ({
      index: (index + step + heroSlides.length) % heroSlides.length,
      previousIndex: index,
    }))
  }

  if (loading) {
    return <p role="status" className="px-5 py-20 text-center text-stone-600">Loading site content…</p>
  }

  return (
    <>
      <title>{settings?.company_name ?? 'Form8 Studio'}</title>
      {slide && (
        <section data-home-hero className="relative isolate flex min-h-[calc(100svh-5rem)] flex-col overflow-hidden bg-stone-950 text-white">
          {previousSlide?.image_url && previousSlide.id !== slide.id && (
            <img key={`${previousSlide.id}-${slide.id}`} src={previousSlide.image_url} alt=""
              aria-hidden="true" className="hero-slide-out pointer-events-none absolute inset-0 h-full w-full object-cover" />
          )}
          {slide.image_url && (
            <img key={slide.id} src={slide.image_url} alt="" aria-hidden="true"
              className="hero-slide-in pointer-events-none absolute inset-0 h-full w-full object-cover" />
          )}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/20" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
          <div className={`${wrap} relative z-10 grid w-full flex-1 items-center gap-4 pb-32 pt-12 text-center md:gap-8 md:pb-36 md:pt-16 lg:grid-cols-[1.05fr_0.95fr]`}>
            <div className="relative mx-auto max-w-3xl">
              {previousSlide && previousSlide.id !== slide.id && (
                <div key={`copy-out-${previousSlide.id}-${slide.id}`} aria-hidden="true"
                  className="hero-copy-exit pointer-events-none absolute inset-x-0 top-0 z-10">
                  <HeroSlideCopy slide={previousSlide} />
                </div>
              )}
              <div key={slide.id} className="hero-copy-enter relative z-20">
                <HeroSlideCopy slide={slide} />
              </div>
              <div className="mt-9 flex flex-wrap justify-center gap-3 sm:gap-4">
                {projects.length > 0 && (
                  <Link to="/projects" data-analytics-event="view_projects"
                    className={`${btn} inline-flex items-center gap-3 border-white bg-white text-black transition-colors hover:bg-transparent hover:text-white`}>
                    View projects<FiArrowRight aria-hidden="true" />
                  </Link>
                )}
                {contactUrl && (
                  <a href={contactUrl} data-analytics-event="whatsapp"
                    className={`${btn} inline-flex items-center gap-3 border-white/70 bg-transparent text-white transition-colors hover:bg-white hover:text-black`}>
                    <FaWhatsapp aria-hidden="true" />WhatsApp us
                  </a>
                )}
              </div>
            </div>
            <HeroScene className="h-40 w-full sm:h-52 lg:h-[28rem] xl:h-[32rem]" />
          </div>
          {heroSlides.length > 1 && (
            <div className="absolute bottom-28 left-1/2 z-10 flex -translate-x-1/2 items-center gap-3 text-sm md:bottom-10">
              <button type="button" onClick={() => move(-1)} aria-label="Previous slide"
                className="grid h-11 w-11 place-items-center rounded-full border border-white/50 transition-colors hover:bg-white hover:text-black">
                <FiArrowLeft aria-hidden="true" />
              </button>
              <button type="button" onClick={() => move(1)} aria-label="Next slide"
                className="grid h-11 w-11 place-items-center rounded-full border border-white/50 transition-colors hover:bg-white hover:text-black">
                <FiArrowRight aria-hidden="true" />
              </button>
              <span aria-live="polite" aria-atomic="true" className="ml-2 min-w-14 font-semibold tabular-nums tracking-[0.16em]">
                {String(currentSlideIndex + 1).padStart(2, '0')} <span className="text-white/50">/</span> {String(heroSlides.length).padStart(2, '0')}
              </span>
            </div>
          )}
        </section>
      )}
      <About blueprint />
      <Services blueprint />
      <People blueprint />
      <Stats blueprint />
      {projects.length > 0 && (
        <Section title="Selected projects" icon={FiGrid} tone="bg-stone-100" blueprint>
          <Grid items={projects.slice(0, 4)} />
          <div className="text-center">
            <Link to="/projects" data-analytics-event="view_projects" className={`${btn} mt-12 inline-flex items-center gap-2 border-black`}>View all projects<FiArrowRight aria-hidden="true" /></Link>
          </div>
        </Section>
      )}
      {settings && (
        <section className="flex min-h-[calc(100svh-5rem)] items-center bg-black px-5 py-24 text-white md:py-32">
          <div className="mx-auto w-full max-w-6xl text-center">
            <h2 className="flex items-center justify-center gap-3 font-serif text-4xl leading-tight sm:text-5xl md:text-6xl lg:text-7xl">
              <FiBriefcase aria-hidden="true" className="shrink-0 text-[0.55em]" />
              <span>Let us discuss your next project.</span>
            </h2>
            {settings.email && (
              <a href={`mailto:${settings.email}`}
                className="mt-8 inline-block max-w-full break-words font-serif text-3xl leading-tight underline decoration-stone-400 underline-offset-4 sm:text-4xl md:mt-12 md:text-5xl lg:text-6xl">
                {settings.email}
              </a>
            )}
            {settings.address && (
              <p className="mx-auto mt-14 max-w-3xl whitespace-pre-line text-[0.68rem] font-semibold uppercase leading-6 tracking-[0.2em] text-stone-400 md:mt-20">
                {settings.address}
              </p>
            )}
          </div>
        </section>
      )}
    </>
  )
}
