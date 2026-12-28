import { Link, useParams } from 'react-router'
import { FiArrowLeft } from 'react-icons/fi'
import { useSiteContent } from '../data/SiteContentContext'
import { Section } from '../components/ui'
import { wrap } from '../components/uiStyles'

function JournalCard({ post }) {
  return (
    <article className="group">
      <Link to={`/journal/${post.slug}`} className="block">
        {post.image_url && (
          <img src={post.image_url} alt="" loading="lazy"
            className="aspect-[3/4] w-full bg-stone-200 object-cover" />
        )}
        <p className="mt-5 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-stone-500">
          {post.category || 'Journal'}
        </p>
        <h2 className="mt-3 font-serif text-3xl leading-tight text-stone-950 transition-colors group-hover:text-stone-600 md:text-4xl">
          {post.title}
        </h2>
      </Link>
    </article>
  )
}

export function Journal() {
  const { journalPosts, loading, settings } = useSiteContent()
  const company = settings?.company_name ?? 'Form8 Studio'

  return (
    <>
      <title>{`The Journal | ${company}`}</title>
      <meta name="description" content={`Stories, ideas and notes from ${company} in Kigali, Rwanda.`} />
      {loading ? (
        <p role="status" className="px-5 py-20 text-center text-stone-600">Loading journal…</p>
      ) : (
        <section className="py-20 md:py-28">
          <div className={wrap}>
            <h1 className="mb-12 font-serif text-5xl leading-none tracking-[-0.03em] md:mb-16 md:text-7xl">The Journal</h1>
            {journalPosts.length ? (
              <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                {journalPosts.map((post) => <JournalCard key={post.id} post={post} />)}
              </div>
            ) : (
              <p className="text-stone-600">There are no stories to read just yet.</p>
            )}
          </div>
        </section>
      )}
    </>
  )
}

export function JournalPost() {
  const { slug } = useParams()
  const { journalPosts, loading, settings } = useSiteContent()
  const post = journalPosts.find((item) => item.slug === slug)
  const company = settings?.company_name ?? 'Form8 Studio'

  if (loading) {
    return <p role="status" className="px-5 py-20 text-center text-stone-600">Loading story…</p>
  }

  if (!post) {
    return (
      <>
        <title>{`Story not found | ${company}`}</title>
        <meta name="description" content={`This story could not be found in the ${company} journal.`} />
        <Section title={<span role="heading" aria-level="1">Story not found</span>}>
          <Link to="/journal" className="inline-flex items-center gap-2 underline underline-offset-4">
            <FiArrowLeft aria-hidden="true" />Back to The Journal
          </Link>
        </Section>
      </>
    )
  }

  return (
    <>
      <title>{`${post.title} | The Journal | ${company}`}</title>
      <meta name="description" content={`${post.category ? `${post.category}. ` : ''}${post.title} — a story from ${company}.`} />
      <article className="pb-20 md:pb-28">
        <header className={`${wrap} py-16 md:py-24`}>
          <Link to="/journal" className="mb-10 inline-flex items-center gap-2 text-sm font-semibold text-stone-600 hover:text-stone-950">
            <FiArrowLeft aria-hidden="true" />The Journal
          </Link>
          {post.category && (
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.22em] text-stone-500">{post.category}</p>
          )}
          <h1 className="max-w-5xl font-serif text-5xl leading-[0.98] tracking-[-0.03em] sm:text-6xl md:text-8xl">{post.title}</h1>
        </header>
        {post.image_url && (
          <img src={post.image_url} alt="" className="max-h-[75vh] min-h-64 w-full bg-stone-200 object-cover" />
        )}
        <div className={`${wrap} pt-12 md:pt-16`}>
          <p className="max-w-3xl whitespace-pre-wrap text-base leading-8 text-stone-700 md:text-lg md:leading-9">
            {post.content}
          </p>
        </div>
      </article>
    </>
  )
}
