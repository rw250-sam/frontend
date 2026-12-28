import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabase'
import { SiteContentContext } from './SiteContentContext'

const EMPTY_CONTENT = {
  settings: null,
  services: [],
  stats: [],
  heroSlides: [],
  teamMembers: [],
  projects: [],
  journalPosts: [],
}

const queries = [
  ['settings', () => supabase.from('site_settings').select('*').eq('id', 1).maybeSingle()],
  ['services', () => supabase.from('services').select('*').order('sort_order')],
  ['stats', () => supabase.from('stats').select('*').order('sort_order')],
  ['heroSlides', () => supabase.from('hero_slides').select('*').order('sort_order')],
  ['teamMembers', () => supabase.from('team_members').select('*').order('sort_order')],
  ['projects', () => supabase.from('projects').select('*').order('featured', { ascending: false }).order('created_at', { ascending: false })],
  ['journalPosts', () => supabase.from('journal_posts').select('*').eq('published', true).order('created_at', { ascending: false })],
]

const labels = {
  settings: 'company settings',
  services: 'services',
  stats: 'experience statistics',
  heroSlides: 'home slides',
  teamMembers: 'team members',
  projects: 'projects',
  journalPosts: 'journal posts',
}

export function SiteContentProvider({ children }) {
  const [content, setContent] = useState(EMPTY_CONTENT)
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState({})

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const results = await Promise.all(
        queries.map(async ([key, query]) => [key, await query()]),
      )
      const next = { ...EMPTY_CONTENT }
      const nextErrors = {}
      results.forEach(([key, result]) => {
        if (result.error) {
          nextErrors[key] = result.error.message
          return
        }
        next[key] = result.data ?? (key === 'settings' ? null : [])
      })
      if (!next.settings && !nextErrors.settings) {
        nextErrors.settings = 'No site_settings row with id=1 was returned.'
      }
      setContent(next)
      setErrors(nextErrors)
      return nextErrors
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected content loading error.'
      const nextErrors = { load: message }
      setContent(EMPTY_CONTENT)
      setErrors(nextErrors)
      return nextErrors
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => { void refresh() }, 0)
    return () => window.clearTimeout(timer)
  }, [refresh])

  const value = useMemo(
    () => ({ ...content, loading, errors, refresh }),
    [content, loading, errors, refresh],
  )

  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>
}

export function ContentNotices({ loading, errors }) {
  return (
    <>
      {loading && <p role="status" className="px-5 py-3 text-sm text-stone-600">Loading site content…</p>}
      {Object.entries(errors).map(([key, message]) => (
        <p key={key} role="alert" className="px-5 py-3 text-sm text-red-700">
          Could not load {labels[key] ?? 'site content'}: {message}
        </p>
      ))}
    </>
  )
}
