import { useEffect, useState } from 'react'
import { PostHogErrorBoundary } from 'posthog-js/react'
import '@/styles/globals.css'
import { initPostHog } from '../lib/init-posthog'
import ChatWidget from '../components/chat-widget'

export default function App({ Component, pageProps }) {
  const [theme, setTheme] = useState('dark')

  useEffect(() => { initPostHog() }, [])

  useEffect(() => {
    const savedTheme = window.localStorage.getItem('theme')
    const preferredTheme = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
    setTheme(savedTheme || preferredTheme)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.body.dataset.theme = theme
    window.localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === 'dark' ? 'light' : 'dark'))
  }

  // Next.js catches render errors itself, so exception autocapture never sees them.
  return (
    <PostHogErrorBoundary fallback={<p>Something went wrong. <a href="/">Return to the home page</a></p>}>
      <Component {...pageProps} theme={theme} toggleTheme={toggleTheme} />
      <ChatWidget />
    </PostHogErrorBoundary>
  )
}
