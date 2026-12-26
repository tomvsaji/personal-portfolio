# Preview chatbot frontend

The browser posts to `/api/chat/stream` on the same origin. Netlify's `chat-proxy`
edge function forwards only this route and `/api/conversation/reset` to the fixed
HTTPS chatbot service. No browser API origin or API keys are required.

Only the `site_chat_session` cookie is forwarded; portfolio authentication cookies,
Authorization and browser-supplied forwarding headers are excluded. The upstream's
host-only Secure, HttpOnly, SameSite=Strict cookie becomes a cookie on the preview
host. Requests must have the exact same Origin as the destination, and the route
allowlist includes production portfolio domains and preview 16 only. Other previews
need an explicit review of both the edge and backend origin allowlists.

Conversation history, rolling compression and searchable memories are maintained
by the backend. The browser sends the question and optional verification token,
never its local transcript. Local successful history is bounded to eight messages;
the UI shows at most 24 messages. Closing/unmounting cancels a request without
resetting server memory. Clear calls the backend reset route and clears the UI only
after success. Failed resets remain visible and preserve the local transcript.
Server sessions survive reloads, but the UI transcript is not persisted or restored.

The client deadline is 120 seconds (reset: 15 seconds), with Stop, no automatic
retries, bounded SSE parsing, and clear capacity/rate-limit/network errors. Netlify
edge forwarding preserves streaming without the rewrite-proxy 26-second timeout
or standard function 60-second execution limit. Upstream headers arrive before
inference; Netlify edge functions have a 40-second response-header timeout.
See https://docs.netlify.com/build/edge-functions/limits/ .

The backend still enforces its own quotas. Proxy egress may share an IP quota
between visitors; client forwarding headers are deliberately not trusted. Deploying
this preview does not change backend proxy trust, quotas, authentication or models.

## Build and deploy

Use Node 22.21.1 and the committed package-lock.json:

```sh
npm ci --legacy-peer-deps
npm test
npm run build
```

Next 15.5.29, React 18.3.1, react-markdown 10.1.0 and remark-gfm 4.0.1 are pinned.
The optional public `NEXT_PUBLIC_TURNSTILE_SITE_KEY` must only be configured with
its matching secret on the backend. `NEXT_PUBLIC_CHATBOT_API_BASE_URL` is obsolete
and ignored. Secrets belong only on the backend. Current backend metrics may be
unavailable; the widget displays measured client round-trip time independently.

PR #16 uses `feat/native-chatbot`. Pushing to that existing branch triggers Netlify
at https://deploy-preview-16--tomvsaji.netlify.app . Do not merge main to update
this preview. netlify.toml declares both edge routes and the existing Next build.

After deployment, open Ask about Tom, ask a factual question, ask a follow-up and
ask for a conversation summary. Confirm the same HttpOnly session cookie is used
on successive requests. Clear should rotate that cookie. Test a blocked origin,
busy/rate-limit responses, Stop, and unavailable upstream without automatic retries.

## Server metrics integration

The current frontend accepts the exact deployed `LiquidAI/LFM3-1.7B` identifier.
The API's final event supplies optional measured timings, generation/search counts,
and runtime usage totals across all model calls, including memory compression.
Without complete runtime usage, token values remain unavailable; other valid server
metrics still display. Older responses do not retroactively acquire metrics.

Prompt cache stats report runtime prompt/KV reuse across all generation calls:
status, cached prompt tokens and a weighted reuse percentage. A reused prompt is
not a cached answer. Missing cache telemetry remains unavailable. The client also
accepts a validated empty `reset` SSE event to clear provisional answer text during
a tool round or citation repair; stream limits remain cumulative across resets.

## Terminal stream cleanup

Terminal results and errors no longer wait for upstream stream cancellation to
settle. Cleanup starts cancellation, handles its rejection and releases the reader
lock immediately, so a pending proxy cancellation cannot keep the chat disabled.
All 72 frontend tests and the production build pass, including success/error
regressions for both pending and rejected cancellation. This fixes a reproduced
client cleanup hang; it does not establish or fix the earlier intermittent backend
failure's cause.

## PostHog verification

The portfolio and widget share the PostHog client. In Netlify Builds, set `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` for both deploy contexts.
The proxy uses the US ingestion host for project 842314. The project token can be the same if preview and
production events should land in the same project. Use the page hostname to
filter results by deploy context.

On the preview, confirm `/ingest` requests succeed. Open the chatbot and send a
public test question. In PostHog Activity, verify `chat_opened`,
`chat_submitted` and `chat_answered`, with elapsed milliseconds on the answer.
Stop or an error reports `chat_cancelled` or `chat_failed`. Chat events never
include the prompt, response, session cookie, or raw error text.
