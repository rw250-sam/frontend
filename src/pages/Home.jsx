import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { FiArrowLeft, FiArrowRight, FiGrid } from 'react-icons/fi'
import { useSiteContent } from '../data/SiteContentContext'
import { Grid, Section } from '../components/ui'
import { btn, wrap } from '../components/uiStyles'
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
  const { settings, projects, heroSlides, journalPosts, loading } = useSiteContent()
  const [slideState, setSlideState] = useState({ index: 0, previousIndex: null })
  const [motionEnabled] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const currentSlideIndex = heroSlides.length ? slideState.index % heroSlides.length : 0
  const slide = heroSlides[currentSlideIndex] ?? null
  const previousSlide = slideState.previousIndex === null ? null : heroSlides[slideState.previousIndex]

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
        <section data-home-hero className="relative isolate flex min-h-screen flex-col overflow-hidden bg-stone-950 text-white">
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
          <div className={`${wrap} relative z-10 flex w-full flex-1 items-center pb-32 pt-12 md:pb-36 md:pt-16`}>
            <div className="relative max-w-3xl">
              {previousSlide && previousSlide.id !== slide.id && (
                <div key={`copy-out-${previousSlide.id}-${slide.id}`} aria-hidden="true"
                  className="hero-copy-exit pointer-events-none absolute inset-x-0 top-0 z-10">
                  <HeroSlideCopy slide={previousSlide} />
                </div>
              )}
              <div key={slide.id} className="hero-copy-enter relative z-20">
                <HeroSlideCopy slide={slide} />
              </div>
              <div className="mt-9 flex flex-wrap gap-3 sm:gap-4">
                <Link to="/projects" data-analytics-event="view_projects"
                  className={`${btn} inline-flex items-center gap-3 border-white bg-white text-black transition-colors hover:bg-transparent hover:text-white`}>
                  Explore our work<FiArrowRight aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
          {heroSlides.length > 1 && (
            <div className="absolute bottom-28 left-5 z-10 flex items-center gap-3 text-sm md:bottom-10 md:left-12">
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
          <Link to="/projects" data-analytics-event="view_projects" className={`${btn} mt-12 inline-flex items-center gap-2 border-black`}>View all projects<FiArrowRight aria-hidden="true" /></Link>
        </Section>
      )}
      {journalPosts.length > 0 && (
        <section className="py-20 md:py-28">
          <div className={`${wrap}`}>
            <div className="mb-10 flex items-end justify-between gap-5 md:mb-14">
              <h2 className="font-serif text-5xl leading-none tracking-[-0.03em] md:text-7xl">The Journal</h2>
              <Link to="/journal" className="inline-flex shrink-0 items-center gap-2 border-b border-stone-500 pb-1 text-sm font-semibold hover:border-stone-950">
                All stories <span aria-hidden="true">↗</span>
              </Link>
            </div>
            <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {journalPosts.slice(0, 3).map((post) => (
                <article key={post.id} className="group">
                  <Link to={`/journal/${post.slug}`} className="block">
                    {post.image_url && (
                      <img src={post.image_url} alt="" loading="lazy"
                        className="aspect-[3/4] w-full bg-stone-200 object-cover" />
                    )}
                    <p className="mt-5 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-stone-500">
                      {post.category || 'Journal'}
                    </p>
                    <h3 className="mt-3 font-serif text-3xl leading-tight text-stone-950 transition-colors group-hover:text-stone-600 md:text-4xl">
                      {post.title}
                    </h3>
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
      <section className="relative isolate flex min-h-[28rem] items-center overflow-hidden bg-stone-900 px-5 py-24 text-white md:min-h-[36rem] md:py-32">
        {settings?.cta_image_url && (
          <img src={settings.cta_image_url} alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full object-cover" />
        )}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-black/50" />
        <div className={`${wrap} w-full`}>
          <div className="max-w-4xl">
            <h2 className="font-serif text-5xl leading-[0.98] tracking-[-0.025em] sm:text-6xl md:text-8xl">
              Let’s create something <em>together.</em>
            </h2>
            <Link to="/contact" className="mt-9 inline-flex min-h-12 items-center gap-3 border border-white px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-stone-950">
              Start a project <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
