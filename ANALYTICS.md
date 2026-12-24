# Portfolio and chatbot analytics

The portfolio sends explicit page and chat events to a same-origin Netlify Edge function. The function forwards only allowed events to the chosen PostHog Cloud region. It adds country from Netlify, a broad browser and device class, page group and environment. It discards prompts, answers, IP addresses, conversation cookies and arbitrary event properties. The browser visit ID lives in memory and resets on reload. Use the funnel to compare actions within a page visit.

## Preview setup

In the Netlify Deploy Preview context, set NEXT_PUBLIC_ANALYTICS_ENABLED=true at build time, then set POSTHOG_PROJECT_TOKEN (the PostHog project ingestion token), POSTHOG_REGION (eu or us), and ANALYTICS_PREVIEW_HOST (the exact deploy-preview-N--tomvsaji.netlify.app hostname) for Edge Functions. Use a test PostHog project and redeploy the preview. Leave the variables unset in other contexts until ready.

Use PostHog Live Events to confirm portfolio_page_view, chat_opened, chat_submitted and chat_answered. Use PostHog Product Analytics to make a funnel in that order. Add Trends for chat_failed and chat_cancelled, break down by browser and device, and filter preview and production traffic by environment. The chat_answered event measures the client round trip; it does not measure model CPU time.
