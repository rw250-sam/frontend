const CONSENT_KEY = 'sim_architects.analyticsConsent'
const VISITOR_KEY = 'sim_architects.analyticsVisitorId'
const visitorIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const allowedEvents = new Set(['page_view', 'click'])
const allowedLabels = new Set(['whatsapp', 'view_projects', 'contact', 'project_card'])

export function getAnalyticsConsent() {
  try {
    const preference = window.localStorage.getItem(CONSENT_KEY)
    return preference === 'accepted' || preference === 'rejected' ? preference : null
  } catch {
    return null
  }
}

export function saveAnalyticsConsent(preference) {
  if (preference !== 'accepted' && preference !== 'rejected') return false
  try {
    window.localStorage.setItem(CONSENT_KEY, preference)
    if (preference === 'rejected') window.localStorage.removeItem(VISITOR_KEY)
    return true
  } catch {
    return false
  }
}

export function sendAnalyticsEvent(event, path, label, signal) {
  if (getAnalyticsConsent() !== 'accepted') return
  if (!allowedEvents.has(event) || (event === 'click' && !allowedLabels.has(label))) return
  if (event === 'page_view' && label !== null) return

  const apiUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '')
  if (!apiUrl) {
    console.error('Analytics API URL is not configured.')
    return
  }

  let visitorId
  try {
    visitorId = window.localStorage.getItem(VISITOR_KEY)
    if (!visitorIdPattern.test(visitorId ?? '')) {
      visitorId = window.crypto.randomUUID()
      window.localStorage.setItem(VISITOR_KEY, visitorId)
    }
  } catch {
    console.error('Analytics could not be sent because browser storage is unavailable.')
    return
  }

  void fetch(`${apiUrl}/api/analytics`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ visitor_id: visitorId, event, path, label }),
    signal,
    keepalive: true,
    credentials: 'omit',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
  }).then((response) => {
    if (!response.ok) console.error('Analytics event could not be sent.')
  }).catch((error) => {
    if (error.name !== 'AbortError') console.error('Analytics event could not be sent.')
  })
}
