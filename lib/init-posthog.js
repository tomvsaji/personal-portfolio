import posthog from 'posthog-js'

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim()
let status

export function initPostHog() {
  if (status) return status
  if (!token) return 'Project token missing in this build'

  try {
    posthog.init(token, {
      api_host: '/ingest',
      ui_host: 'https://us.posthog.com',
      defaults: '2026-08-30',
      autocapture: false,
      capture_dead_clicks: false,
      capture_copied_text: false,
      disable_session_recording: true,
      person_profiles: 'never',
      capture_exceptions: true,
      debug: process.env.NODE_ENV === 'development',
      logs: {
        serviceName: 'personal-portfolio',
        environment: process.env.NODE_ENV,
      },
    })
    status = 'Initialized'
  } catch {
    return 'Initialization failed'
  }

  try {
    posthog.logger?.info?.('app loaded', { path: window.location.pathname })
  } catch {
    // An unavailable log exporter should not interrupt the app.
  }
  return status
}
