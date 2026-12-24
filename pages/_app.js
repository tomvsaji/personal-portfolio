import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { trackPage } from '../lib/analytics.mjs'
import '@/styles/globals.css'
import ChatWidget from '../components/chat-widget'

export default function App({ Component, pageProps }) {
  const router = useRouter()
  useEffect(() => {
    if (router.isReady) trackPage(router.asPath.split(/[?#]/)[0])
  }, [router.isReady, router.asPath])

  const [theme, setTheme] = useState('dark')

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

  return <>
    <Component {...pageProps} theme={theme} toggleTheme={toggleTheme} />
    <ChatWidget />
  </>
}
