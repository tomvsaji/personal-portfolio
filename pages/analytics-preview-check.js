import { useEffect, useState } from 'react'
import posthog from 'posthog-js'
import { initPostHog } from '../lib/init-posthog'

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim()
const previewHost = 'deploy-preview-16--tomvsaji.netlify.app'
const expectedHost = 'https://us.i.posthog.com'

export function getStaticProps() {
  if (process.env.CONTEXT !== 'deploy-preview') return { notFound: true }
  return { props: {} }
}

async function sendProbe(endpoint, transport, visitId) {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        api_key: token,
        distinct_id: visitId,
        event: 'analytics_preview_probe',
        properties: { transport, $process_person_profile: false, $geoip_disable: true },
      }),
    })
    const kind = response.headers.get('Content-Type')?.includes('application/json') ? 'JSON'
      : response.headers.get('Content-Type')?.includes('text/html') ? 'HTML' : 'other'
    return `HTTP ${response.status} (${kind})`
  } catch {
    return 'No HTTP response in Safari'
  }
}

export default function AnalyticsPreviewCheck() {
  const [checks, setChecks] = useState(null)
  const [results, setResults] = useState(null)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    const preview = window.location.hostname === previewHost
    if (!preview) return
    const sdk = initPostHog()
    const optedOut = sdk === 'Initialized' && posthog.has_opted_out_capturing()
    setChecks({ preview, sdk, optedOut })
  }, [])

  async function run() {
    if (!checks?.preview || !token || running) return
    setRunning(true)
    setResults(null)
    try {
      const visitId = window.crypto.randomUUID()
      const [proxy, direct] = await Promise.all([
        sendProbe('/ingest/i/v0/e/', 'netlify_proxy', visitId),
        sendProbe(`${expectedHost}/i/v0/e/`, 'direct', visitId),
      ])
      setResults({ proxy, direct, reference: visitId.slice(0, 8) })
    } finally {
      setRunning(false)
    }
  }

  if (!checks?.preview) return null
  return (
    <main style={{ maxWidth: '38rem', margin: '3rem auto', padding: '1rem' }}>
      <h1>Preview analytics check</h1>
      <dl>
        <dt>Project token</dt><dd>{token ? 'Present in this build' : 'Missing in this build'}</dd>
        <dt>PostHog host</dt><dd>US Cloud (project 842314)</dd>
        <dt>Browser SDK</dt><dd>{checks.sdk}</dd>
        <dt>Browser analytics opt-out</dt><dd>{checks.optedOut ? 'On' : 'Off'}</dd>
      </dl>
      <p>The test sends two empty sample events. It does not send chat content or session cookies.</p>
      <button type="button" disabled={!token || running} onClick={run}>
        {running ? 'Testing…' : 'Run delivery test'}
      </button>
      {results && (
        <div role="status">
          <p>Netlify /ingest proxy: {results.proxy}</p>
          <p>Direct to PostHog: {results.direct}</p>
          <p>Test reference: {results.reference}</p>
        </div>
      )}
    </main>
  )
}
