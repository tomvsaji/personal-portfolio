import posthog from 'posthog-js'

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim()

if (token) {
  posthog.init(token, {
    api_host: '/ingest',
    ui_host: process.env.NEXT_PUBLIC_POSTHOG_HOST?.includes('eu.') ? 'https://eu.posthog.com' : 'https://us.posthog.com',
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
  posthog.logger.info('app loaded', { path: window.location.pathname })
} else if (process.env.NODE_ENV === 'development') {
  console.error('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured')
}
