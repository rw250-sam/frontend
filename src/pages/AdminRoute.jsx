import { lazy, Suspense } from 'react'

const Admin = lazy(() => import('./Admin'))

export default function AdminRoute() {
  return (
    <Suspense fallback={
      <main className="min-h-screen bg-stone-100 p-6" role="status" aria-label="Loading admin">
        <div className="mx-auto max-w-5xl space-y-5">
          <div className="h-12 w-48 motion-safe:animate-pulse bg-stone-200" />
          <div className="h-64 motion-safe:animate-pulse bg-stone-200" />
        </div>
      </main>
    }>
      <Admin />
    </Suspense>
  )
}
