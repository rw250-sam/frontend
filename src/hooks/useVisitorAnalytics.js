import { useEffect, useRef } from 'react'
import { sendAnalyticsEvent } from '../services/analytics'

export function useVisitorAnalytics(pathname, consent) {
  const controller = useRef(null)

  useEffect(() => {
    if (consent !== 'accepted') {
      controller.current?.abort()
      controller.current = null
      return undefined
    }

    const requestController = new AbortController()
    controller.current = requestController
    const onClick = (event) => {
      if (window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/')) return
      const target = event.target instanceof Element ? event.target.closest('[data-analytics-event]') : null
      const label = target?.getAttribute('data-analytics-event')
      if (label) sendAnalyticsEvent('click', window.location.pathname, label, requestController.signal)
    }

    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      requestController.abort()
      if (controller.current === requestController) controller.current = null
    }
  }, [consent])

  useEffect(() => {
    if (consent !== 'accepted' || pathname === '/admin' || pathname.startsWith('/admin/')) return
    sendAnalyticsEvent('page_view', pathname, null, controller.current?.signal)
  }, [pathname, consent])
}
