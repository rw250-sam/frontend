import { Link } from 'react-router'
import { FiCheck, FiX } from 'react-icons/fi'

export default function PrivacyConsent({ open, onAccept, onReject, onClose, error }) {
  if (!open) return null

  return (
    <aside aria-label="Privacy choices"
      className="fixed inset-x-0 bottom-24 z-50 border-t border-stone-300 bg-white shadow-[0_-8px_24px_rgba(28,25,23,0.08)]">
      <div className="relative mx-auto flex max-w-7xl flex-col gap-5 px-5 py-5 pr-14 md:px-12 md:pr-16 lg:flex-row lg:items-center lg:justify-between">
        <button type="button" onClick={onClose} aria-label="Close privacy choices"
          className="absolute right-5 top-5 inline-flex h-9 w-9 items-center justify-center border border-stone-300 hover:bg-stone-100 md:right-12">
          <FiX aria-hidden="true" />
        </button>
        <div className="max-w-2xl">
          <h2 className="font-serif text-xl font-semibold">Your privacy</h2>
          <p className="mt-1 text-sm leading-6 text-stone-600">
            With your permission, we measure pages visited, selected clicks, and approximate city and country. Analytics are kept for up to 90 days.{' '}
            <Link to="/privacy" className="underline underline-offset-2">Learn more</Link>
          </p>
          {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
        </div>
        <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
          <button type="button" onClick={onReject}
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 border border-stone-700 bg-white px-5 py-3 text-sm font-semibold text-stone-900 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 sm:w-44">
            Reject analytics
          </button>
          <button type="button" onClick={onAccept}
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 border border-stone-700 bg-white px-5 py-3 text-sm font-semibold text-stone-900 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 sm:w-44">
            <FiCheck aria-hidden="true" />Accept analytics
          </button>
        </div>
      </div>
    </aside>
  )
}
