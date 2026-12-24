let visitId
let lastPage

export function track(event, elapsedMs) {
  if (process.env.NEXT_PUBLIC_ANALYTICS_ENABLED !== 'true' || typeof window === 'undefined') return
  try {
    visitId ??= window.crypto.randomUUID()
    const referrer = document.referrer ? new URL(document.referrer).hostname : ''
    void fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      keepalive: true,
      body: JSON.stringify({ event, visitId, referrer, elapsedMs }),
    }).catch(() => {})
  } catch {
    // Analytics should never affect navigation or chat.
  }
}

export function trackPage(pathname) {
  if (pathname === lastPage) return
  lastPage = pathname
  track('portfolio_page_view')
}
