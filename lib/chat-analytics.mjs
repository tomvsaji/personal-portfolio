import posthog from 'posthog-js'

const events = new Set(['chat_opened', 'chat_submitted', 'chat_answered', 'chat_failed', 'chat_cancelled'])

export function trackChat(event, elapsedMs) {
  if (!events.has(event) || !process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim()) return
  const properties = {}
  if (event === 'chat_answered' && Number.isFinite(elapsedMs) && elapsedMs >= 0 && elapsedMs <= 180000) {
    properties.elapsed_ms = Math.round(elapsedMs)
  }
  try {
    posthog.capture(event, properties)
  } catch {
    // Analytics is independent of delivering the chat response.
  }
}
