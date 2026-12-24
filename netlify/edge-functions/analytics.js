const events = new Set([
  'portfolio_page_view', 'chat_opened', 'chat_submitted', 'chat_answered',
  'chat_failed', 'chat_cancelled',
])
const origins = new Map([
  ['https://tomvsaji.com', 'production'],
  ['https://www.tomvsaji.com', 'production'],
  ['https://deploy-preview-16--tomvsaji.netlify.app', 'preview'],
])
const destinations = {
  us: 'https://us.i.posthog.com/i/v0/e/',
  eu: 'https://eu.i.posthog.com/i/v0/e/',
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const hostname = /^(?=.{1,160}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i
const empty = status => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } })

async function readEvent(request) {
  const reader = request.body?.getReader()
  if (!reader) return null
  const decoder = new TextDecoder()
  let size = 0
  let text = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return JSON.parse(text + decoder.decode())
      size += value.length
      if (size > 1024) {
        void reader.cancel().catch(() => {})
        return null
      }
      text += decoder.decode(value, { stream: true })
    }
  } finally {
    reader.releaseLock()
  }
}

export default async function analytics(request, context, {
  env = globalThis.Netlify?.env, send = fetch,
} = {}) {
  const origin = new URL(request.url).origin
  if (request.method !== 'POST') return empty(405)
  const previewHost = env?.get('ANALYTICS_PREVIEW_HOST') || ''
  const environment = origins.get(origin) || (
    /^deploy-preview-[0-9]+--tomvsaji\.netlify\.app$/.test(previewHost)
    && origin === `https://${previewHost}` ? 'preview' : null
  )
  if (!environment || request.headers.get('Origin') !== origin) return empty(403)
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return empty(415)
  const token = env?.get('POSTHOG_PROJECT_TOKEN')
  const region = env?.get('POSTHOG_REGION')
  if (!token || (region !== 'eu' && region !== 'us')) return empty(204)

  let event
  try { event = await readEvent(request) } catch { return empty(400) }
  if (!events.has(event?.event) || typeof event.visitId !== 'string' || !uuid.test(event.visitId)) return empty(400)

  const ua = request.headers.get('User-Agent') || ''
  const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox|FxiOS/.test(ua) ? 'Firefox'
    : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Other'
  const device = /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) ? 'tablet'
    : /Mobile|iPhone/i.test(ua) ? 'mobile' : 'desktop_or_other'
  let path = '/'
  try {
    const page = new URL(request.headers.get('Referer') || origin)
    if (page.origin === origin) path = page.pathname
  } catch { /* Leave the default page group. */ }
  const pageGroup = path === '/' ? 'home' : path.startsWith('/about') ? 'about'
    : /^\/(blog|writing)(\/|$)/.test(path) ? 'writing' : 'other'
  const country = context.geo?.country?.code
  const properties = {
    $process_person_profile: false,
    $geoip_disable: true,
    environment,
    country: /^[A-Z]{2}$/.test(country || '') ? country : 'unknown',
    browser, device, page_group: pageGroup,
  }
  if (typeof event.referrer === 'string' && hostname.test(event.referrer)
      && !/^(www\.)?tomvsaji\.com$/i.test(event.referrer)) properties.referrer_domain = event.referrer
  if (event.event === 'chat_answered' && Number.isFinite(event.elapsedMs)
      && event.elapsedMs >= 0 && event.elapsedMs <= 180000) properties.elapsed_ms = Math.round(event.elapsedMs)

  try {
    const response = await send(destinations[region], {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: token, distinct_id: event.visitId, event: event.event, properties }),
      signal: AbortSignal.timeout(2000),
    })
    return empty(response.ok ? 204 : 502)
  } catch {
    return empty(502)
  }
}
